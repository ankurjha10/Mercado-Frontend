import { Suspense } from 'react'
import type { Metadata } from 'next'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { AdminSellers } from '@/components/mercado/admin/admin-sellers'

export const metadata: Metadata = {
  title: 'Seller management',
}

export default function AdminSellersPage() {
  return (
    <Suspense fallback={<Skeleton height={320} />}>
      <AdminSellers />
    </Suspense>
  )
}
