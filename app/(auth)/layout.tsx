'use client'

import type { ReactNode } from 'react'
import { MoonIcon, SunIcon } from '@heroicons/react/24/outline'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Link } from '@astryxdesign/core/Link'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { useThemeSettings } from '@/components/app-providers'
import { MercadoBrandMark } from '@/components/mercado/storefront-header'

export default function AuthLayout({ children }: { children: ReactNode }) {
  const { mode, setMode } = useThemeSettings()
  const prefersDark = useMediaQuery('(prefers-color-scheme: dark)')
  const isDark = mode === 'dark' || (mode === 'system' && Boolean(prefersDark))

  return (
    <div
      style={{
        minHeight: '100dvh',
        display: 'flex',
        flexDirection: 'column',
        background:
          'radial-gradient(circle at 50% 0%, var(--color-accent-muted), transparent 55%), var(--color-background-body)',
      }}
    >
      <header
        style={{
          width: '100%',
          maxWidth: 1200,
          marginInline: 'auto',
          padding: 'var(--spacing-5) var(--spacing-6)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          boxSizing: 'border-box',
        }}
      >
        <Link href="/" style={{ textDecoration: 'none' }}>
          <MercadoBrandMark />
        </Link>
        <IconButton
          label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          variant="ghost"
          icon={<Icon icon={isDark ? SunIcon : MoonIcon} />}
          onClick={() => setMode(isDark ? 'light' : 'dark')}
        />
      </header>
      <main
        style={{
          flex: 1,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 'var(--spacing-4) var(--spacing-6) var(--spacing-10)',
          boxSizing: 'border-box',
        }}
      >
        {children}
      </main>
    </div>
  )
}
