// Says the server is up without touching the database, so pings don't keep Neon awake.
export const dynamic = 'force-dynamic'
export const GET = () => Response.json({ ok: true })
