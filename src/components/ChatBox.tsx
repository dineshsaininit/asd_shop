'use client'
import { useRouter } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { FileText, Loader2, Paperclip, SendHorizontal, X } from 'lucide-react'
import { sendMessage } from '@/actions/project'
import { bytes } from '@/lib/format'
import { upload } from '@/lib/upload'
import { useAct, useToast } from './client'

type Up = { id: string; name: string; size: number }
/** Asks the server for new messages while the page is on screen. */
export function Live({ every = 8000 }: { every?: number }) {
  const router = useRouter()
  useEffect(() => { const t = setInterval(() => { if (document.visibilityState === 'visible') router.refresh() }, every); return () => clearInterval(t) }, [every, router])
  return null
}
export function Log({ n, children }: { n: number; children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { const e = ref.current; if (e) e.scrollTop = e.scrollHeight }, [n])
  return <div ref={ref} tabIndex={0} role="log" aria-label="Messages" className="chatlog flex-1 space-y-3 overflow-y-auto p-4 sm:p-5">{children}</div>
}
export function Composer({ chatId }: { chatId: number }) {
  const [busy, go] = useAct(), [v, set] = useState(''), [f, setF] = useState<Up | null>(null), [up, setUp] = useState(false), toast = useToast()
  const send = () => {
    if (busy || up || (!v.trim() && !f)) return
    const fd = new FormData(); fd.set('body', v); fd.set('file_id', f?.id ?? '')
    go(() => sendMessage(chatId, fd), (r) => { if (!r.error) { set(''); setF(null) } })
  }
  return (
    <form className="border-t border-line p-3" onSubmit={(e) => { e.preventDefault(); send() }}>
      {f && <div className="pop mb-2 flex items-center gap-2 rounded-lg bg-soft px-3 py-2 text-sm"><FileText size={16} /><span className="min-w-0 flex-1 truncate">{f.name}, {bytes(f.size)}</span><button type="button" aria-label="Remove attachment" onClick={() => setF(null)}><X size={16} /></button></div>}
      <div className="flex items-end gap-2">
        <label className="btn-line shrink-0 cursor-pointer px-3!" title="Attach a file, up to 10 MB">{up ? <Loader2 size={19} className="animate-spin" /> : <Paperclip size={19} />}<span className="sr-only">Attach a file</span><input type="file" className="sr-only" disabled={up} onChange={async (e) => { const x = e.target.files?.[0]; e.target.value = ''; if (!x) return; setUp(true); try { setF(await upload(x, 'chat')) } catch (z) { toast((z as Error).message, true) } setUp(false) }} /></label>
        <textarea value={v} onChange={(e) => set(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); send() } }} rows={1} maxLength={4000} className="field max-h-40" style={{ minHeight: 46, fieldSizing: 'content' } as React.CSSProperties} placeholder="Write a message or paste a link" aria-label="Message" />
        <button className="btn-brand shrink-0 px-4!" disabled={busy || up || (!v.trim() && !f)} aria-label="Send">{busy ? <Loader2 size={19} className="animate-spin" /> : <SendHorizontal size={19} />}</button>
      </div>
    </form>
  )
}
/** Several attachments for the order form, kept in a hidden field. */
export function Attach({ name }: { name: string }) {
  const [l, set] = useState<Up[]>([]), [up, setUp] = useState(false), toast = useToast()
  return <div><input type="hidden" name={name} value={l.map((x) => x.id).join(',')} />
    <div className="flex flex-wrap gap-2">{l.map((x) => <span key={x.id} className="pop flex min-h-11 items-center gap-2 rounded-xl bg-soft px-3 text-sm"><FileText size={16} /><span className="max-w-44 truncate">{x.name}</span><button type="button" aria-label={`Remove ${x.name}`} onClick={() => set(l.filter((y) => y.id !== x.id))}><X size={15} /></button></span>)}
      {l.length < 5 && <label className="btn-line cursor-pointer border-dashed!">{up ? <Loader2 size={18} className="animate-spin" /> : <Paperclip size={18} />}Attach files<input type="file" multiple className="sr-only" disabled={up} onChange={async (e) => { const fs = [...(e.target.files ?? [])].slice(0, 5 - l.length); e.target.value = ''; setUp(true); for (const f of fs) try { const r = await upload(f, 'chat'); set((o) => [...o, r]) } catch (z) { toast((z as Error).message, true) } setUp(false) }} /></label>}</div></div>
}
/** The file the maker hands over. */
export function BuildFile() {
  const [f, set] = useState<Up | null>(null), [up, setUp] = useState(false), toast = useToast()
  return <label className="flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-line p-4 text-center transition hover:border-link hover:bg-link/6"><input type="hidden" name="file_id" value={f?.id ?? ''} />{up ? <Loader2 className="animate-spin" /> : <FileText className="text-link" />}<b className="mt-1">{up ? 'Uploading…' : f ? f.name : 'Upload the product'}</b><span className="text-sm text-mute">{f ? `${bytes(f.size)}. Click to replace.` : 'One file, up to 20 MB. A ZIP works well.'}</span><input type="file" className="sr-only" disabled={up} onChange={async (e) => { const x = e.target.files?.[0]; e.target.value = ''; if (!x) return; setUp(true); try { set(await upload(x, 'build')) } catch (z) { toast((z as Error).message, true) } setUp(false) }} /></label>
}
