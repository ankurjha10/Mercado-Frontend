'use client'

import { useState } from 'react'
import { PencilSquareIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { Badge } from '@astryxdesign/core/Badge'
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
import { useToast } from '@astryxdesign/core/Toast'
import { useMediaQuery } from '@astryxdesign/core/hooks'
import { describeApiError } from '@/lib/api'
import { useAddresses, useCart } from '@/lib/queries'
import { formatAddress, formatDateTime, formatPrice, shortOrderId } from '@/lib/format'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { Address, Order } from '@/lib/types'
import { AddressFormDialog } from './address-form-dialog'
import { ApiErrorBanner } from './api-error-banner'
import { getCartTotal } from './cart-drawer'
import { CartSummaryCard } from './cart-line-items'
import { OrderStatusBadge } from './order-status-badge'
import { PageHeading } from './page-heading'
import { ProductImage } from './product-image'

function formatFullAddress(address: Address) {
  return [
    address.addressLine1,
    address.addressLine2,
    `${address.city}, ${address.state} ${address.postalCode}`,
    address.country,
  ]
    .filter(Boolean)
    .join(', ')
}

export function CheckoutPage() {
  const { data: cart, error: cartError, isLoading: isLoadingCart } = useCart()
  const {
    data: addresses,
    error: addressesError,
    isLoading: isLoadingAddresses,
  } = useAddresses()
  const isCompact = useMediaQuery('(max-width: 820px)')
  const [selectedAddressId, setSelectedAddressId] = useState<string | null>(null)
  const [addressDialog, setAddressDialog] = useState<{ isOpen: boolean; address: Address | null }>({
    isOpen: false,
    address: null,
  })
  const [placedOrder, setPlacedOrder] = useState<Order | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isPlacing, setIsPlacing] = useState(false)
  const { request } = useApiClient()
  const showToast = useToast()

  if (placedOrder) return <OrderConfirmation order={placedOrder} />

  const items = cart?.cartItems ?? []
  const subtotal = getCartTotal(items)
  const itemCount = items.reduce((sum, item) => sum + item.quantity, 0)
  const savedAddresses = addresses ?? []
  const defaultAddress = savedAddresses.find((a) => a.default) ?? savedAddresses[0]
  const effectiveAddressId =
    savedAddresses.some((a) => a.addressId === selectedAddressId) && selectedAddressId
      ? selectedAddressId
      : (defaultAddress?.addressId ?? null)

  async function deleteAddress(address: Address) {
    try {
      await request(`/api/address/${encodeURIComponent(address.addressId)}`, { method: 'DELETE' })
      await revalidateApi('/api/address')
      if (selectedAddressId === address.addressId) setSelectedAddressId(null)
      showToast({ body: 'Address removed.' })
    } catch (error) {
      showToast({ body: describeApiError(error), type: 'error' })
    }
  }

  async function placeOrder() {
    setSubmitError(null)
    if (!effectiveAddressId || items.length === 0) {
      setSubmitError('Select or add a shipping address before placing your order.')
      return
    }

    setIsPlacing(true)
    try {
      const order = await request<Order>('/api/orders/checkout', {
        method: 'POST',
        body: { addressId: effectiveAddressId },
      })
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

  const isLoading = isLoadingCart || isLoadingAddresses

  return (
    <VStack gap={6}>
      <PageHeading title="Checkout" description="Confirm your shipping destination and place your order." />

      <ApiErrorBanner error={cartError ?? addressesError} />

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
                <Button
                  label="Add address"
                  variant="secondary"
                  size="sm"
                  icon={<Icon icon={PlusIcon} />}
                  onClick={() => setAddressDialog({ isOpen: true, address: null })}
                />
              </HStack>

              {savedAddresses.length === 0 ? (
                <EmptyState
                  title="No saved addresses"
                  description="Add a delivery address to complete your checkout."
                  actions={
                    <Button
                      label="Add shipping address"
                      variant="primary"
                      icon={<Icon icon={PlusIcon} />}
                      onClick={() => setAddressDialog({ isOpen: true, address: null })}
                    />
                  }
                  isCompact
                />
              ) : (
                <VStack gap={3}>
                  {savedAddresses.map((entry) => {
                    const isSelected = effectiveAddressId === entry.addressId
                    return (
                      <HStack key={entry.addressId} gap={2} vAlign="center">
                        <SelectableCard
                          label={`${entry.fullName}, ${entry.city}`}
                          isSelected={isSelected}
                          onChange={() => setSelectedAddressId(entry.addressId)}
                          padding={4}
                          width="100%"
                        >
                          <VStack gap={1}>
                            <HStack gap={2} vAlign="center" wrap="wrap">
                              <Text weight="semibold">{entry.fullName}</Text>
                              {entry.default ? <Badge label="Default" variant="info" /> : null}
                            </HStack>
                            <Text type="supporting" color="secondary">
                              {formatFullAddress(entry)}
                            </Text>
                            <Text type="supporting" color="secondary">
                              {`Phone: ${entry.phoneNumber}`}
                            </Text>
                          </VStack>
                        </SelectableCard>
                        <VStack gap={1}>
                          <IconButton
                            label={`Edit ${entry.fullName} address`}
                            variant="ghost"
                            size="sm"
                            icon={<Icon icon={PencilSquareIcon} />}
                            onClick={() => setAddressDialog({ isOpen: true, address: entry })}
                          />
                          <IconButton
                            label={`Delete ${entry.fullName} address`}
                            variant="ghost"
                            size="sm"
                            icon={<Icon icon={TrashIcon} />}
                            onClick={() => void deleteAddress(entry)}
                          />
                        </VStack>
                      </HStack>
                    )
                  })}
                </VStack>
              )}

              {submitError ? (
                <Banner status="error" title="We could not place your order" description={submitError} />
              ) : null}

              <HStack justify="between" vAlign="center" gap={3} wrap="wrap">
                <Button label="Back to cart" variant="ghost" href="/cart" />
                <Button
                  label="Place order"
                  variant="primary"
                  isDisabled={!effectiveAddressId}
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

      <AddressFormDialog
        isOpen={addressDialog.isOpen}
        address={addressDialog.address}
        onClose={() => setAddressDialog({ isOpen: false, address: null })}
        onSaved={(saved) => setSelectedAddressId(saved.addressId)}
      />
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
            {order.orderItems.map((item, index) => (
              <HStack key={`${item.productId}-${index}`} gap={3} vAlign="center">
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
