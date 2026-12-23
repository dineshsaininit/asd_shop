import { answerQuestion, replyReview } from '@/actions/seller'
import { Form, Submit } from '@/components/client'
import { Head, Stars } from '@/components/ui'
import { needSeller } from '@/lib/auth'
import { q } from '@/lib/db'
import { ago } from '@/lib/format'
export default async function Page() {
  const u = await needSeller(), [qs, rs] = await Promise.all([q('select x.*,p.name product,u.name from questions x join products p on p.id=x.product_id join users u on u.id=x.user_id where p.seller_id=$1 order by (x.answer is null) desc, x.id desc limit 60', [u.sellerId]), q('select r.*,p.name product,u.name from reviews r join products p on p.id=r.product_id join users u on u.id=r.user_id where p.seller_id=$1 and not r.hidden order by (r.reply is null) desc, r.id desc limit 60', [u.sellerId])])
  const R = ({ a, l }: { a: (fd: FormData) => Promise<object>; l: string }) => <Form action={a} reset className="mt-3 flex gap-2"><input name="body" className="field" placeholder={l} aria-label={l} required /><Submit className="btn-plum">Send</Submit></Form>
  return <><Head title="Questions and reviews" /><div className="grid items-start gap-6 xl:grid-cols-2"><section><h2 className="mb-3 text-xl">Questions</h2><div className="space-y-3">{qs.map((x) => <div key={x.id} className="card p-5"><p className="text-sm text-mute">{x.product}, {x.name}, {ago(x.created_at)}</p><p className="font-semibold">{x.body}</p>{x.answer ? <p className="mt-2">{x.answer}</p> : <R a={answerQuestion.bind(null, x.id)} l="Write an answer" />}</div>)}{!qs.length && <p className="text-mute">No questions yet.</p>}</div></section>
    <section><h2 className="mb-3 text-xl">Reviews</h2><div className="space-y-3">{rs.map((x) => <div key={x.id} className="card p-5"><div className="flex items-center justify-between"><Stars v={x.rating} /><span className="text-sm text-mute">{ago(x.created_at)}</span></div><p className="mt-1 font-semibold">{x.title}</p><p>{x.body}</p><p className="text-sm text-mute">{x.name} on {x.product}</p>{x.reply ? <p className="mt-3 rounded-lg bg-soft p-3">{x.reply}</p> : <R a={replyReview.bind(null, x.id)} l="Reply in public" />}</div>)}{!rs.length && <p className="text-mute">No reviews yet.</p>}</div></section></div></>
}
