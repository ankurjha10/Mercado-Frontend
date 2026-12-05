import type { ReactNode } from 'react'
import { PortalFrame } from '@/components/mercado/portal-frame'

export default function AdminLayout({ children }: { children: ReactNode }) {
  return <PortalFrame area="admin">{children}</PortalFrame>
}
