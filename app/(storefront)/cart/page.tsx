import type { Metadata } from 'next'
import { CartPage } from '@/components/mercado/cart-page'
import { RequireRole } from '@/components/mercado/require-role'
import { ROLE_OPTIONS } from '@/lib/types'

export const metadata: Metadata = {
  title: 'Cart',
}

export default function Cart() {
  return (
    <RequireRole allowed={ROLE_OPTIONS}>
      <CartPage />
    </RequireRole>
  )
}
