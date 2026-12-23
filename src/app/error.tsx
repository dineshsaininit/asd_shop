'use client'
export default function Err({ reset }: { reset: () => void }) {
  return <div className="wrap grid min-h-[60vh] place-items-center text-center"><div><h1 className="text-3xl">This page didn&apos;t load</h1><p className="mt-2 text-mute">Something went wrong on our side. Your cart and orders are safe.</p><button className="btn-brand mt-6" onClick={reset}>Try again</button></div></div>
}
