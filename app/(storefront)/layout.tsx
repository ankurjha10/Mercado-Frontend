import type { ReactNode } from 'react'
import { StorefrontFrame } from '@/components/mercado/storefront-frame'

export default function StorefrontLayout({ children }: { children: ReactNode }) {
  return <StorefrontFrame>{children}</StorefrontFrame>
}
