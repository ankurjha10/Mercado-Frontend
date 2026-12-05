'use client'

import { ShoppingBagIcon } from '@heroicons/react/24/outline'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Icon } from '@astryxdesign/core/Icon'
import { Link } from '@astryxdesign/core/Link'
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
    <Card padding={3}>
      <VStack gap={3}>
        <Link href={detailHref} tabIndex={-1} aria-hidden="true">
          <ProductImage src={product.productImage} alt="" />
        </Link>
        <VStack gap={1}>
          <Badge label={product.productCategory} variant="neutral" />
          <Link href={detailHref}>
            <Text weight="semibold" maxLines={2}>
              {product.productName}
            </Text>
          </Link>
          <Text weight="semibold">{formatPrice(product.productPrice)}</Text>
        </VStack>
        <Button
          label="Add to cart"
          variant="secondary"
          icon={<Icon icon={ShoppingBagIcon} />}
          clickAction={() => addToCart(product.productId, product.productName)}
        />
      </VStack>
    </Card>
  )
}
