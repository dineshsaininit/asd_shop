export const inr = (paise: number) => {
  const neg = paise < 0 ? '−' : ''
  const n = Math.abs(paise) / 100
  return `${neg}₹${n.toLocaleString('en-IN', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 })}`
}
export const inrShort = (paise: number) => {
  const n = paise / 100, a = Math.abs(n)
  if (a >= 1e7) return `₹${+(n / 1e7).toFixed(2)}Cr`
  if (a >= 1e5) return `₹${+(n / 1e5).toFixed(2)}L`
  if (a >= 1e4) return `₹${+(n / 1e3).toFixed(1)}K`
  return inr(Math.round(paise / 100) * 100)
}
export const num = (n: number) => n.toLocaleString('en-IN')
const TZ = 'Asia/Kolkata'
export const day = (d: Date | string) => new Date(d).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ })
export const dayTime = (d: Date | string) => new Date(d).toLocaleString('en-IN', { day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', timeZone: TZ })
export const ago = (d: Date | string) => {
  const s = (Date.now() - new Date(d).getTime()) / 1000
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)} min ago`
  if (s < 86400) return `${Math.floor(s / 3600)} hr ago`
  if (s < 86400 * 14) return `${Math.floor(s / 86400)}d ago`
  return day(d)
}
export const off = (price: number, mrp: number) => (mrp > price ? Math.round((1 - price / mrp) * 100) : 0)
export const term = (days: number | null) => (!days ? 'Lifetime' : days === 365 ? '1 year' : days === 30 ? '1 month' : days % 365 === 0 ? `${days / 365} years` : `${days} days`)
export const slugify = (s: string) => s.toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60) || 'item'
export const bytes = (n: number) => (n > 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)
