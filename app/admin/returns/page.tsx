import type { Metadata } from 'next'
import { AdminReturns } from '@/components/mercado/admin/admin-returns'

export const metadata: Metadata = {
  title: 'Return requests',
}

export default function AdminReturnsPage() {
  return <AdminReturns />
}
