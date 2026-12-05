import type { Metadata } from 'next'
import { CheckoutPage } from '@/components/mercado/checkout-page'
import { RequireRole } from '@/components/mercado/require-role'
import { ROLE_OPTIONS } from '@/lib/types'

export const metadata: Metadata = {
  title: 'Checkout',
}

export default function Checkout() {
  return (
    <RequireRole allowed={ROLE_OPTIONS}>
      <CheckoutPage />
    </RequireRole>
  )
}
