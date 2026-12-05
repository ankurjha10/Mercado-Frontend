import type { Metadata } from 'next'
import { SellerProducts } from '@/components/mercado/seller/seller-products'

export const metadata: Metadata = {
  title: 'Seller products',
}

export default function SellerProductsPage() {
  return <SellerProducts />
}
