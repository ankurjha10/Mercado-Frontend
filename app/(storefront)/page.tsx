import { Suspense } from 'react'
import type { Metadata } from 'next'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { StorefrontHome } from '@/components/mercado/storefront-home'

export const metadata: Metadata = {
  title: 'Shop all products',
  description: 'Browse Mercado collections by category, search by name, and sort by price.',
}

export default function HomePage() {
  return (
    <Suspense fallback={<Skeleton height={480} />}>
      <StorefrontHome />
    </Suspense>
  )
}
