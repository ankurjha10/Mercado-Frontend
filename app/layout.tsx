import type { Metadata, Viewport } from 'next'
import type { ReactNode } from 'react'
import { AppProviders } from '@/components/app-providers'
import { ToastRegion } from '@/components/mercado/toast-region'
import { SessionProvider } from '@/lib/session'
import './globals.css'

export const metadata: Metadata = {
  title: {
    default: 'Mercado | Multi-seller marketplace',
    template: '%s | Mercado',
  },
  description:
    'Shop products from verified sellers, manage your orders, and run your store or the marketplace from one place.',
  icons: { icon: '/icon.svg' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#F5F7FA' },
    { media: '(prefers-color-scheme: dark)', color: '#172033' },
  ],
}

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <AppProviders>
          <SessionProvider>{children}</SessionProvider>
          <ToastRegion />
        </AppProviders>
      </body>
    </html>
  )
}
