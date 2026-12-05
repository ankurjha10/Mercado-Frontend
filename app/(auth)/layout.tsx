'use client'

import { useState, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { Moon, ShoppingBag, Store, Sun } from 'lucide-react'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { useThemeSettings } from '@/components/app-providers'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const SHOWCASE_COPY = {
  '/sign-in': {
    badge: 'Welcome back',
    headline: 'Every verified storefront and order, in one place.',
    subline:
      'Sign in to track active deliveries, manage your wishlist, or jump straight into your seller portal.',
  },
  '/create-account': {
    badge: 'Shopper Registration',
    headline: 'Curated goods from independent stores, delivered cleanly.',
    subline:
      'Create your customer account to save favorites, check out fast, and follow every shipment.',
  },
  '/become-seller': {
    badge: 'Seller Partner Studio',
    headline: 'Launch your storefront and reach buyers across Mercado.',
    subline:
      'Create your seller account to publish listings, manage inventory, and fulfil customer orders.',
  },
} as const

export default function AuthLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { mode, setMode } = useThemeSettings()
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const isDark = mode === 'dark' || (mode === 'system' && Boolean(prefersDark))

  const [panelSide, setPanelSide] = useState(() => ({
    pathname,
    isImageRight: pathname === '/create-account',
  }))

  if (panelSide.pathname !== pathname) {
    setPanelSide({
      pathname,
      isImageRight: !panelSide.isImageRight,
    })
  }

  const isSignUp = pathname === '/create-account'
  const isSeller = pathname === '/become-seller'
  const isImageRight = panelSide.isImageRight

  const copy =
    SHOWCASE_COPY[pathname as keyof typeof SHOWCASE_COPY] ?? SHOWCASE_COPY['/sign-in']

  return (
    <div className="relative h-dvh w-full overflow-hidden bg-[#FBF8F3] dark:bg-[#0f1013]">
      {/* Animated Showcase Panel: smoothly swaps Left <-> Right & crossfades per route */}
      <aside
        className={cn(
          'hidden lg:flex lg:absolute inset-y-0 left-0 w-1/2 z-20 flex-col justify-between overflow-hidden bg-stone-950 p-10 text-white transition-transform duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
          isImageRight ? 'translate-x-full' : 'translate-x-0',
        )}
      >
        {/* Sign-in showcase image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/auth-showcase.jpg"
          alt="Mercado curated marketplace showcase"
          className={cn(
            'absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
            !isSignUp && !isSeller ? 'opacity-100 scale-100' : 'opacity-0 scale-105',
          )}
        />
        {/* Customer sign-up showcase image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/auth-signup.jpg"
          alt="Mercado customer unboxing showcase"
          className={cn(
            'absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
            isSignUp ? 'opacity-100 scale-100' : 'opacity-0 scale-105',
          )}
        />
        {/* Seller partner showcase image */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/auth-seller.jpg"
          alt="Mercado seller partner studio"
          className={cn(
            'absolute inset-0 h-full w-full object-cover transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
            isSeller ? 'opacity-100 scale-100' : 'opacity-0 scale-105',
          )}
        />

        <div
          className={cn(
            'absolute inset-0 transition-colors duration-700',
            isSeller
              ? 'bg-gradient-to-t from-emerald-950/85 via-black/25 to-black/45'
              : 'bg-gradient-to-t from-black/80 via-black/20 to-black/45',
          )}
        />

        <div className="relative z-10 flex items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-2.5 text-white hover:opacity-90 transition-opacity"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-white text-stone-950 shadow-sm">
              <ShoppingBag className="h-5 w-5" />
            </span>
            <span className="text-lg font-semibold tracking-tight">Mercado</span>
          </Link>
        </div>

        <div
          key={`copy-${pathname}`}
          className={cn(
            'relative z-10 max-w-md space-y-3',
            isImageRight ? 'auth-panel-enter-right' : 'auth-panel-enter-left',
          )}
        >
          <span
            className={cn(
              'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium backdrop-blur-sm transition-colors duration-500',
              isSeller
                ? 'border-emerald-400/40 bg-emerald-500/20 text-emerald-100'
                : 'border-white/25 bg-white/10 text-white',
            )}
          >
            {isSeller ? <Store className="h-3.5 w-3.5" /> : null}
            {copy.badge}
          </span>
          <h2 className="text-2xl font-semibold leading-snug tracking-tight text-white">
            {copy.headline}
          </h2>
          <p className="text-sm leading-relaxed text-white/80">{copy.subline}</p>
        </div>
      </aside>

      {/* Animated Form Panel: glides to the opposite side whenever Showcase swaps */}
      <main
        className={cn(
          'relative lg:absolute inset-y-0 right-0 z-10 flex h-full w-full lg:w-1/2 flex-col items-center justify-center overflow-hidden px-6 py-4 sm:px-10 transition-all duration-700 ease-[cubic-bezier(0.22,1,0.36,1)]',
          isSeller ? 'bg-[#EEF6F2] dark:bg-[#0c1411]' : 'bg-[#FBF8F3] dark:bg-[#0f1013]',
          isImageRight ? 'lg:-translate-x-full' : 'lg:translate-x-0',
        )}
      >
        <div className="absolute left-5 top-5 lg:hidden">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-foreground hover:opacity-80 transition-opacity"
          >
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary text-primary-foreground">
              <ShoppingBag className="h-4 w-4" />
            </span>
            <span className="text-base font-semibold tracking-tight">Mercado</span>
          </Link>
        </div>

        <div className="absolute right-5 top-5">
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={() => setMode(isDark ? 'light' : 'dark')}
            aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            className="h-9 w-9 rounded-full"
          >
            {isDark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>

        <div
          key={`card-${pathname}`}
          className={cn(
            'w-full max-w-[420px]',
            isImageRight ? 'auth-panel-enter-left' : 'auth-panel-enter-right',
          )}
        >
          {children}
        </div>
      </main>
    </div>
  )
}
