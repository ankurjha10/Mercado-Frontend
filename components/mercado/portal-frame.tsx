'use client'

import type { ComponentType, ReactNode, SVGProps } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import {
  ArrowRightOnRectangleIcon,
  ArrowUturnLeftIcon,
  BuildingStorefrontIcon,
  ChartBarSquareIcon,
  ChevronDownIcon,
  ClipboardDocumentListIcon,
  CubeIcon,
  MoonIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  SunIcon,
  TagIcon,
  UsersIcon,
} from '@heroicons/react/24/outline'
import { AppShell } from '@astryxdesign/core/AppShell'
import { Avatar } from '@astryxdesign/core/Avatar'
import { Button } from '@astryxdesign/core/Button'
import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuItem,
} from '@astryxdesign/core/DropdownMenu'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Link } from '@astryxdesign/core/Link'
import { HStack } from '@astryxdesign/core/Layout'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { SideNav, SideNavItem, SideNavSection } from '@astryxdesign/core/SideNav'
import { TopNav } from '@astryxdesign/core/TopNav'
import { useThemeSettings } from '@/components/app-providers'
import { useSession } from '@/lib/session'
import type { Role } from '@/lib/types'
import { RequireRole } from './require-role'
import { MercadoBrandMark } from './storefront-header'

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
  allowed: ['SELLER'],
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
    { label: 'Orders', href: '/admin/orders', icon: ShoppingBagIcon, isActive: (p) => p.startsWith('/admin/orders') },
    { label: 'Returns', href: '/admin/returns', icon: ArrowUturnLeftIcon, isActive: (p) => p.startsWith('/admin/returns') },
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
  const portal = area === 'seller' ? SELLER_PORTAL : ADMIN_PORTAL

  return (
    <RequireRole allowed={portal.allowed}>
      <AppShell
        topNav={
          <TopNav
            heading={
              <Link href={portal.home} style={{ textDecoration: 'none' }}>
                <MercadoBrandMark subtitle={portal.title} />
              </Link>
            }
            label={`${portal.title} navigation`}
            endContent={<PortalActions />}
          />
        }
        sideNav={
          <SideNav>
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
  const { session, signOut } = useSession()
  const { mode, setMode } = useThemeSettings()
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const isDark = mode === 'dark' || (mode === 'system' && Boolean(prefersDark))

  return (
    <HStack gap={2} vAlign="center">
      <Button label="Storefront" variant="ghost" href="/" />
      <IconButton
        label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
        variant="ghost"
        icon={<Icon icon={isDark ? SunIcon : MoonIcon} />}
        onClick={() => setMode(isDark ? 'light' : 'dark')}
      />
      {session ? (
        <DropdownMenu
          alignment="end"
          renderTrigger={(triggerProps) => (
            <button
              type="button"
              className="mercado-avatar-trigger"
              aria-label={`Account menu (${session.username})`}
              {...triggerProps}
            >
              <Avatar name={session.username} size="xsm" tooltip={false} />
              <Icon icon={ChevronDownIcon} size="sm" />
            </button>
          )}
        >
          <DropdownMenuItem label="My account" description={session.username} href="/account" />
          <DropdownMenuDivider />
          <DropdownMenuItem
            label="Sign out"
            icon={<Icon icon={ArrowRightOnRectangleIcon} />}
            variant="destructive"
            onClick={() => {
              signOut()
              router.push('/')
            }}
          />
        </DropdownMenu>
      ) : null}
    </HStack>
  )
}
