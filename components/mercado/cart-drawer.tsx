'use client'

import { Button } from '@astryxdesign/core/Button'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Divider } from '@astryxdesign/core/Divider'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Text } from '@astryxdesign/core/Text'
import { ApiErrorBanner } from './api-error-banner'
import { CartLineItems } from './cart-line-items'
import { useCart } from '@/lib/queries'
import { formatPrice } from '@/lib/format'
import { useCartActions } from '@/lib/cart-actions'
import type { CartItem } from '@/lib/types'

export function getCartTotal(items: CartItem[]) {
  return items.reduce((sum, item) => sum + item.product.productPrice * item.quantity, 0)
}

export function CartDrawer({
  isOpen,
  onOpenChange,
}: {
  isOpen: boolean
  onOpenChange: (isOpen: boolean) => void
}) {
  const { data: cart, error, isLoading } = useCart()
  const { clearCart } = useCartActions()
  const items = cart?.cartItems ?? []
  const subtotal = getCartTotal(items)

  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      width={420}
      maxHeight="100%"
      position={{ top: 0, bottom: 0, end: 0 }}
    >
      <VStack gap={4} padding={5}>
        <DialogHeader title="Your cart" onOpenChange={onOpenChange} />
        <ApiErrorBanner error={error} />
        {isLoading ? (
          <Text type="supporting" color="secondary">
            Loading your cart…
          </Text>
        ) : items.length === 0 ? (
          <EmptyState
            title="Your cart is empty"
            description="Add something you love and it will show up here."
            actions={<Button label="Browse products" variant="secondary" onClick={() => onOpenChange(false)} href="/" />}
          />
        ) : (
          <>
            <CartLineItems items={items} isCompact onNavigate={() => onOpenChange(false)} />
            <Divider />
            <HStack justify="between" vAlign="center">
              <Text weight="semibold">Subtotal</Text>
              <Text weight="semibold">{formatPrice(subtotal)}</Text>
            </HStack>
            <VStack gap={2}>
              <HStack gap={2} justify="between">
                <Button label="Clear cart" variant="ghost" clickAction={clearCart} />
                <Button
                  label="View full cart"
                  variant="secondary"
                  href="/cart"
                  onClick={() => onOpenChange(false)}
                />
              </HStack>
              <Button
                label="Proceed to checkout"
                variant="primary"
                width="fill"
                href="/checkout"
                onClick={() => onOpenChange(false)}
              />
            </VStack>
          </>
        )}
      </VStack>
    </Dialog>
  )
}
