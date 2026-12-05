import type { ReactNode } from 'react'
import { PortalFrame } from '@/components/mercado/portal-frame'

export default function SellerLayout({ children }: { children: ReactNode }) {
  return <PortalFrame area="seller">{children}</PortalFrame>
}
