'use client'

import { HeartIcon, ShoppingBagIcon, TrashIcon } from '@heroicons/react/24/outline'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { Icon } from '@astryxdesign/core/Icon'
import { Link } from '@astryxdesign/core/Link'
import { HStack, StackItem, VStack } from '@astryxdesign/core/Layout'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { formatPrice } from '@/lib/format'
import { useWishlist } from '@/lib/queries'
import { useWishlistActions } from '@/lib/wishlist-actions'
import { ApiErrorBanner } from './api-error-banner'
import { PageHeading } from './page-heading'
import { ProductImage } from './product-image'

export function WishlistPage() {
  const { data: items, error, isLoading } = useWishlist()
  const { toggleWishlist, moveToCart, clearWishlist } = useWishlistActions()
  const list = items ?? []

  return (
    <VStack gap={6}>
      <PageHeading
        title="Wishlist"
        description={
          isLoading
            ? undefined
            : `${list.length} ${list.length === 1 ? 'saved item' : 'saved items'}`
        }
        actions={
          list.length > 0 ? (
            <Button label="Clear wishlist" variant="ghost" clickAction={clearWishlist} />
          ) : undefined
        }
      />

      <ApiErrorBanner error={error} />

      {isLoading ? (
        <Grid columns={{ minWidth: 230 }} gap={5}>
          {Array.from({ length: 4 }, (_, index) => (
            <Skeleton key={index} height={300} />
          ))}
        </Grid>
      ) : list.length === 0 ? (
        <Card padding={8}>
          <EmptyState
            icon={<Icon icon={HeartIcon} size="lg" />}
            title="Your wishlist is empty"
            description="Save products you want to compare or buy later."
            actions={<Button label="Browse catalog" variant="primary" href="/" />}
          />
        </Card>
      ) : (
        <Grid columns={{ minWidth: 240 }} gap={5}>
          {list.map((entry) => {
            const product = entry.product
            const detailHref = `/products/${encodeURIComponent(product.productId)}`
            const isOutOfStock = product.productStock !== undefined && product.productStock <= 0

            return (
              <Card key={entry.wishlistItemId} padding={3} height="100%">
                <VStack gap={3} height="100%" justify="between">
                  <VStack gap={3}>
                    <Link href={detailHref} tabIndex={-1} aria-hidden="true">
                      <ProductImage src={product.productImage} alt={product.productName} />
                    </Link>
                    <VStack gap={1}>
                      <Text type="supporting" color="secondary" maxLines={1}>
                        {product.productCategory}
                      </Text>
                      <Link href={detailHref}>
                        <Text weight="semibold" maxLines={2}>
                          {product.productName}
                        </Text>
                      </Link>
                      {product.storeName ? (
                        <Text type="supporting" color="secondary" maxLines={1}>
                          {`by ${product.storeName}`}
                        </Text>
                      ) : null}
                      {isOutOfStock ? <Badge label="Out of Stock" variant="error" /> : null}
                    </VStack>
                  </VStack>

                  <VStack gap={2}>
                    <Text size="lg" weight="semibold">
                      {formatPrice(product.productPrice)}
                    </Text>
                    <HStack gap={2} vAlign="center">
                      <StackItem size="fill">
                        <Button
                          label={isOutOfStock ? 'Out of stock' : 'Move to cart'}
                          variant="primary"
                          width="fill"
                          icon={<Icon icon={ShoppingBagIcon} />}
                          isDisabled={isOutOfStock}
                          clickAction={() => moveToCart(product.productId, product.productName)}
                        />
                      </StackItem>
                      <Button
                        label={`Remove ${product.productName} from wishlist`}
                        variant="ghost"
                        isIconOnly
                        icon={<Icon icon={TrashIcon} />}
                        clickAction={() => toggleWishlist(product.productId, product.productName)}
                      />
                    </HStack>
                  </VStack>
                </VStack>
              </Card>
            )
          })}
        </Grid>
      )}
    </VStack>
  )
}
