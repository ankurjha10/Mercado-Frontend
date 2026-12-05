'use client'

import { useState } from 'react'
import { MinusIcon, PlusIcon, ShoppingBagIcon } from '@heroicons/react/24/outline'
import { Badge, type BadgeVariant } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Link } from '@astryxdesign/core/Link'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Heading, Text } from '@astryxdesign/core/Text'
import { useCartActions } from '@/lib/cart-actions'
import { formatPrice, getStockStatus, type StockStatus } from '@/lib/format'
import { useProduct } from '@/lib/queries'
import { ApiErrorBanner } from './api-error-banner'
import { ProductImage } from './product-image'

const STOCK_BADGE_VARIANT: Record<StockStatus, BadgeVariant> = {
  'In Stock': 'success',
  'Low Stock': 'warning',
  'Out of Stock': 'error',
}

export function ProductDetail({ productId }: { productId: string }) {
  const { data: product, error, isLoading } = useProduct(productId)
  const { addToCart } = useCartActions()
  const [quantity, setQuantity] = useState(1)

  if (isLoading) {
    return (
      <Grid columns={{ minWidth: 360 }} gap={8}>
        <Skeleton height={480} />
        <VStack gap={4}>
          <Skeleton height={32} />
          <Skeleton height={20} />
          <Skeleton height={120} />
        </VStack>
      </Grid>
    )
  }

  if (error || !product) {
    const isNotFound = error?.isNotFound || !error
    return (
      <VStack gap={4}>
        <ApiErrorBanner error={error} />
        {isNotFound ? (
          <EmptyState
            title="Product not found"
            description="This product may have been removed or the link may be incorrect."
            actions={<Button label="Back to catalog" variant="primary" href="/" />}
          />
        ) : (
          <HStack>
            <Button label="Back to catalog" variant="secondary" href="/" />
          </HStack>
        )}
      </VStack>
    )
  }

  const stockStatus = getStockStatus(product.productStock)
  const isOutOfStock = stockStatus === 'Out of Stock'
  const maxQuantity = Math.max(1, product.productStock)
  const selectedQuantity = Math.min(quantity, maxQuantity)

  return (
    <VStack gap={6}>
      <HStack gap={2} vAlign="center">
        <Link href="/">
          <Text type="supporting" color="secondary">
            Shop
          </Text>
        </Link>
        <Text type="supporting" color="secondary">
          /
        </Text>
        <Link href={`/?category=${encodeURIComponent(product.categoryName)}`}>
          <Text type="supporting" color="secondary">
            {product.categoryName}
          </Text>
        </Link>
      </HStack>

      <Grid columns={{ minWidth: 360 }} gap={8}>
        <ProductImage src={product.productImage} alt={product.productName} />

        <VStack gap={4}>
          <Badge label={product.categoryName} variant="neutral" />
          <Heading level={1}>{product.productName}</Heading>
          <HStack gap={3} vAlign="center">
            <Text size="lg" weight="semibold">
              {formatPrice(product.productPrice)}
            </Text>
            <Badge
              label={
                stockStatus === 'Low Stock'
                  ? `Only ${product.productStock} left`
                  : stockStatus
              }
              variant={STOCK_BADGE_VARIANT[stockStatus]}
            />
          </HStack>
          <Text color="secondary">{product.productDescription}</Text>

          <Card padding={5}>
            <VStack gap={4}>
              <HStack justify="between" vAlign="center">
                <Text weight="semibold">Quantity</Text>
                <HStack gap={2} vAlign="center">
                  <IconButton
                    label="Decrease quantity"
                    variant="secondary"
                    icon={<Icon icon={MinusIcon} />}
                    isDisabled={isOutOfStock || selectedQuantity <= 1}
                    onClick={() => setQuantity(Math.max(1, selectedQuantity - 1))}
                  />
                  <Text weight="semibold" aria-live="polite">
                    {isOutOfStock ? 0 : selectedQuantity}
                  </Text>
                  <IconButton
                    label="Increase quantity"
                    variant="secondary"
                    icon={<Icon icon={PlusIcon} />}
                    isDisabled={isOutOfStock || selectedQuantity >= maxQuantity}
                    onClick={() => setQuantity(Math.min(maxQuantity, selectedQuantity + 1))}
                  />
                </HStack>
              </HStack>
              <Button
                label={isOutOfStock ? 'Out of stock' : 'Add to cart'}
                variant="primary"
                icon={<Icon icon={ShoppingBagIcon} />}
                isDisabled={isOutOfStock}
                clickAction={() =>
                  addToCart(product.productId, product.productName, selectedQuantity)
                }
              />
            </VStack>
          </Card>
        </VStack>
      </Grid>
    </VStack>
  )
}
