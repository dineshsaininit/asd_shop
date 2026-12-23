import 'server-only'
import { createCipheriv, createDecipheriv, createHash, createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto'
import { promisify } from 'node:util'

const kdf = promisify(scrypt) as (p: string, s: Buffer, n: number) => Promise<Buffer>
export const sha = (s: string) => createHash('sha256').update(s).digest('hex')
export const token = () => randomBytes(32).toString('base64url')

export async function hashPass(p: string) {
  const salt = randomBytes(16)
  return `${salt.toString('hex')}:${(await kdf(p, salt, 64)).toString('hex')}`
}
export async function checkPass(p: string, stored: string) {
  const [s, h] = stored.split(':')
  return timingSafeEqual(await kdf(p, Buffer.from(s, 'hex'), 64), Buffer.from(h, 'hex'))
}

function key() {
  if (!process.env.APP_SECRET || process.env.APP_SECRET.length < 32) throw new Error('APP_SECRET must be set (32+ characters)')
  return createHash('sha256').update(process.env.APP_SECRET).digest()
}
export function seal(text: string) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv)
  const body = Buffer.concat([c.update(text, 'utf8'), c.final()])
  return Buffer.concat([iv, c.getAuthTag(), body]).toString('base64')
}
export function unseal(b64: string) {
  const b = Buffer.from(b64, 'base64'), d = createDecipheriv('aes-256-gcm', key(), b.subarray(0, 12))
  d.setAuthTag(b.subarray(12, 28))
  return Buffer.concat([d.update(b.subarray(28)), d.final()]).toString('utf8')
}
export function hmacOk(body: string, secret: string, given: string) {
  const a = Buffer.from(createHmac('sha256', secret).update(body).digest('hex')), b = Buffer.from(given)
  return a.length === b.length && timingSafeEqual(a, b)
}
const ABC = '23456789ABCDEFGHJKLMNPQRSTUVWXYZ'
const chunk = (n: number) => Array.from(randomBytes(n), (b) => ABC[b % 32]).join('')
export const licenseKey = () => [chunk(5), chunk(5), chunk(5), chunk(5)].join('-')
export const orderNumber = () => `ASD${new Date().toISOString().slice(2, 10).replaceAll('-', '')}-${chunk(6)}`
