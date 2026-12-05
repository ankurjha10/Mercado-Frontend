'use client'

import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { useCart } from '@/lib/queries'
import { useCartActions } from '@/lib/cart-actions'
import { ApiErrorBanner } from './api-error-banner'
import { getCartTotal } from './cart-drawer'
import { CartLineItems, CartSummaryCard } from './cart-line-items'
import { PageHeading } from './page-heading'

export function CartPage() {
  const { data: cart, error, isLoading } = useCart()
  const { clearCart } = useCartActions()
  const items = cart?.cartItems ?? []
  const subtotal = getCartTotal(items)
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)

  return (
    <VStack gap={6}>
      <PageHeading
        title="Your cart"
        description={isLoading ? undefined : `${itemCount} ${itemCount === 1 ? 'item' : 'items'} ready for checkout`}
        actions={
          items.length > 0 ? (
            <Button label="Clear cart" variant="ghost" clickAction={clearCart} />
          ) : undefined
        }
      />

      <ApiErrorBanner error={error} />

      {isLoading ? (
        <Grid columns={{ minWidth: 320 }} gap={6}>
          <Skeleton height={320} />
          <Skeleton height={200} />
        </Grid>
      ) : items.length === 0 ? (
        <EmptyState
          title="Your cart is empty"
          description="Find something you like in the catalog and add it here."
          actions={<Button label="Browse products" variant="primary" href="/" />}
        />
      ) : (
        <Grid columns={{ minWidth: 320 }} gap={6}>
          <Card padding={5}>
            <CartLineItems items={items} />
          </Card>
          <VStack gap={4}>
            <CartSummaryCard subtotal={subtotal} itemCount={itemCount} />
            <HStack>
              <Button label="Proceed to checkout" variant="primary" href="/checkout" />
            </HStack>
          </VStack>
        </Grid>
      )}
    </VStack>
  )
}
