'use client'

import type { ComponentType, ReactNode, SVGProps } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import {
  BuildingStorefrontIcon,
  ChartBarSquareIcon,
  ClipboardDocumentListIcon,
  CubeIcon,
  MoonIcon,
  ShieldCheckIcon,
  SunIcon,
  TagIcon,
  UsersIcon,
} from '@heroicons/react/24/outline'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Button } from '@astryxdesign/core/Button'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Link } from '@astryxdesign/core/Link'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { SideNav, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import { Text } from '@astryxdesign/core/Text'
import { TopNav } from '@astryxdesign/core/TopNav'
import { useThemeSettings } from '@/components/app-providers'
import { useSession } from '@/lib/session'
import type { Role } from '@/lib/types'
import { RequireRole } from './require-role'
import { WorkspaceSwitcher } from './workspace-switcher'

type HeroIcon = ComponentType<SVGProps<SVGSVGElement>>

interface PortalNavItem {
  label: string
  href: string
  icon: HeroIcon
  isActive: (pathname: string) => boolean
}

interface PortalConfig {
  title: string
  allowed: readonly Role[]
  home: string
  items: PortalNavItem[]
}

export const SELLER_PORTAL: PortalConfig = {
  title: 'Seller Portal',
  allowed: ['SELLER', 'ADMIN'],
  home: '/seller',
  items: [
    { label: 'Overview', href: '/seller', icon: ChartBarSquareIcon, isActive: (p) => p === '/seller' },
    { label: 'Products', href: '/seller/products', icon: CubeIcon, isActive: (p) => p.startsWith('/seller/products') },
    { label: 'Orders', href: '/seller/orders', icon: ClipboardDocumentListIcon, isActive: (p) => p.startsWith('/seller/orders') },
    { label: 'Store profile', href: '/seller/profile', icon: BuildingStorefrontIcon, isActive: (p) => p.startsWith('/seller/profile') },
  ],
}

export const ADMIN_PORTAL: PortalConfig = {
  title: 'Admin Portal',
  allowed: ['ADMIN'],
  home: '/admin',
  items: [
    { label: 'Overview', href: '/admin', icon: ChartBarSquareIcon, isActive: (p) => p === '/admin' },
    { label: 'Sellers', href: '/admin/sellers', icon: BuildingStorefrontIcon, isActive: (p) => p.startsWith('/admin/sellers') },
    { label: 'Users', href: '/admin/users', icon: UsersIcon, isActive: (p) => p.startsWith('/admin/users') },
    { label: 'Categories', href: '/admin/categories', icon: TagIcon, isActive: (p) => p.startsWith('/admin/categories') },
    { label: 'Catalog moderation', href: '/admin/products', icon: ShieldCheckIcon, isActive: (p) => p.startsWith('/admin/products') },
  ],
}

export function PortalFrame({
  area,
  children,
}: {
  area: 'seller' | 'admin'
  children: ReactNode
}) {
  const pathname = usePathname()
  const isCompact = useMediaQuery('(max-width: 719px)')
  const portal = area === 'seller' ? SELLER_PORTAL : ADMIN_PORTAL

  return (
    <RequireRole allowed={portal.allowed}>
      <AppShell
        topNav={
          <TopNav
            heading={
              <Link href={portal.home}>
                <Text weight="semibold">{portal.title}</Text>
              </Link>
            }
            label={`${portal.title} navigation`}
            endContent={<PortalActions />}
          />
        }
        sideNav={
          <SideNav>
            {isCompact ? (
              <SideNavSection title="Workspace">
                <VStack paddingInline={2} paddingBlock={1}>
                  <WorkspaceSwitcher />
                </VStack>
              </SideNavSection>
            ) : null}
            <SideNavSection title="Manage">
              {portal.items.map((item) => (
                <SideNavItem
                  key={item.href}
                  label={item.label}
                  href={item.href}
                  icon={<Icon icon={item.icon} />}
                  isSelected={item.isActive(pathname)}
                />
              ))}
            </SideNavSection>
          </SideNav>
        }
        mobileNav={{ hasToggle: true }}
        contentPadding={6}
      >
        {children}
      </AppShell>
    </RequireRole>
  )
}

function PortalActions() {
  const router = useRouter()
  const { signOut } = useSession()
  const { mode, setMode } = useThemeSettings()
  const isCompact = useMediaQuery('(max-width: 719px)')
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const isDark = mode === 'dark' || (mode === 'system' && Boolean(prefersDark))

  return (
    <HStack gap={2} vAlign="center">
      {isCompact ? null : <WorkspaceSwitcher />}
      <IconButton
        label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        variant="ghost"
        icon={<Icon icon={isDark ? SunIcon : MoonIcon} />}
        onClick={() => setMode(isDark ? 'light' : 'dark')}
      />
      <Button label="Storefront" variant="ghost" href="/" />
      <Button
        label="Sign out"
        variant="ghost"
        clickAction={() => {
          signOut()
          router.push('/')
        }}
      />
    </HStack>
  )
}
