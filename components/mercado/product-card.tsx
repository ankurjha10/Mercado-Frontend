'use client'

import { ShoppingBagIcon } from '@heroicons/react/24/outline'
import { Button } from '@astryxdesign/core/Button'
import { ClickableCard } from '@astryxdesign/core/ClickableCard'
import { Icon } from '@astryxdesign/core/Icon'
import { VStack } from '@astryxdesign/core/Layout'
import { Text } from '@astryxdesign/core/Text'
import { useCartActions } from '@/lib/cart-actions'
import { formatPrice } from '@/lib/format'
import type { ProductSummary } from '@/lib/types'
import { ProductImage } from './product-image'

export function ProductCard({ product }: { product: ProductSummary }) {
  const { addToCart } = useCartActions()
  const detailHref = `/products/${encodeURIComponent(product.productId)}`

  return (
    <ClickableCard label={product.productName} href={detailHref} padding={3} height="100%">
      <VStack gap={3} height="100%" justify="between">
        <VStack gap={3}>
          <ProductImage src={product.productImage} alt={product.productName} />
          <VStack gap={1}>
            <Text type="supporting" color="secondary" maxLines={1}>
              {product.productCategory}
            </Text>
            <Text weight="semibold" maxLines={2}>
              {product.productName}
            </Text>
          </VStack>
        </VStack>
        <VStack gap={2}>
          <Text size="lg" weight="semibold">
            {formatPrice(product.productPrice)}
          </Text>
          <Button
            label="Add to cart"
            variant="secondary"
            width="fill"
            icon={<Icon icon={ShoppingBagIcon} />}
            clickAction={() => addToCart(product.productId, product.productName)}
          />
        </VStack>
      </VStack>
    </ClickableCard>
  )
}
