import type { Metadata } from 'next'
import { OrdersPage } from '@/components/mercado/orders-page'
import { RequireRole } from '@/components/mercado/require-role'
import { ROLE_OPTIONS } from '@/lib/types'

export const metadata: Metadata = {
  title: 'My orders',
}

export default function Orders() {
  return (
    <RequireRole allowed={ROLE_OPTIONS}>
      <OrdersPage />
    </RequireRole>
  )
}
