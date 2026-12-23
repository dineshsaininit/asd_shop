export async function upload(f: File, kind: 'image' | 'build' | 'chat') {
  const r = await fetch(`/api/upload?kind=${kind}&name=${encodeURIComponent(f.name)}`, { method: 'POST', body: f }), j = await r.json().catch(() => ({ error: 'The upload failed. Please try again.' }))
  if (!r.ok) throw new Error(j.error)
  return j as { id: string; name: string; size: number }
}
