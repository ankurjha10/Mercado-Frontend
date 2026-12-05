'use client'

import { HeartIcon as HeartOutlineIcon, ShoppingBagIcon } from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon, StarIcon } from '@heroicons/react/24/solid'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { Icon } from '@astryxdesign/core/Icon'
import { HStack, StackItem, VStack } from '@astryxdesign/core/Layout'
import { Text } from '@astryxdesign/core/Text'
import { useCartActions } from '@/lib/cart-actions'
import { formatPrice, getStockStatus } from '@/lib/format'
import type { ProductSummary } from '@/lib/types'
import { useWishlistActions } from '@/lib/wishlist-actions'
import { ProductImage } from './product-image'

export function ProductCard({ product }: { product: ProductSummary }) {
  const { addToCart } = useCartActions()
  const { wishlistedIds, toggleWishlist } = useWishlistActions()
  const detailHref = `/products/${encodeURIComponent(product.productId)}`
  const isSaved = wishlistedIds.has(product.productId)
  const stockStatus =
    product.productStock !== undefined ? getStockStatus(product.productStock) : null
  const isOutOfStock = stockStatus === 'Out of Stock'
  const hasReviews = (product.reviewCount ?? 0) > 0 && (product.averageRating ?? 0) > 0

  return (
    <ClickableCard label={product.productName} href={detailHref} padding={3} height="100%">
      <VStack gap={3} height="100%" justify="between">
        <VStack gap={3}>
          <ProductImage src={product.productImage} alt={product.productName} />
          <VStack gap={1}>
            <HStack justify="between" vAlign="center" gap={2}>
              <Text type="supporting" color="secondary" maxLines={1}>
                {product.productCategory}
              </Text>
              {stockStatus === 'Out of Stock' ? (
                <Badge label="Out of stock" variant="error" />
              ) : stockStatus === 'Low Stock' ? (
                <Badge label={`Only ${product.productStock} left`} variant="warning" />
              ) : null}
            </HStack>
            <Text weight="semibold" maxLines={2}>
              {product.productName}
            </Text>
            {product.storeName ? (
              <Text type="supporting" color="secondary" maxLines={1}>
                {`Sold by ${product.storeName}`}
              </Text>
            ) : null}
            {hasReviews ? (
              <HStack gap={1} vAlign="center">
                <Icon icon={StarIcon} size="sm" />
                <Text type="supporting" weight="semibold">
                  {product.averageRating!.toFixed(1)}
                </Text>
                <Text type="supporting" color="secondary">
                  {`(${product.reviewCount})`}
                </Text>
              </HStack>
            ) : null}
          </VStack>
        </VStack>
        <VStack gap={2}>
          <Text size="lg" weight="semibold">
            {formatPrice(product.productPrice)}
          </Text>
          <HStack gap={2} vAlign="center">
            <StackItem size="fill">
              <Button
                label={isOutOfStock ? 'Out of stock' : 'Add to cart'}
                variant="secondary"
                width="fill"
                isDisabled={isOutOfStock}
                icon={<Icon icon={ShoppingBagIcon} />}
                clickAction={() => addToCart(product.productId, product.productName)}
              />
            </StackItem>
            <Button
              label={isSaved ? 'Remove from wishlist' : 'Save to wishlist'}
              variant={isSaved ? 'secondary' : 'ghost'}
              isIconOnly
              icon={<Icon icon={isSaved ? HeartSolidIcon : HeartOutlineIcon} />}
              clickAction={() => toggleWishlist(product.productId, product.productName)}
            />
          </HStack>
        </VStack>
      </VStack>
    </ClickableCard>
  )
}
