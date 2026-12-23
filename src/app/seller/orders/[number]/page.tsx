import { Project } from '@/components/Project'
import { needSeller } from '@/lib/auth'
export default async function Page({ params }: { params: Promise<{ number: string }> }) {
  return <Project number={(await params).number} u={await needSeller()} side="seller" />
}
