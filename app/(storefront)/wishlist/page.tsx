import type { Metadata } from 'next'
import { RequireRole } from '@/components/mercado/require-role'
import { WishlistPage } from '@/components/mercado/wishlist-page'
import { ROLE_OPTIONS } from '@/lib/types'

export const metadata: Metadata = {
  title: 'Wishlist',
}

export default function Wishlist() {
  return (
    <RequireRole allowed={ROLE_OPTIONS}>
      <WishlistPage />
    </RequireRole>
  )
}
