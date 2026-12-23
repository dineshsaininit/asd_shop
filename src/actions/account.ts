'use server'
import { headers } from 'next/headers'
import { EMAIL, GSTIN, int, run, str } from '@/lib/act'
import { limited, needUser, signIn, signOut } from '@/lib/auth'
import { notify, Oops, tellAdmins } from '@/lib/commerce'
import { checkPass, hashPass, sha, token } from '@/lib/crypto'
import { one, pool, q, tx, type Db } from '@/lib/db'
import { mail, mailReady } from '@/lib/mail'
import { appUrl, settings } from '@/lib/settings'

const ip = async () => (await headers()).get('x-forwarded-for')?.split(',')[0].trim() || 'local'
const safeNext = (v: string) => (/^\/(?![/\\])/.test(v) ? v : '/')
const db = () => pool() as unknown as Db

export async function register(fd: FormData) {
  return run(async () => {
    if (limited(`reg:${await ip()}`, 10, 3600_000)) throw new Oops('Too many new accounts from this connection. Please try again later.')
    const name = str(fd, 'name', { min: 2, max: 80, label: 'Name' }), email = str(fd, 'email', { min: 5, max: 160, label: 'Email', re: EMAIL }).toLowerCase()
    const pass = str(fd, 'password', { min: 8, max: 200, label: 'Password' })
    const u = await one('insert into users (name,email,pass) values ($1,$2,$3) on conflict (email) do nothing returning id', [name, email, await hashPass(pass)])
    if (!u) throw new Oops('An account with this email already exists. Sign in instead.')
    await signIn(u.id)
    return { ok: `Welcome, ${name.split(' ')[0]}`, go: safeNext(str(fd, 'next')) }
  })
}
const DUMMY = `${'00'.repeat(16)}:${'00'.repeat(64)}`
export async function login(fd: FormData) {
  return run(async () => {
    const email = str(fd, 'email', { min: 3, label: 'Email' }).toLowerCase(), pass = str(fd, 'password', { min: 1, label: 'Password' })
    if (limited(`in:${await ip()}`, 30, 900_000) || limited(`in:${email}`, 8, 900_000)) throw new Oops('Too many attempts. Please wait 15 minutes and try again.')
    const u = await one('select u.*, s.status sstatus from users u left join sellers s on s.user_id=u.id where email=$1', [email])
    if (!(await checkPass(pass, u?.pass ?? DUMMY)) || !u) throw new Oops('That email and password do not match.')
    if (u.status !== 'active') throw new Oops('This account is suspended. Please contact support.')
    await signIn(u.id)
    const next = str(fd, 'next')
    return { ok: `Welcome back, ${u.name.split(' ')[0]}`, go: next ? safeNext(next) : u.role === 'admin' ? '/developer' : u.sstatus && u.sstatus !== 'unpaid' ? '/seller' : '/' }
  })
}
export async function logout() {
  return run(async () => { await signOut(); return { go: '/' } })
}
export async function forgot(fd: FormData) {
  return run(async () => {
    const email = str(fd, 'email', { min: 3, label: 'Email' }).toLowerCase()
    if (limited(`fg:${await ip()}`, 6, 3600_000)) throw new Oops('Too many requests. Please try again in an hour.')
    if (!mailReady() && process.env.NODE_ENV === 'production') throw new Oops(`Email is not set up yet. Write to ${(await settings()).supportEmail} to reset your password.`)
    const u = await one("select id,name from users where email=$1 and status='active'", [email])
    if (u) {
      const t = token()
      await q("insert into password_resets values ($1,$2, now()+interval '1 hour')", [sha(t), u.id])
      void mail(email, 'Reset your password', `Hi ${u.name},\n\nChoose a new password here (the link works for one hour):\n${appUrl()}/reset?token=${t}\n\nIf you didn't ask for this, ignore this email.`)
    }
    return { ok: 'If that email has an account, a reset link is on its way.' }
  })
}
export async function reset(fd: FormData) {
  return run(async () => {
    const pass = str(fd, 'password', { min: 8, max: 200, label: 'Password' }), h = await hashPass(pass)
    const r = await one('delete from password_resets where token_hash=$1 and expires_at>now() returning user_id', [sha(str(fd, 'token'))])
    if (!r) throw new Oops('This link has expired. Ask for a new one.')
    await q('update users set pass=$2 where id=$1', [r.user_id, h])
    await q('delete from sessions where user_id=$1', [r.user_id])
    return { ok: 'Password changed. Sign in with the new one.', go: '/login' }
  })
}
export async function saveProfile(fd: FormData) {
  return run(async () => {
    const u = await needUser()
    await q('update users set name=$2, phone=$3, company=$4, gstin=$5, state=$6 where id=$1', [u.id, str(fd, 'name', { min: 2, max: 80, label: 'Name' }),
      str(fd, 'phone', { max: 15, re: /^\+?[\d\s-]{10,15}$/, hint: 'Enter a 10-digit mobile number.' }) || null, str(fd, 'company', { max: 120 }) || null,
      str(fd, 'gstin', { max: 15 }).toUpperCase().replace(/^(.+)$/, (g) => { if (!GSTIN.test(g)) throw new Oops('That GSTIN is not valid.'); return g }) || null, str(fd, 'state', { max: 60 }) || null])
    return { ok: 'Profile saved' }
  })
}
export async function changePassword(fd: FormData) {
  return run(async () => {
    const u = await needUser(), row = await one('select pass from users where id=$1', [u.id])
    if (limited(`cp:${u.id}`, 8, 900_000)) throw new Oops('Too many attempts. Please wait 15 minutes.')
    if (!(await checkPass(str(fd, 'current', { min: 1, label: 'Current password' }), row!.pass))) throw new Oops('Your current password is not right.')
    await q('update users set pass=$2 where id=$1', [u.id, await hashPass(str(fd, 'password', { min: 8, max: 200, label: 'New password' }))])
    await q('delete from sessions where user_id=$1', [u.id])
    await signIn(u.id)
    return { ok: 'Password changed. Other devices were signed out.' }
  })
}
export async function readNotifications() {
  return run(async () => { const u = await needUser(); await q('update notifications set read=true where user_id=$1 and not read', [u.id]) })
}
export async function openTicket(fd: FormData) {
  return run(async () => {
    const u = await needUser('/support')
    if (limited(`tk:${u.id}`, 10, 3600_000)) throw new Oops('You have opened many tickets. Please wait a little.')
    const subject = str(fd, 'subject', { min: 4, max: 140, label: 'Subject' }), body = str(fd, 'body', { min: 10, max: 4000, label: 'Message' })
    const id = await tx(async (d) => {
      const t = (await d.query('insert into tickets (user_id,subject,topic) values ($1,$2,$3) returning id', [u.id, subject, str(fd, 'topic', { max: 30 }) || 'other'])).rows[0]
      await d.query('insert into ticket_messages (ticket_id,user_id,body) values ($1,$2,$3)', [t.id, u.id, body])
      await tellAdmins(d, 'New support ticket', subject, `/developer/tickets/${t.id}`)
      return t.id
    })
    return { ok: 'Ticket opened. We will reply here.', go: `/support/${id}` }
  })
}
export async function replyTicket(ticketId: number, fd: FormData) {
  return run(async () => {
    const u = await needUser('/support'), body = str(fd, 'body', { min: 1, max: 4000, label: 'Reply' })
    const t = await one('select * from tickets where id=$1', [int(ticketId)])
    if (!t || (t.user_id !== u.id && u.role !== 'admin')) throw new Oops('Ticket not found.')
    const staff = u.role === 'admin' && t.user_id !== u.id
    await q('insert into ticket_messages (ticket_id,user_id,body) values ($1,$2,$3)', [t.id, u.id, body])
    await q('update tickets set status=$2, updated_at=now() where id=$1', [t.id, staff ? 'answered' : 'open'])
    if (staff) await notify(db(), t.user_id, 'Support replied', t.subject, `/support/${t.id}`)
    else await tellAdmins(db(), 'Ticket reply', t.subject, `/developer/tickets/${t.id}`)
    return { ok: 'Reply sent' }
  })
}
export async function closeTicket(ticketId: number) {
  return run(async () => {
    const u = await needUser('/support')
    await q("update tickets set status='closed', updated_at=now() where id=$1 and (user_id=$2 or $3)", [int(ticketId), u.id, u.role === 'admin'])
    return { ok: 'Ticket closed' }
  })
}
