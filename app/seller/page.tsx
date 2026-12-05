import type { Metadata } from 'next'
import { SellerOverview } from '@/components/mercado/seller/seller-overview'

export const metadata: Metadata = {
  title: 'Seller overview',
}

export default function SellerOverviewPage() {
  return <SellerOverview />
}
