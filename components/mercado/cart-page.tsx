'use client'

import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { useCart } from '@/lib/queries'
import { useCartActions } from '@/lib/cart-actions'
import { ApiErrorBanner } from './api-error-banner'
import { getCartTotal } from './cart-drawer'
import { CartLineItems, CartSummaryCard } from './cart-line-items'
import { PageHeading } from './page-heading'

export function CartPage() {
  const { data: cart, error, isLoading } = useCart()
  const { clearCart } = useCartActions()
  const isCompact = useMediaQuery('(max-width: 820px)')
  const items = cart?.cartItems ?? []
  const subtotal = getCartTotal(items)
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <VStack gap={6}>
      <PageHeading
        title="Your cart"
        description={isLoading ? undefined : `${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
        actions={
          items.length > 0 ? (
            <Button label="Clear cart" variant="ghost" clickAction={clearCart} />
          ) : undefined
        }
      />

      <ApiErrorBanner error={error} />

      {isLoading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isCompact ? '1fr' : 'minmax(0, 1.7fr) minmax(280px, 1fr)',
            gap: 'var(--spacing-6)',
            alignItems: 'start',
          }}
        >
          <Skeleton height={320} />
          <Skeleton height={180} />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          description="Find something you like in the catalog and add it here."
          actions={<Button label="Browse products" variant="primary" href="/" />}
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isCompact ? '1fr' : 'minmax(0, 1.7fr) minmax(280px, 1fr)',
            gap: 'var(--spacing-6)',
            alignItems: 'start',
          }}
        >
          <Card padding={5}>
            <CartLineItems items={items} />
          </Card>
          <VStack gap={3}>
            <CartSummaryCard subtotal={subtotal} itemCount={itemCount} />
            <HStack>
              <Button label="Proceed to checkout" variant="primary" width="fill" href="/checkout" />
            </HStack>
          </VStack>
        </div>
      )}
    </VStack>
  )
}
