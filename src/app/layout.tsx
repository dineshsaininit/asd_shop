import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Toaster } from '@/components/client'
import { appUrl } from '@/lib/settings'

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()), title: { default: 'ASD Shop: software, off the shelf', template: '%s | ASD Shop' },
  description: 'Buy business, billing, education, trading and design software from independent Indian makers. Instant licence keys, GST invoices, secure Razorpay payments.',
}
export const viewport: Viewport = { themeColor: '#47092f', viewportFit: 'cover' }
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('theme');document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}catch(e){}" }} /></head>
      <body><Toaster>{children}</Toaster></body>
    </html>
  )
}
