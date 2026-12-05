'use client'

import { usePathname, useRouter } from 'next/navigation'
import { Selector } from '@astryxdesign/core/Selector'
import { useSession } from '@/lib/session'

const WORKSPACE_OPTIONS = [
  { value: '/', label: 'Customer Storefront' },
  { value: '/seller', label: 'Seller Dashboard' },
  { value: '/admin', label: 'Admin Dashboard' },
]

function activeWorkspace(pathname: string) {
  if (pathname.startsWith('/admin')) return '/admin'
  if (pathname.startsWith('/seller')) return '/seller'
  return '/'
}

export function WorkspaceSwitcher() {
  const { session } = useSession()
  const pathname = usePathname()
  const router = useRouter()

  if (!session || session.role === 'CUSTOMER') return null

  const options =
    session.role === 'ADMIN'
      ? WORKSPACE_OPTIONS
      : WORKSPACE_OPTIONS.filter((option) => option.value !== '/admin')

  return (
    <Selector
      label="Workspace"
      isLabelHidden
      options={options}
      value={activeWorkspace(pathname)}
      onChange={(href) => router.push(href)}
      width={220}
    />
  )
}
