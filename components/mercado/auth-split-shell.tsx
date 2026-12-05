'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { Moon, ShoppingBag, Sun } from 'lucide-react'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { useThemeSettings } from '@/components/app-providers'
import { Button } from '@/components/ui/button'

interface AuthSplitShellProps {
  children: ReactNode
  badge?: string
  headline?: string
  subline?: string
  imageSrc?: string
}

export function AuthSplitShell({
  children,
  badge = 'Multi-Seller Marketplace',
  headline = 'Curated goods from independent stores, delivered cleanly.',
  subline = 'Shop verified storefronts, track every order, or launch your own seller catalog on Mercado.',
  imageSrc = '/images/auth-showcase.jpg',
}: AuthSplitShellProps) {
  const { mode, setMode } = useThemeSettings()
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const isDark = mode === 'dark' || (mode === 'system' && Boolean(prefersDark))

  return (
    <div className="grid h-dvh w-full overflow-hidden lg:grid-cols-2">
      {/* Left showcase visual panel */}
      <aside className="relative hidden lg:flex h-full w-full flex-col justify-between overflow-hidden bg-stone-950 p-8 text-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={imageSrc}
          alt="Mercado curated marketplace showcase"
          className="absolute inset-0 h-full w-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-black/50" />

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

        <div className="relative z-10 max-w-md space-y-3">
          <span className="inline-flex items-center rounded-full border border-white/25 bg-white/10 px-3 py-1 text-xs font-medium backdrop-blur-sm">
            {badge}
          </span>
          <h2 className="text-2xl font-semibold leading-snug tracking-tight text-white">
            {headline}
          </h2>
          <p className="text-sm leading-relaxed text-white/80">{subline}</p>
        </div>
      </aside>

      {/* Right form panel */}
      <main className="relative flex h-full w-full flex-col items-center justify-center overflow-hidden bg-[#FBF8F3] px-4 py-4 sm:px-8 dark:bg-muted/20">
        <div className="absolute left-4 top-4 lg:hidden">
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

        <div className="absolute right-4 top-4">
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

        <div className="w-full max-w-md">{children}</div>
      </main>
    </div>
  )
}
