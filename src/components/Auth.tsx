export function AuthShell({ title, sub, children }: { title: string; sub?: React.ReactNode; children: React.ReactNode }) {
  return <div className="wrap max-w-[460px]! pt-10 sm:pt-16"><h1 className="text-3xl">{title}</h1>{sub && <p className="mt-2 text-mute">{sub}</p>}<div className="card mt-6 p-6 sm:p-7">{children}</div></div>
}
