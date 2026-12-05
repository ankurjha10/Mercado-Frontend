import type { Metadata } from 'next'
import { ProductWorkspaceForm } from '@/components/mercado/seller/product-workspace-form'

export const metadata: Metadata = {
  title: 'Edit product',
}

export default async function EditSellerProductPage({
  params,
}: {
  params: Promise<{ productId: string }>
}) {
  const { productId } = await params
  return <ProductWorkspaceForm productId={productId} />
}
