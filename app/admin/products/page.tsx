import type { Metadata } from 'next'
import { AdminProducts } from '@/components/mercado/admin/admin-products'

export const metadata: Metadata = {
  title: 'Catalog moderation',
}

export default function AdminProductsPage() {
  return <AdminProducts />
}
