'use client'

import { useState } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import {
  ArrowRightOnRectangleIcon,
  MoonIcon,
  ShoppingBagIcon,
  SunIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline'
import { Button } from '@astryxdesign/core/Button'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Icon } from '@astryxdesign/core/Icon'
import { Link } from '@astryxdesign/core/Link'
import { HStack } from '@astryxdesign/core/Layout'
import { Text } from '@astryxdesign/core/Text'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { TopNav, TopNavItem } from '@astryxdesign/core/TopNav'
import { useThemeSettings } from '@/components/app-providers'
import { useSession } from '@/lib/session'
import { useCart } from '@/lib/queries'
import { CartDrawer } from './cart-drawer'
import { WorkspaceSwitcher } from './workspace-switcher'

function countCartItems(quantities: number[]) {
  return quantities.reduce((sum, quantity) => sum + quantity, 0)
}

export function StorefrontHeader() {
  const pathname = usePathname()
  const router = useRouter()
  const { session, signOut } = useSession()
  const { mode, setMode } = useThemeSettings()
  const { data: cart } = useCart()
  const [isCartOpen, setIsCartOpen] = useState(false)

  const cartCount = session
    ? countCartItems((cart?.cartItems ?? []).map((item) => item.quantity))
    : 0
  const isSeller = session?.role === 'SELLER' || session?.role === 'ADMIN'
  const isAdmin = session?.role === 'ADMIN'
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const isDark = mode === 'dark' || (mode === 'system' && Boolean(prefersDark))
  const isCompact = useMediaQuery('(max-width: 719px)')
  const isStorefrontActive =
    !pathname.startsWith('/seller') &&
    !pathname.startsWith('/admin') &&
    !pathname.startsWith('/orders') &&
    !pathname.startsWith('/account') &&
    !pathname.startsWith('/cart') &&
    !pathname.startsWith('/checkout')

  return (
    <>
      <TopNav
        heading={
          <Link href="/">
            <Text weight="semibold">Mercado</Text>
          </Link>
        }
        label="Main navigation"
        endContent={
          <HStack gap={2} vAlign="center">
            {isCompact ? null : <WorkspaceSwitcher />}
            <IconButton
              label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
              variant="ghost"
              icon={<Icon icon={isDark ? SunIcon : MoonIcon} />}
              onClick={() => setMode(isDark ? 'light' : 'dark')}
            />
            {session ? (
              <>
                <Button
                  label={cartCount === 1 ? 'Cart, 1 item' : `Cart, ${cartCount} items`}
                  variant="secondary"
                  icon={<Icon icon={ShoppingBagIcon} />}
                  isIconOnly={cartCount === 0}
                  onClick={() => setIsCartOpen(true)}
                >
                  {cartCount > 0 ? cartCount : undefined}
                </Button>
                <Button
                  label={`Account (${session.username})`}
                  variant={pathname.startsWith('/account') ? 'secondary' : 'ghost'}
                  icon={<Icon icon={UserCircleIcon} />}
                  isIconOnly
                  href="/account"
                />
                <Button
                  label="Sign out"
                  variant="ghost"
                  icon={<Icon icon={ArrowRightOnRectangleIcon} />}
                  isIconOnly
                  clickAction={() => {
                    signOut()
                    router.push('/')
                  }}
                />
              </>
            ) : (
              <HStack gap={2} vAlign="center">
                <Button label="Sign in" variant="ghost" href="/sign-in" />
                {isCompact ? null : (
                  <Button label="Create account" variant="primary" href="/create-account" />
                )}
              </HStack>
            )}
          </HStack>
        }
      >
        {isCompact ? null : (
          <>
            <TopNavItem
              label="Customer Storefront"
              href="/"
              isSelected={isStorefrontActive}
            />
            {session ? (
              <TopNavItem label="My Orders" href="/orders" isSelected={pathname.startsWith('/orders')} />
            ) : null}
            {session ? (
              <TopNavItem label="Cart" href="/cart" isSelected={pathname.startsWith('/cart')} />
            ) : null}
            {isSeller ? (
              <TopNavItem label="Seller Dashboard" href="/seller" isSelected={pathname.startsWith('/seller')} />
            ) : null}
            {isAdmin ? (
              <TopNavItem label="Admin Dashboard" href="/admin" isSelected={pathname.startsWith('/admin')} />
            ) : null}
          </>
        )}
      </TopNav>
      {isCompact ? (
        <HStack gap={2} wrap="wrap" paddingBlockEnd={2}>
          <Button
            label="Storefront"
            variant={isStorefrontActive ? 'secondary' : 'ghost'}
            size="sm"
            href="/"
          />
          {session ? (
            <Button
              label="My Orders"
              variant={pathname.startsWith('/orders') ? 'secondary' : 'ghost'}
              size="sm"
              href="/orders"
            />
          ) : null}
          {session ? (
            <Button
              label="Cart"
              variant={pathname.startsWith('/cart') ? 'secondary' : 'ghost'}
              size="sm"
              href="/cart"
            />
          ) : null}
          {session ? (
            <Button
              label="Account"
              variant={pathname.startsWith('/account') ? 'secondary' : 'ghost'}
              size="sm"
              href="/account"
            />
          ) : null}
          {isSeller ? (
            <Button label="Seller" variant="ghost" size="sm" href="/seller" />
          ) : null}
          {isAdmin ? (
            <Button label="Admin" variant="ghost" size="sm" href="/admin" />
          ) : null}
        </HStack>
      ) : null}
      {session ? <CartDrawer isOpen={isCartOpen} onOpenChange={setIsCartOpen} /> : null}
    </>
  )
}
