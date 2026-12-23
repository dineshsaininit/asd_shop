import { randomUUID } from 'node:crypto'
import { getUser, limited } from '@/lib/auth'
import { one, q } from '@/lib/db'

const MB = 1048576
const sniff = (b: Buffer) => b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) ? 'image/png' : b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff ? 'image/jpeg' : b.toString('latin1', 0, 4) === 'RIFF' && b.toString('latin1', 8, 12) === 'WEBP' ? 'image/webp' : null
const no = (error: string, status = 400) => Response.json({ error }, { status })

export async function POST(req: Request) {
  const u = await getUser()
  const params = new URL(req.url).searchParams, k = params.get('kind'), kind = k === 'build' || k === 'chat' ? k : 'image', chat = kind === 'chat'
  if (!u || (!chat && (!u.sellerId || u.sellerStatus === 'unpaid' || u.sellerStatus === 'suspended'))) return no('Not allowed', 403)
  if (req.headers.get('sec-fetch-site') !== 'same-origin') return no('Not allowed', 403)
  if (limited(`up:${u.id}`, 60, 3600_000)) return no('Too many uploads. Please wait a while.', 429)
  const max = { build: 20, chat: 10, image: 3 }[kind] * MB
  const tooBig = `That file is too big. The limit is ${max / MB} MB${kind === 'image' ? '' : '. For bigger files, paste a link instead'}.`
  if (Number(req.headers.get('content-length')) > max) return no(tooBig, 413)
  const parts: Uint8Array[] = []
  let size = 0
  if (!req.body) return no('No file received.')
  for await (const c of req.body as unknown as AsyncIterable<Uint8Array>) { size += c.length; if (size > max) return no(tooBig, 413); parts.push(c) }
  const data = Buffer.concat(parts), mime = kind === 'image' ? sniff(data) : (chat && sniff(data)) || 'application/octet-stream'
  if (!size) return no('That file is empty.')
  if (!mime) return no('Use a PNG, JPG or WebP image.')
  const used = await one(`select coalesce(sum(size),0) n from files where ${chat ? 'user_id' : 'seller_id'}=$1`, [chat ? u.id : u.sellerId])
  if (chat && used!.n + size > 100 * MB) return no('You have used your 100 MB of chat files. Paste a link instead.')
  if (used!.n + size > 150 * MB) return no('Your store has used its 150 MB of storage. Delete old releases or use download links.')
  const id = randomUUID(), name = (params.get('name') ?? 'file').replace(/[^\w. ()-]/g, '_').slice(-120)
  await q('insert into files (id,seller_id,user_id,kind,name,mime,size,data) values ($1,$2,$3,$4,$5,$6,$7,$8)', [id, chat ? null : u.sellerId, u.id, kind, name, mime, size, data])
  return Response.json({ id, name, size })
}
