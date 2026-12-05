import type { Metadata } from 'next'
import { ProductWorkspaceForm } from '@/components/mercado/seller/product-workspace-form'

export const metadata: Metadata = {
  title: 'Add product',
}

export default function NewSellerProductPage() {
  return <ProductWorkspaceForm productId={null} />
}
