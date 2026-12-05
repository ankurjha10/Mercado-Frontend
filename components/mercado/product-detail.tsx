'use client'

import { useState, type FormEvent } from 'react'
import {
  HeartIcon as HeartOutlineIcon,
  MinusIcon,
  PencilSquareIcon,
  PlusIcon,
  ShoppingBagIcon,
  TrashIcon,
} from '@heroicons/react/24/outline'
import { HeartIcon as HeartSolidIcon, StarIcon } from '@heroicons/react/24/solid'
import { Badge, type BadgeVariant } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { BreadcrumbItem, Breadcrumbs } from '@astryxdesign/core/Breadcrumbs'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Divider } from '@astryxdesign/core/Divider'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { Link } from '@astryxdesign/core/Link'
import { HStack, StackItem, VStack } from '@astryxdesign/core/Layout'
import { Selector } from '@astryxdesign/core/Selector'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Heading, Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from '@/lib/api'
import { useCartActions } from '@/lib/cart-actions'
import { formatDate, formatPrice, getStockStatus, type StockStatus } from '@/lib/format'
import { useProduct, useProductReviews } from '@/lib/queries'
import { isRichHtml, sanitizeRichHtml } from '@/lib/rich-text'
import { useSession } from '@/lib/session'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { Review } from '@/lib/types'
import { useWishlistActions } from '@/lib/wishlist-actions'
import { ApiErrorBanner } from './api-error-banner'
import { ProductImage } from './product-image'

const STOCK_BADGE_VARIANT: Record<StockStatus, BadgeVariant> = {
  'In Stock': 'success',
  'Low Stock': 'warning',
  'Out of Stock': 'error',
}

const RATING_OPTIONS = [
  { value: '5', label: '5 stars — Excellent' },
  { value: '4', label: '4 stars — Good' },
  { value: '3', label: '3 stars — Average' },
  { value: '2', label: '2 stars — Fair' },
  { value: '1', label: '1 star — Poor' },
]

export function ProductDetail({ productId }: { productId: string }) {
  const { data: product, error, isLoading } = useProduct(productId)
  const { addToCart } = useCartActions()
  const { wishlistedIds, toggleWishlist } = useWishlistActions()
  const [quantity, setQuantity] = useState(1)
  const [selectedImageUrl, setSelectedImageUrl] = useState<string | null>(null)

  if (isLoading) {
    return (
      <Grid columns={{ minWidth: 340 }} gap={8}>
        <Skeleton height={460} />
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

  const gallery = (product.images ?? [])
    .slice()
    .sort((a, b) => Number(b.isPrimary) - Number(a.isPrimary) || a.displayOrder - b.displayOrder)
    .map((img) => img.imageUrl)
  const allImages = Array.from(
    new Set([product.productImage, ...gallery].filter((url): url is string => Boolean(url))),
  )
  const activeImage =
    selectedImageUrl && allImages.includes(selectedImageUrl)
      ? selectedImageUrl
      : (allImages[0] ?? null)

  const stockStatus = getStockStatus(product.productStock)
  const isOutOfStock = stockStatus === 'Out of Stock'
  const maxQuantity = Math.max(1, product.productStock)
  const selectedQuantity = Math.min(quantity, maxQuantity)
  const isSaved = wishlistedIds.has(product.productId)
  const hasReviews = (product.reviewCount ?? 0) > 0 && (product.averageRating ?? 0) > 0

  return (
    <VStack gap={8}>
      <VStack gap={5}>
        <Breadcrumbs variant="supporting">
          <BreadcrumbItem href="/">Shop</BreadcrumbItem>
          <BreadcrumbItem href={`/?category=${encodeURIComponent(product.categoryName)}`}>
            {product.categoryName}
          </BreadcrumbItem>
          <BreadcrumbItem isCurrent>{product.productName}</BreadcrumbItem>
        </Breadcrumbs>

        <Grid columns={{ minWidth: 340 }} gap={8}>
          <VStack gap={3}>
            <ProductImage src={activeImage} alt={product.productName} />
            {allImages.length > 1 ? (
              <HStack gap={2} wrap="wrap">
                {allImages.map((url, index) => {
                  const isActive = url === activeImage
                  return (
                    <button
                      key={url}
                      type="button"
                      onClick={() => setSelectedImageUrl(url)}
                      aria-label={`View image ${index + 1}`}
                      style={{
                        padding: 2,
                        borderRadius: 'var(--radius-element)',
                        border: isActive
                          ? '2px solid var(--color-accent)'
                          : '1px solid var(--color-border)',
                        background: 'transparent',
                        cursor: 'pointer',
                      }}
                    >
                      <ProductImage src={url} alt={`${product.productName} thumbnail ${index + 1}`} size={56} />
                    </button>
                  )
                })}
              </HStack>
            ) : null}
          </VStack>

          <VStack gap={4}>
            <VStack gap={2}>
              <Heading level={1}>{product.productName}</Heading>
              <HStack gap={3} vAlign="center" wrap="wrap">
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
                {hasReviews ? (
                  <HStack gap={1} vAlign="center">
                    <Icon icon={StarIcon} size="sm" />
                    <Text type="supporting" weight="semibold">
                      {product.averageRating!.toFixed(1)}
                    </Text>
                    <Text type="supporting" color="secondary">
                      {`(${product.reviewCount} ${product.reviewCount === 1 ? 'review' : 'reviews'})`}
                    </Text>
                  </HStack>
                ) : null}
              </HStack>
              {product.storeName ? (
                <Text type="supporting" color="secondary">
                  Sold by{' '}
                  {product.sellerId ? (
                    <Link href={`/?sellerId=${encodeURIComponent(product.sellerId)}`}>
                      <Text type="supporting" weight="semibold">
                        {product.storeName}
                      </Text>
                    </Link>
                  ) : (
                    product.storeName
                  )}
                </Text>
              ) : null}
            </VStack>

            {isRichHtml(product.productDescription) ? (
              <div
                className="mercado-richtext text-muted-foreground"
                dangerouslySetInnerHTML={{
                  __html: sanitizeRichHtml(product.productDescription),
                }}
              />
            ) : (
              <Text color="secondary">{product.productDescription}</Text>
            )}

            <Divider />

            <HStack gap={3} vAlign="center" wrap="wrap">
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
              <StackItem size="fill">
                <Button
                  label={isOutOfStock ? 'Out of stock' : 'Add to cart'}
                  variant="primary"
                  width="fill"
                  icon={<Icon icon={ShoppingBagIcon} />}
                  isDisabled={isOutOfStock}
                  clickAction={() =>
                    addToCart(product.productId, product.productName, selectedQuantity)
                  }
                />
              </StackItem>
              <Button
                label={isSaved ? 'Saved' : 'Save'}
                variant={isSaved ? 'secondary' : 'ghost'}
                icon={<Icon icon={isSaved ? HeartSolidIcon : HeartOutlineIcon} />}
                clickAction={() => toggleWishlist(product.productId, product.productName)}
              />
            </HStack>
          </VStack>
        </Grid>
      </VStack>

      <Divider />

      <ProductReviewsSection productId={product.productId} />
    </VStack>
  )
}

function ProductReviewsSection({ productId }: { productId: string }) {
  const { session } = useSession()
  const { data: summary, error, isLoading } = useProductReviews(productId)
  const { request } = useApiClient()
  const showToast = useToast()

  const [editingReview, setEditingReview] = useState<Review | null>(null)
  const [showForm, setShowForm] = useState(false)

  const reviews = summary?.reviews?.content ?? []
  const myReview = session ? reviews.find((review) => review.userId === session.userId) : undefined

  async function deleteReview(reviewId: string) {
    try {
      await request(`/api/reviews/${encodeURIComponent(reviewId)}`, { method: 'DELETE' })
      await Promise.all([
        revalidateApi(`/api/reviews/product/${encodeURIComponent(productId)}`),
        revalidateApi(`/api/products/id/${encodeURIComponent(productId)}`),
      ])
      showToast({ body: 'Review deleted.' })
    } catch (deleteError) {
      showToast({ body: describeApiError(deleteError), type: 'error' })
    }
  }

  return (
    <VStack gap={5}>
      <HStack justify="between" vAlign="center" gap={3} wrap="wrap">
        <VStack gap={1}>
          <Heading level={2}>Customer reviews</Heading>
          {summary && summary.totalReviews > 0 ? (
            <HStack gap={2} vAlign="center">
              <Icon icon={StarIcon} size="sm" />
              <Text weight="semibold">{summary.averageRating.toFixed(1)}</Text>
              <Text type="supporting" color="secondary">
                {`based on ${summary.totalReviews} ${summary.totalReviews === 1 ? 'review' : 'reviews'}`}
              </Text>
            </HStack>
          ) : (
            <Text type="supporting" color="secondary">
              No reviews yet. Be the first to share feedback.
            </Text>
          )}
        </VStack>

        {session && !myReview && !showForm ? (
          <Button
            label="Write a review"
            variant="secondary"
            onClick={() => {
              setEditingReview(null)
              setShowForm(true)
            }}
          />
        ) : null}
      </HStack>

      <ApiErrorBanner error={error} />

      {showForm || editingReview ? (
        <ReviewForm
          productId={productId}
          review={editingReview}
          onClose={() => {
            setShowForm(false)
            setEditingReview(null)
          }}
        />
      ) : null}

      {isLoading ? (
        <Skeleton height={140} />
      ) : reviews.length === 0 ? null : (
        <VStack gap={3}>
          {reviews.map((review) => {
            const isOwn = session?.userId === review.userId
            return (
              <Card key={review.reviewId} padding={4}>
                <VStack gap={2}>
                  <HStack justify="between" vAlign="center" gap={3} wrap="wrap">
                    <HStack gap={2} vAlign="center">
                      <Badge label={`${review.rating} ★`} variant="info" />
                      {review.title ? <Text weight="semibold">{review.title}</Text> : null}
                    </HStack>
                    <HStack gap={1} vAlign="center">
                      <Text type="supporting" color="secondary">
                        {`${review.reviewerName || 'Customer'} · ${formatDate(review.createdAt)}`}
                      </Text>
                      {isOwn ? (
                        <>
                          <IconButton
                            label="Edit review"
                            variant="ghost"
                            size="sm"
                            icon={<Icon icon={PencilSquareIcon} />}
                            onClick={() => {
                              setEditingReview(review)
                              setShowForm(false)
                            }}
                          />
                          <IconButton
                            label="Delete review"
                            variant="ghost"
                            size="sm"
                            icon={<Icon icon={TrashIcon} />}
                            onClick={() => void deleteReview(review.reviewId)}
                          />
                        </>
                      ) : null}
                    </HStack>
                  </HStack>
                  <Text color="secondary">{review.comment}</Text>
                </VStack>
              </Card>
            )
          })}
        </VStack>
      )}
    </VStack>
  )
}

function ReviewForm({
  productId,
  review,
  onClose,
}: {
  productId: string
  review: Review | null
  onClose: () => void
}) {
  const { request } = useApiClient()
  const showToast = useToast()
  const [rating, setRating] = useState(String(review?.rating ?? 5))
  const [title, setTitle] = useState(review?.title ?? '')
  const [comment, setComment] = useState(review?.comment ?? '')
  const [hasAttempted, setHasAttempted] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const commentError =
    hasAttempted && comment.trim() === '' ? 'Share a few details about the product.' : undefined

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasAttempted(true)
    setSubmitError(null)
    if (comment.trim() === '') return

    setIsSaving(true)
    try {
      const body = {
        rating: Number.parseInt(rating, 10) || 5,
        title: title.trim(),
        comment: comment.trim(),
      }
      if (review) {
        await request(`/api/reviews/${encodeURIComponent(review.reviewId)}`, {
          method: 'PUT',
          body,
        })
      } else {
        await request(`/api/reviews/product/${encodeURIComponent(productId)}`, {
          method: 'POST',
          body,
        })
      }
      await Promise.all([
        revalidateApi(`/api/reviews/product/${encodeURIComponent(productId)}`),
        revalidateApi(`/api/products/id/${encodeURIComponent(productId)}`),
      ])
      showToast({ body: review ? 'Review updated.' : 'Review submitted.' })
      onClose()
    } catch (error) {
      setSubmitError(describeApiError(error))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card padding={5}>
      <form onSubmit={handleSubmit} noValidate>
        <VStack gap={4}>
          <Heading level={3}>{review ? 'Edit your review' : 'Write a review'}</Heading>
          {submitError ? (
            <Banner status="error" title="Could not save review" description={submitError} />
          ) : null}
          <Selector
            label="Rating"
            options={RATING_OPTIONS}
            value={rating}
            onChange={setRating}
            width={240}
          />
          <TextInput
            label="Headline"
            placeholder="Summarize your experience (optional)"
            value={title}
            onChange={setTitle}
            isOptional
            width="fill"
          />
          <TextArea
            label="Review"
            placeholder="What did you like or dislike?"
            value={comment}
            onChange={setComment}
            status={commentError ? { type: 'error', message: commentError } : undefined}
            rows={3}
            isRequired
          />
          <HStack justify="end" gap={2}>
            <Button label="Cancel" variant="ghost" onClick={onClose} />
            <Button
              type="submit"
              label={review ? 'Save review' : 'Submit review'}
              variant="primary"
              isLoading={isSaving}
            />
          </HStack>
        </VStack>
      </form>
    </Card>
  )
}
