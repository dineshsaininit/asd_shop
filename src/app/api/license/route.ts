// Public API that sellers call from inside their software. POST { action: activate|check|deactivate, key, product, machine }
import { limited } from '@/lib/auth'
import { tx } from '@/lib/db'

const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST' }
const out = (b: object, status = 200) => Response.json(b, { status, headers: cors })
export const OPTIONS = () => new Response(null, { status: 204, headers: cors })
export async function POST(req: Request) {
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0] ?? 'local'
  if (limited(`lic:${ip}`, 60, 60_000)) return out({ valid: false, reason: 'rate_limited' }, 429)
  const b = await req.json().catch(() => ({}))
  const { action = 'check', key, product, machine } = b as Record<string, string>
  if (typeof key !== 'string' || typeof product !== 'string' || (action !== 'check' && (typeof machine !== 'string' || !machine || machine.length > 200))) return out({ valid: false, reason: 'bad_request' }, 400)
  return tx(async (db) => {
    const l = (await db.query('select l.* from licenses l join products p on p.id=l.product_id where l.key=$1 and p.slug=$2 for update of l', [key.trim(), product])).rows[0]
    if (!l) return out({ valid: false, reason: 'not_found' }, 404)
    if (l.status !== 'active') return out({ valid: false, reason: l.status })
    if (l.expires_at && new Date(l.expires_at) < new Date()) return out({ valid: false, reason: 'expired', expires_at: l.expires_at })
    if (action === 'deactivate') await db.query('delete from activations where license_id=$1 and machine=$2', [l.id, machine])
    const list = (await db.query('select machine from activations where license_id=$1', [l.id])).rows, known = list.some((a) => a.machine === machine)
    let used = list.length
    if (action === 'activate' && !known) {
      if (used >= l.seats) return out({ valid: false, reason: 'no_seats_left', seats: l.seats, used })
      await db.query('insert into activations (license_id,machine) values ($1,$2)', [l.id, machine])
      used++
    }
    if (known && action !== 'deactivate') await db.query('update activations set last_seen=now() where license_id=$1 and machine=$2', [l.id, machine])
    return out({ valid: true, activated: action === 'activate' || (action === 'check' && known), seats: l.seats, used, expires_at: l.expires_at })
  })
}
