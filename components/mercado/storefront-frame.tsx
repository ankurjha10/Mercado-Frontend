'use client'

import type { ReactNode } from 'react'
import { Link } from '@astryxdesign/core/Link'
import { VStack } from '@astryxdesign/core/Layout'
import { Text } from '@astryxdesign/core/Text'
import { useSession } from '@/lib/session'
import { MercadoBrandMark, StorefrontHeader } from './storefront-header'

export function StorefrontFrame({ children }: { children: ReactNode }) {
  const { session } = useSession()

  return (
    <div className="mercado-page-shell">
      <StorefrontHeader />
      <main className="mercado-main">{children}</main>
      <footer className="mercado-footer" role="contentinfo" aria-label="Site footer">
        <div className="mercado-footer-inner">
          <div className="mercado-footer-grid">
            <VStack gap={2}>
              <MercadoBrandMark />
              <Text type="supporting" color="secondary">
                Shop curated products from verified sellers across India, manage orders easily, and
                sell your own catalog from one place.
              </Text>
            </VStack>

            <VStack gap={2}>
              <Text weight="semibold">Shop</Text>
              <Link href="/">
                <Text type="supporting" color="secondary">
                  All products
                </Text>
              </Link>
              <Link href="/cart">
                <Text type="supporting" color="secondary">
                  Shopping cart
                </Text>
              </Link>
              <Link href="/wishlist">
                <Text type="supporting" color="secondary">
                  Wishlist
                </Text>
              </Link>
              <Link href="/orders">
                <Text type="supporting" color="secondary">
                  Track orders
                </Text>
              </Link>
            </VStack>

            <VStack gap={2}>
              <Text weight="semibold">Account</Text>
              {session ? (
                <>
                  <Link href="/account">
                    <Text type="supporting" color="secondary">
                      My profile
                    </Text>
                  </Link>
                  <Link href="/checkout">
                    <Text type="supporting" color="secondary">
                      Checkout
                    </Text>
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/sign-in">
                    <Text type="supporting" color="secondary">
                      Sign in
                    </Text>
                  </Link>
                  <Link href="/create-account">
                    <Text type="supporting" color="secondary">
                      Create account
                    </Text>
                  </Link>
                </>
              )}
            </VStack>

            <VStack gap={2}>
              <Text weight="semibold">Sell on Mercado</Text>
              {session?.role === 'SELLER' ? (
                <>
                  <Link href="/seller">
                    <Text type="supporting" color="secondary">
                      Seller dashboard
                    </Text>
                  </Link>
                  <Link href="/seller/products">
                    <Text type="supporting" color="secondary">
                      Manage products
                    </Text>
                  </Link>
                </>
              ) : (
                <>
                  <Link href="/create-account">
                    <Text type="supporting" color="secondary">
                      Become a seller
                    </Text>
                  </Link>
                  <Link href="/sign-in">
                    <Text type="supporting" color="secondary">
                      Seller sign in
                    </Text>
                  </Link>
                </>
              )}
            </VStack>
          </div>

          <div className="mercado-footer-bottom">
            <Text type="supporting" color="secondary">
              © 2026 Mercado · Multi-vendor marketplace
            </Text>
            <Text type="supporting" color="secondary">
              Verified stores · Secure checkout · Order tracking
            </Text>
          </div>
        </div>
      </footer>
    </div>
  )
}
