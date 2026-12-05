'use client'

import { useState } from 'react'
import { TrashIcon } from '@heroicons/react/24/outline'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { SelectableCard } from '@astryxdesign/core/SelectableCard'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Heading, Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { useSavedAddresses } from '@/lib/addresses'
import { describeApiError } from '@/lib/api'
import { useCart } from '@/lib/queries'
import { formatAddress, formatDateTime, formatPrice, shortOrderId } from '@/lib/format'
import { revalidateApi, useApiClient } from '@/lib/swr'
import { isUuid } from '@/lib/validation'
import type { Order } from '@/lib/types'
import { ApiErrorBanner } from './api-error-banner'
import { getCartTotal } from './cart-drawer'
import { CartSummaryCard } from './cart-line-items'
import { OrderStatusBadge } from './order-status-badge'
import { PageHeading } from './page-heading'
import { ProductImage } from './product-image'

export function CheckoutPage() {
  const { data: cart, error: cartError, isLoading } = useCart()
  const { addresses, saveAddress, removeAddress } = useSavedAddresses()
  const isCompact = useMediaQuery('(max-width: 820px)')
  const [addressId, setAddressId] = useState('')
  const [addressLabel, setAddressLabel] = useState('')
  const [showCustomEntry, setShowCustomEntry] = useState(false)
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false)
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isPlacing, setIsPlacing] = useState(false)
  const { request } = useApiClient()
  const showToast = useToast()

  if (placedOrder) return <OrderConfirmation order={placedOrder} />

  const items = cart?.cartItems ?? []
  const subtotal = getCartTotal(items)
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const effectiveAddressId = addressId || addresses[0]?.addressId || ''
  const isCustomFormVisible = showCustomEntry || addresses.length === 0
  const addressError =
    hasAttemptedSubmit && !isUuid(effectiveAddressId)
      ? 'Enter a valid address ID (a UUID).'
      : undefined

  async function placeOrder() {
    setHasAttemptedSubmit(true)
    setSubmitError(null)
    if (!isUuid(effectiveAddressId) || items.length === 0) return

    setIsPlacing(true)
    try {
      const trimmedId = effectiveAddressId.trim()
      const order = await request<Order>('/api/orders/checkout', {
        method: 'POST',
        body: { addressId: trimmedId },
      })
      const existing = addresses.find((item) => item.addressId === trimmedId)
      saveAddress(trimmedId, addressLabel.trim() || existing?.label || 'Saved address')
      await Promise.all([revalidateApi('/api/cart'), revalidateApi('/api/orders')])
      setPlacedOrder(order)
      showToast({ body: `Order ${shortOrderId(order.orderId)} placed.` })
    } catch (error) {
      const message = describeApiError(error)
      setSubmitError(message)
      showToast({ body: message, type: 'error' })
    } finally {
      setIsPlacing(false)
    }
  }

  return (
    <VStack gap={6}>
      <PageHeading title="Checkout" description="Confirm your shipping destination and place your order." />

      <ApiErrorBanner error={cartError} />

      {isLoading ? (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isCompact ? '1fr' : 'minmax(0, 1.5fr) minmax(280px, 1fr)',
            gap: 'var(--spacing-6)',
            alignItems: 'start',
          }}
        >
          <Skeleton height={320} />
          <Skeleton height={240} />
        </div>
      ) : items.length === 0 ? (
        <EmptyState
          title="Nothing to check out"
          description="Your cart is empty. Add products before placing an order."
          actions={<Button label="Browse products" variant="primary" href="/" />}
        />
      ) : (
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: isCompact ? '1fr' : 'minmax(0, 1.5fr) minmax(280px, 1fr)',
            gap: 'var(--spacing-6)',
            alignItems: 'start',
          }}
        >
          <Card padding={5}>
            <VStack gap={4}>
              <HStack justify="between" vAlign="center" wrap="wrap" gap={2}>
                <Heading level={2}>Shipping address</Heading>
                {addresses.length > 0 ? (
                  <Button
                    label={showCustomEntry ? 'Hide address form' : 'Use another address ID'}
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      const next = !showCustomEntry
                      setShowCustomEntry(next)
                      if (next) {
                        setAddressId('')
                        setAddressLabel('')
                      }
                    }}
                  />
                ) : null}
              </HStack>

              {addresses.length > 0 ? (
                <VStack gap={2}>
                  {addresses.map((entry) => {
                    const isSelected = effectiveAddressId === entry.addressId
                    return (
                      <HStack key={entry.addressId} gap={2} vAlign="center">
                        <SelectableCard
                          label={entry.label}
                          isSelected={isSelected}
                          onChange={() => {
                            setAddressId(entry.addressId)
                            setAddressLabel(entry.label)
                            setShowCustomEntry(false)
                          }}
                          padding={3}
                          width="100%"
                        >
                          <VStack gap={0}>
                            <Text weight="semibold">{entry.label}</Text>
                            <Text type="supporting" color="secondary" maxLines={1}>
                              {entry.addressId}
                            </Text>
                          </VStack>
                        </SelectableCard>
                        <IconButton
                          label={`Remove saved address ${entry.label}`}
                          variant="ghost"
                          size="sm"
                          icon={<Icon icon={TrashIcon} />}
                          onClick={() => {
                            removeAddress(entry.addressId)
                            if (addressId === entry.addressId) {
                              setAddressId('')
                              setAddressLabel('')
                            }
                          }}
                        />
                      </HStack>
                    )
                  })}
                </VStack>
              ) : null}

              {isCustomFormVisible ? (
                <VStack gap={3}>
                  <TextInput
                    label="Address ID"
                    description="Enter the UUID of a saved shipping address belonging to your account."
                    value={addressId}
                    onChange={setAddressId}
                    status={addressError ? { type: 'error', message: addressError } : undefined}
                    placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                    isRequired
                    width="fill"
                  />
                  <TextInput
                    label="Nickname (optional)"
                    value={addressLabel}
                    onChange={setAddressLabel}
                    placeholder="Home or Office"
                    width="fill"
                  />
                </VStack>
              ) : null}

              {submitError ? (
                <Banner status="error" title="We could not place your order" description={submitError} />
              ) : null}

              <HStack justify="between" vAlign="center" gap={3} wrap="wrap">
                <Button label="Back to cart" variant="ghost" href="/cart" />
                <Button
                  label="Place order"
                  variant="primary"
                  isLoading={isPlacing}
                  clickAction={placeOrder}
                />
              </HStack>
            </VStack>
          </Card>

          <VStack gap={4}>
            <CartSummaryCard subtotal={subtotal} itemCount={itemCount} />
            <Card padding={5}>
              <VStack gap={3}>
                <Text weight="semibold">{`Items (${items.length})`}</Text>
                {items.map((item) => (
                  <HStack key={item.cartItemId} gap={3} vAlign="center">
                    <ProductImage src={item.product.productImage} alt={item.product.productName} size={48} />
                    <VStack gap={0} width="fill">
                      <Text weight="semibold" maxLines={1}>
                        {item.product.productName}
                      </Text>
                      <Text type="supporting" color="secondary">
                        {`Qty ${item.quantity}`}
                      </Text>
                    </VStack>
                    <Text>{formatPrice(item.product.productPrice * item.quantity)}</Text>
                  </HStack>
                ))}
              </VStack>
            </Card>
          </VStack>
        </div>
      )}
    </VStack>
  )
}

function OrderConfirmation({ order }: { order: Order }) {
  return (
    <VStack gap={6} maxWidth={720}>
      <Banner
        status="success"
        title="Thank you, your order is placed"
        description={`Order ${shortOrderId(order.orderId)} was placed on ${formatDateTime(order.placedAt)}.`}
      />
      <Card padding={6}>
        <VStack gap={5}>
          <HStack justify="between" vAlign="center" gap={3}>
            <VStack gap={1}>
              <Text type="supporting" color="secondary">
                Order number
              </Text>
              <Heading level={2}>{shortOrderId(order.orderId)}</Heading>
            </VStack>
            <OrderStatusBadge status={order.orderStatus} />
          </HStack>
          <VStack gap={1}>
            <Text type="supporting" color="secondary">
              Shipping to
            </Text>
            <Text>{formatAddress(order.shippingAddress)}</Text>
          </VStack>
          <VStack gap={3}>
            {order.orderItems.map((item) => (
              <HStack key={item.productId} gap={3} vAlign="center">
                <ProductImage src={item.productImage} alt={item.productName} size={56} />
                <VStack gap={0} width="fill">
                  <Text weight="semibold" maxLines={1}>
                    {item.productName}
                  </Text>
                  <Text type="supporting" color="secondary">
                    {`${item.quantity} × ${formatPrice(item.priceAtPurchase)}`}
                  </Text>
                </VStack>
                <Text weight="semibold">{formatPrice(item.subtotal)}</Text>
              </HStack>
            ))}
          </VStack>
          <HStack justify="between" vAlign="center">
            <Text weight="semibold">Total</Text>
            <Text weight="semibold">{formatPrice(order.totalAmount)}</Text>
          </HStack>
          <HStack gap={3} justify="end">
            <Button label="Continue shopping" variant="secondary" href="/" />
            <Button label="View my orders" variant="primary" href="/orders" />
          </HStack>
        </VStack>
      </Card>
    </VStack>
  )
}
