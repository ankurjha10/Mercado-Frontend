'use client'

import type { ReactNode } from 'react'
import { Text } from '@astryxdesign/core/Text'
import { StorefrontHeader } from './storefront-header'

export function StorefrontFrame({ children }: { children: ReactNode }) {
  return (
    <div className="mercado-page-shell">
      <StorefrontHeader />
      <main className="mercado-main">{children}</main>
      <footer className="mercado-footer" role="contentinfo" aria-label="Site footer">
        <div className="mercado-footer-inner">
          <Text type="supporting" color="secondary">
            Mercado
          </Text>
          <Text type="supporting" color="secondary">
            Multi-seller marketplace
          </Text>
        </div>
      </footer>
    </div>
  )
}
