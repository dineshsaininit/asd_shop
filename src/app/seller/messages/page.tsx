import { Inbox } from '@/components/Chat'
import { Head } from '@/components/ui'
import { needSeller } from '@/lib/auth'
export default async function Page() {
  const u = await needSeller()
  return <><Head title="Messages" sub="Shoppers and buyers, in one place" /><Inbox side="seller" id={u.sellerId} /></>
}
