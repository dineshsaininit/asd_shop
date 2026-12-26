import './globals.css'
import type { Metadata, Viewport } from 'next'
import { Suspense } from 'react'
import { Toaster } from '@/components/client'
import { Progress } from '@/components/Progress'
import { appUrl } from '@/lib/settings'

export const metadata: Metadata = {
  metadataBase: new URL(appUrl()), title: { default: 'ASD Shop: software built around what you need', template: '%s | ASD Shop' },
  description: 'Describe the software you need and an independent Indian maker builds it. Pay a small advance, chat with the maker, and pay the rest when it is ready.',
}
export const viewport: Viewport = { themeColor: [{ media: '(prefers-color-scheme: light)', color: '#ffffff' }, { media: '(prefers-color-scheme: dark)', color: '#17191c' }], viewportFit: 'cover' }
export default function Root({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: "try{var t=localStorage.getItem('theme');document.documentElement.dataset.theme=t||(matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light')}catch(e){}" }} /></head>
      <body><Suspense><Progress /></Suspense><Toaster>{children}</Toaster></body>
    </html>
  )
}
