// npm run admin -- email password   → creates a developer-portal admin, or resets the password of an existing user and makes them admin
import { randomBytes, scryptSync } from 'node:crypto'
const [email, pass] = process.argv.slice(2)
if (!email?.includes('@') || !pass || pass.length < 10) { console.error('Usage: npm run admin -- you@example.com "a password of 10+ characters"'); process.exit(1) }
const { db } = await import('./_db.mjs')
const salt = randomBytes(16)
const hash = `${salt.toString('hex')}:${scryptSync(pass, salt, 64).toString('hex')}`
const { rows } = await db.query(`insert into users (name,email,pass,role) values ('Admin',$1,$2,'admin') on conflict (email) do update set pass=$2, role='admin', status='active' returning id`, [email.toLowerCase(), hash])
await db.query('delete from sessions where user_id=$1', [rows[0].id])
console.log(`${email} can now sign in to /developer`)
await db.end()
