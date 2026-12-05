import type { Metadata } from 'next'
import { SellerProfilePage } from '@/components/mercado/seller/seller-profile'

export const metadata: Metadata = {
  title: 'Store profile',
}

export default function SellerProfileRoute() {
  return <SellerProfilePage />
}
