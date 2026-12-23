import { appUrl } from '@/lib/settings'
export default function robots() { return { rules: { userAgent: '*', allow: '/', disallow: ['/seller', '/developer', '/account', '/orders', '/library', '/checkout', '/api'] }, sitemap: `${appUrl()}/sitemap.xml` } }
