import { Editor } from '@/components/Editor'
import { Head } from '@/components/ui'
import { needSeller } from '@/lib/auth'
import { categories } from '@/lib/settings'
export default async function Page() { const u = await needSeller(); return <><Head title="Add a product" /><Editor cats={await categories()} store={u.storeName} /></> }
