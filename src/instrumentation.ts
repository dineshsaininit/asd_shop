/** Render's free plan sleeps after 15 minutes without visitors. Calling our own public address every 10 minutes prevents that. */
export function register() {
  const base = process.env.RENDER_EXTERNAL_URL
  if (process.env.NEXT_RUNTIME !== 'nodejs' || !base) return
  let first = true
  const ping = async () => {
    try {
      const r = await fetch(`${base}/api/ping`, { cache: 'no-store', signal: AbortSignal.timeout(30_000) })
      if (!r.ok) console.warn('keep-alive ping returned', r.status)
      else if (first) { first = false; console.log('keep-alive is on: pinging every 10 minutes') }
    } catch (e) {
      console.warn('keep-alive ping failed:', (e as Error).message)
    }
  }
  setTimeout(ping, 20_000).unref()
  setInterval(ping, 10 * 60_000).unref()
}
