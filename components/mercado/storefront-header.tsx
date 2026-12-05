'use client'

import { Suspense, useEffect, useState, type FormEvent } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowRightOnRectangleIcon,
  ChevronDownIcon,
  ClipboardDocumentListIcon,
  HeartIcon,
  MagnifyingGlassIcon,
  MoonIcon,
  ShoppingBagIcon,
  SunIcon,
  UserCircleIcon,
} from '@heroicons/react/24/outline'
import { Avatar } from '@astryxdesign/core/Avatar'
import { Button } from '@astryxdesign/core/Button'
import {
  DropdownMenu,
  DropdownMenuDivider,
  DropdownMenuItem,
} from '@astryxdesign/core/DropdownMenu'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Icon } from '@astryxdesign/core/Icon'
import { Link } from '@astryxdesign/core/Link'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { TopNav, TopNavItem } from '@astryxdesign/core/TopNav'
import { useThemeSettings } from '@/components/app-providers'
import { useSession } from '@/lib/session'
import { useCart } from '@/lib/queries'
import { CartDrawer } from './cart-drawer'

function countCartItems(quantities: number[]) {
  return quantities.reduce((sum, quantity) => sum + quantity, 0)
}

export function MercadoBrandMark({ subtitle }: { subtitle?: string }) {
  return (
    <span className="mercado-brand-mark">
      <span className="mercado-brand-badge" aria-hidden="true">
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none">
          <path
            d="M6.5 8.5V7a5.5 5.5 0 0 1 11 0v1.5M4.75 8.5h14.5l1 11a1.75 1.75 0 0 1-1.74 1.9H5.49a1.75 1.75 0 0 1-1.74-1.9l1-11Z"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>
      <span>
        <span className="mercado-brand-wordmark">Mercado</span>
        {subtitle ? (
          <span
            style={{
              display: 'block',
              fontSize: '0.7rem',
              color: 'var(--color-text-secondary)',
              fontWeight: 500,
              marginTop: 2,
            }}
          >
            {subtitle}
          </span>
        ) : null}
      </span>
    </span>
  )
}

function HeaderSearchBar({ isFullWidth = false }: { isFullWidth?: boolean }) {
  const pathname = usePathname()
  const router = useRouter()
  const searchParams = useSearchParams()
  const urlQuery = searchParams.get('q') ?? ''
  const [draft, setDraft] = useState(urlQuery)

  useEffect(() => {
    setDraft(urlQuery)
  }, [urlQuery])

  function navigateSearch(nextValue: string) {
    const params = pathname === '/' ? new URLSearchParams(searchParams.toString()) : new URLSearchParams()
    if (nextValue.trim()) {
      params.set('q', nextValue.trim())
    } else {
      params.delete('q')
    }
    params.delete('page')
    const qs = params.toString()
    const target = qs ? `/?${qs}` : '/'
    if (pathname === '/') {
      router.replace(target, { scroll: false })
    } else {
      router.push(target)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    navigateSearch(draft)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className={isFullWidth ? undefined : 'mercado-nav-search'}
      style={isFullWidth ? { width: '100%' } : undefined}
      role="search"
    >
      <TextInput
        label="Search products and categories"
        isLabelHidden
        placeholder="Search products, categories…"
        startIcon={MagnifyingGlassIcon}
        value={draft}
        onChange={(value) => {
          setDraft(value)
          if (pathname === '/') {
            navigateSearch(value)
          }
        }}
        hasClear
        width="fill"
      />
    </form>
  )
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
  const isSeller = session?.role === 'SELLER'
  const isAdmin = session?.role === 'ADMIN'
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const isDark = mode === 'dark' || (mode === 'system' && Boolean(prefersDark))
  const isCompact = useMediaQuery('(max-width: 859px)')
  const isShopActive = pathname === '/' || pathname.startsWith('/products')

  return (
    <>
      <header className="mercado-nav-shell">
        <div className="mercado-nav-inner">
          <TopNav
            heading={
              <Link href="/" style={{ textDecoration: 'none' }}>
                <MercadoBrandMark />
              </Link>
            }
            label="Main navigation"
            centerContent={
              isCompact ? undefined : (
                <Suspense fallback={null}>
                  <HeaderSearchBar />
                </Suspense>
              )
            }
            endContent={
              <HStack gap={2} vAlign="center">
                {!isCompact && session ? (
                  <TopNavItem
                    label="Orders"
                    href="/orders"
                    isSelected={pathname.startsWith('/orders')}
                  />
                ) : null}
                {!isCompact && isSeller ? (
                  <TopNavItem
                    label="Seller"
                    href="/seller"
                    isSelected={pathname.startsWith('/seller')}
                  />
                ) : null}
                {!isCompact && isAdmin ? (
                  <TopNavItem
                    label="Admin"
                    href="/admin"
                    isSelected={pathname.startsWith('/admin')}
                  />
                ) : null}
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
                      variant={cartCount > 0 ? 'primary' : 'secondary'}
                      icon={<Icon icon={ShoppingBagIcon} />}
                      isIconOnly={cartCount === 0}
                      onClick={() => setIsCartOpen(true)}
                    >
                      {cartCount > 0 ? cartCount : undefined}
                    </Button>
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
                      <DropdownMenuItem
                        label="Account"
                        description={session.username}
                        icon={<Icon icon={UserCircleIcon} />}
                        href="/account"
                      />
                      <DropdownMenuItem
                        label="My orders"
                        icon={<Icon icon={ClipboardDocumentListIcon} />}
                        href="/orders"
                      />
                      <DropdownMenuItem
                        label="Wishlist"
                        icon={<Icon icon={HeartIcon} />}
                        href="/wishlist"
                      />
                      {isSeller ? (
                        <DropdownMenuItem label="Seller Dashboard" href="/seller" />
                      ) : null}
                      {isAdmin ? (
                        <DropdownMenuItem label="Admin Dashboard" href="/admin" />
                      ) : null}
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
          />
          {isCompact ? (
            <VStack gap={2} paddingBlockEnd={3}>
              <Suspense fallback={null}>
                <HeaderSearchBar isFullWidth />
              </Suspense>
              <HStack gap={2} wrap="wrap">
                <Button
                  label="Shop"
                  variant={isShopActive ? 'secondary' : 'ghost'}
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
                {isSeller ? (
                  <Button label="Seller" variant="ghost" size="sm" href="/seller" />
                ) : null}
                {isAdmin ? (
                  <Button label="Admin" variant="ghost" size="sm" href="/admin" />
                ) : null}
              </HStack>
            </VStack>
          ) : null}
        </div>
      </header>
      {session ? <CartDrawer isOpen={isCartOpen} onOpenChange={setIsCartOpen} /> : null}
    </>
  )
}
