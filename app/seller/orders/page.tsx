import type { Metadata } from 'next'
import { SellerOrders } from '@/components/mercado/seller/seller-orders'

export const metadata: Metadata = {
  title: 'Seller orders',
}

export default function SellerOrdersPage() {
  return <SellerOrders />
}
