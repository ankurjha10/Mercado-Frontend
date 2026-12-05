'use client'

import { useState } from 'react'
import { MinusIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Link } from '@astryxdesign/core/Link'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Text } from '@astryxdesign/core/Text'
import { useCartActions } from '@/lib/cart-actions'
import { formatPrice } from '@/lib/format'
import type { CartItem } from '@/lib/types'
import { ProductImage } from './product-image'

export function CartLineItems({
  items,
  isCompact = false,
  onNavigate,
}: {
  items: CartItem[]
  isCompact?: boolean
  onNavigate?: () => void
}) {
  const { removeFromCart, updateCartQuantity } = useCartActions()
  const [busyItemId, setBusyItemId] = useState<string | null>(null)

  async function handleQuantityChange(item: CartItem, nextQuantity: number) {
    setBusyItemId(item.cartItemId)
    try {
      await updateCartQuantity(
        item.cartItemId,
        item.product.productId,
        item.product.productName,
        item.quantity,
        nextQuantity,
      )
    } finally {
      setBusyItemId(null)
    }
  }

  return (
    <VStack gap={3}>
      {items.map((item) => {
        const lineTotal = item.product.productPrice * item.quantity
        const productHref = `/products/${encodeURIComponent(item.product.productId)}`
        const isBusy = busyItemId === item.cartItemId

        return (
          <HStack key={item.cartItemId} gap={3} vAlign="center">
            <Link href={productHref} onClick={onNavigate} tabIndex={-1} aria-hidden="true">
              <ProductImage
                src={item.product.productImage}
                alt={item.product.productName}
                size={isCompact ? 64 : 88}
              />
            </Link>
            <VStack gap={1} width="fill">
              <Link href={productHref} onClick={onNavigate}>
                <Text weight="semibold" maxLines={2}>
                  {item.product.productName}
                </Text>
              </Link>
              <Text type="supporting" color="secondary">
                {`${formatPrice(item.product.productPrice)} each`}
              </Text>
              <HStack gap={2} vAlign="center" justify="between" wrap="wrap">
                <HStack gap={1} vAlign="center">
                  <IconButton
                    label={`Decrease quantity for ${item.product.productName}`}
                    variant="secondary"
                    size="sm"
                    icon={<Icon icon={MinusIcon} />}
                    isDisabled={isBusy}
                    onClick={() => void handleQuantityChange(item, item.quantity - 1)}
                  />
                  <Text type="supporting" weight="semibold" aria-live="polite">
                    {item.quantity}
                  </Text>
                  <IconButton
                    label={`Increase quantity for ${item.product.productName}`}
                    variant="secondary"
                    size="sm"
                    icon={<Icon icon={PlusIcon} />}
                    isDisabled={isBusy}
                    onClick={() => void handleQuantityChange(item, item.quantity + 1)}
                  />
                </HStack>
                <Text type="supporting" weight="semibold">
                  {formatPrice(lineTotal)}
                </Text>
              </HStack>
            </VStack>
            <Button
              label={`Remove ${item.product.productName}`}
              variant="ghost"
              size="sm"
              icon={<Icon icon={TrashIcon} />}
              isIconOnly
              isDisabled={isBusy}
              clickAction={() => removeFromCart(item.cartItemId, item.product.productName)}
            />
          </HStack>
        )
      })}
    </VStack>
  )
}

export function CartSummaryCard({ subtotal, itemCount }: { subtotal: number; itemCount: number }) {
  return (
    <Card padding={5}>
      <VStack gap={3}>
        <Text weight="semibold">Order summary</Text>
        <HStack justify="between" vAlign="center">
          <Text color="secondary">{`Items (${itemCount})`}</Text>
          <Text>{formatPrice(subtotal)}</Text>
        </HStack>
        <HStack justify="between" vAlign="center">
          <Text color="secondary">Shipping</Text>
          <Text>Calculated at confirmation</Text>
        </HStack>
        <HStack justify="between" vAlign="center">
          <Text weight="semibold">Estimated total</Text>
          <Text weight="semibold">{formatPrice(subtotal)}</Text>
        </HStack>
      </VStack>
    </Card>
  )
}
