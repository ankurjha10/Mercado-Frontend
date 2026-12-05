import type { Metadata } from 'next'
import { AdminOrders } from '@/components/mercado/admin/admin-orders'

export const metadata: Metadata = {
  title: 'Marketplace orders',
}

export default function AdminOrdersPage() {
  return <AdminOrders />
}
