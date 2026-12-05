'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Badge, type BadgeVariant } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Divider } from '@astryxdesign/core/Divider'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Link } from '@astryxdesign/core/Link'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { Pagination } from '@astryxdesign/core/Pagination'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from '@/lib/api'
import {
  ORDER_STATUS_FILTERS,
  ORDER_STATUS_META,
  canCancelOrder,
  normalizeOrderStatus,
  type OrderStatusFilter,
} from '@/lib/order-status'
import { formatAddress, formatDateTime, formatPrice, shortOrderId } from '@/lib/format'
import { useOrder, useOrderReturn, useOrders } from '@/lib/queries'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { Order, ReturnStatus } from '@/lib/types'
import { ApiErrorBanner } from './api-error-banner'
import { OrderStatusBadge } from './order-status-badge'
import { PageHeading } from './page-heading'
import { ProductImage } from './product-image'

const PAGE_SIZE = 10

const RETURN_STATUS_BADGE: Record<ReturnStatus, { label: string; variant: BadgeVariant }> = {
  PENDING: { label: 'Return pending', variant: 'warning' },
  APPROVED: { label: 'Return approved', variant: 'info' },
  REJECTED: { label: 'Return rejected', variant: 'error' },
  REFUNDED: { label: 'Refunded', variant: 'success' },
}

export function OrdersPage() {
  const { data: orders, error, isLoading } = useOrders()
  const [filter, setFilter] = useState<OrderStatusFilter>('ALL')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [detailOrderId, setDetailOrderId] = useState<string | null>(null)
  const [cancelOrderId, setCancelOrderId] = useState<string | null>(null)
  const [returnOrderId, setReturnOrderId] = useState<string | null>(null)

  const filteredOrders = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return [...(orders ?? [])]
      .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime())
      .filter((order) => filter === 'ALL' || normalizeOrderStatus(order.orderStatus) === filter)
      .filter(
        (order) =>
          needle === '' ||
          shortOrderId(order.orderId).toLowerCase().includes(needle) ||
          order.orderId.toLowerCase().includes(needle) ||
          order.orderItems.some((item) => item.productName.toLowerCase().includes(needle)),
      )
  }, [orders, filter, query])

  const totalPages = Math.max(1, Math.ceil(filteredOrders.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedOrders = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filteredOrders.slice(start, start + PAGE_SIZE)
  }, [filteredOrders, currentPage])

  return (
    <VStack gap={5} maxWidth={920}>
      <PageHeading
        title="My orders"
        description="Track shipments, review past purchases, and manage cancellations or returns."
      />

      <ApiErrorBanner error={error} />

      {!isLoading && (!orders || orders.length === 0) ? (
        <EmptyState
          title="No orders yet"
          description="When you place an order it will appear here."
          actions={<Button label="Start shopping" variant="primary" href="/" />}
        />
      ) : (
        <VStack gap={4}>
          <HStack gap={3} justify="between" vAlign="center" wrap="wrap">
            <TabList
              value={filter}
              onChange={(value) => {
                setFilter(value as OrderStatusFilter)
                setPage(1)
              }}
              overflow="scroll"
              layout="hug"
            >
              {ORDER_STATUS_FILTERS.map((status) => (
                <Tab
                  key={status}
                  value={status}
                  label={status === 'ALL' ? 'All' : ORDER_STATUS_META[status].label}
                />
              ))}
            </TabList>
            <TextInput
              label="Search orders"
              isLabelHidden
              placeholder="Search order # or item"
              startIcon={MagnifyingGlassIcon}
              value={query}
              onChange={(value) => {
                setQuery(value)
                setPage(1)
              }}
              hasClear
              width={260}
            />
          </HStack>

          {isLoading ? (
            <VStack gap={4}>
              <Skeleton height={120} />
              <Skeleton height={120} />
            </VStack>
          ) : filteredOrders.length === 0 ? (
            <EmptyState
              title="No matching orders"
              description="Try another status tab or search term."
              actions={
                <Button
                  label="Clear filters"
                  variant="secondary"
                  onClick={() => {
                    setFilter('ALL')
                    setQuery('')
                    setPage(1)
                  }}
                />
              }
            />
          ) : (
            <VStack gap={4}>
              {pagedOrders.map((order) => (
                <OrderSummaryRow
                  key={order.orderId}
                  order={order}
                  onViewDetails={() => setDetailOrderId(order.orderId)}
                  onRequestCancel={() => setCancelOrderId(order.orderId)}
                  onRequestReturn={() => setReturnOrderId(order.orderId)}
                />
              ))}
              {filteredOrders.length > PAGE_SIZE ? (
                <HStack justify="center">
                  <Pagination
                    page={currentPage}
                    onChange={setPage}
                    totalItems={filteredOrders.length}
                    pageSize={PAGE_SIZE}
                  />
                </HStack>
              ) : null}
            </VStack>
          )}
        </VStack>
      )}

      <OrderDetailsDialog orderId={detailOrderId} onClose={() => setDetailOrderId(null)} />
      <CancelOrderDialog orderId={cancelOrderId} onClose={() => setCancelOrderId(null)} />
      <ReturnOrderDialog orderId={returnOrderId} onClose={() => setReturnOrderId(null)} />
    </VStack>
  )
}

function OrderSummaryRow({
  order,
  onViewDetails,
  onRequestCancel,
  onRequestReturn,
}: {
  order: Order
  onViewDetails: () => void
  onRequestCancel: () => void
  onRequestReturn: () => void
}) {
  const itemCount = order.orderItems.reduce((sum, item) => sum + item.quantity, 0)
  const status = normalizeOrderStatus(order.orderStatus)

  return (
    <Card padding={5}>
      <VStack gap={4}>
        <HStack justify="between" vAlign="center" gap={4}>
          <VStack gap={1}>
            <Text weight="semibold">{`Order ${shortOrderId(order.orderId)}`}</Text>
            <Text type="supporting" color="secondary">
              {`Placed ${formatDateTime(order.placedAt)} · ${itemCount} ${itemCount === 1 ? 'item' : 'items'}`}
            </Text>
          </VStack>
          <VStack gap={1} hAlign="end">
            <OrderStatusBadge status={order.orderStatus} />
            <Text weight="semibold">{formatPrice(order.totalAmount)}</Text>
          </VStack>
        </HStack>
        <Divider />
        <HStack justify="end" gap={2} wrap="wrap">
          {status && canCancelOrder(status) ? (
            <Button label="Cancel order" variant="ghost" onClick={onRequestCancel} />
          ) : null}
          {status === 'DELIVERED' ? (
            <Button label="Request return" variant="ghost" onClick={onRequestReturn} />
          ) : null}
          <Button label="View details" variant="secondary" onClick={onViewDetails} />
        </HStack>
      </VStack>
    </Card>
  )
}

function OrderDetailsDialog({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  const { data: order, error, isLoading } = useOrder(orderId)
  const status = order ? normalizeOrderStatus(order.orderStatus) : null
  const shouldFetchReturn = status === 'DELIVERED' || status === 'RETURNED'
  const { data: returnInfo } = useOrderReturn(shouldFetchReturn ? orderId : null)

  return (
    <Dialog isOpen={orderId !== null} onOpenChange={(isOpen) => !isOpen && onClose()} width={560} purpose="info">
      <VStack gap={4} padding={5}>
        <DialogHeader
          title={order ? `Order ${shortOrderId(order.orderId)}` : 'Order details'}
          onOpenChange={(isOpen) => !isOpen && onClose()}
        />
        <ApiErrorBanner error={error} hideNotFound={false} />
        {isLoading ? (
          <Skeleton height={200} />
        ) : !order ? (
          error ? null : (
            <EmptyState
              title="Order not found"
              description="We could not find details for this order."
            />
          )
        ) : (
          <VStack gap={4}>
            <MetadataList columns="single">
              <MetadataListItem label="Order status">
                <OrderStatusBadge status={order.orderStatus} />
              </MetadataListItem>
              {order.paymentStatus ? (
                <MetadataListItem label="Payment">{order.paymentStatus}</MetadataListItem>
              ) : null}
              <MetadataListItem label="Placed">{formatDateTime(order.placedAt)}</MetadataListItem>
              <MetadataListItem label="Shipping to">
                {formatAddress(order.shippingAddress)}
              </MetadataListItem>
            </MetadataList>

            {returnInfo ? (
              <Card padding={3}>
                <VStack gap={1}>
                  <HStack justify="between" vAlign="center">
                    <Text weight="semibold">Return request</Text>
                    <Badge
                      label={RETURN_STATUS_BADGE[returnInfo.status].label}
                      variant={RETURN_STATUS_BADGE[returnInfo.status].variant}
                    />
                  </HStack>
                  <Text type="supporting" color="secondary">
                    {returnInfo.reason}
                  </Text>
                  {returnInfo.decisionNote ? (
                    <Text type="supporting">{`Admin note: ${returnInfo.decisionNote}`}</Text>
                  ) : null}
                </VStack>
              </Card>
            ) : null}

            <Divider />
            <VStack gap={3}>
              {order.orderItems.map((item, index) => (
                <HStack key={`${item.productId}-${index}`} gap={3} vAlign="center">
                  <ProductImage src={item.productImage} alt={item.productName} size={48} />
                  <VStack gap={0} width="fill">
                    <Link href={`/products/${encodeURIComponent(item.productId)}`}>
                      <Text weight="semibold" maxLines={1}>
                        {item.productName}
                      </Text>
                    </Link>
                    <Text type="supporting" color="secondary">
                      {`${item.quantity} × ${formatPrice(item.priceAtPurchase)}`}
                    </Text>
                  </VStack>
                  <Text>{formatPrice(item.subtotal)}</Text>
                </HStack>
              ))}
            </VStack>
            <Divider />
            <HStack justify="between" vAlign="center">
              <Text weight="semibold">Total</Text>
              <Text weight="semibold">{formatPrice(order.totalAmount)}</Text>
            </HStack>
          </VStack>
        )}
      </VStack>
    </Dialog>
  )
}

function CancelOrderDialog({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  const { request } = useApiClient()
  const showToast = useToast()
  const [isCancelling, setIsCancelling] = useState(false)

  async function cancelOrder() {
    if (!orderId) return
    setIsCancelling(true)
    try {
      await request<Order>(`/api/orders/${encodeURIComponent(orderId)}/cancel`, { method: 'DELETE' })
      await revalidateApi('/api/orders')
      showToast({ body: `Order ${shortOrderId(orderId)} was cancelled.` })
      onClose()
    } catch (error) {
      showToast({ body: describeApiError(error), type: 'error' })
    } finally {
      setIsCancelling(false)
    }
  }

  return (
    <AlertDialog
      isOpen={orderId !== null}
      onOpenChange={(isOpen) => !isOpen && onClose()}
      title="Cancel this order?"
      description="Cancelled orders cannot be restored. You can place a new order from your cart at any time."
      cancelLabel="Keep order"
      actionLabel="Cancel order"
      actionVariant="destructive"
      isActionLoading={isCancelling}
      onAction={cancelOrder}
    />
  )
}

function ReturnOrderDialog({ orderId, onClose }: { orderId: string | null; onClose: () => void }) {
  return (
    <Dialog
      isOpen={orderId !== null}
      onOpenChange={(isOpen) => !isOpen && onClose()}
      width={480}
      purpose="form"
    >
      {orderId ? <ReturnOrderForm key={orderId} orderId={orderId} onClose={onClose} /> : null}
    </Dialog>
  )
}

function ReturnOrderForm({ orderId, onClose }: { orderId: string; onClose: () => void }) {
  const { request } = useApiClient()
  const showToast = useToast()
  const [reason, setReason] = useState('')
  const [hasAttempted, setHasAttempted] = useState(false)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const reasonError =
    hasAttempted && reason.trim().length < 5
      ? 'Enter a reason (at least 5 characters).'
      : undefined

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasAttempted(true)
    setSubmitError(null)
    if (reason.trim().length < 5) return

    setIsSubmitting(true)
    try {
      await request(`/api/orders/${encodeURIComponent(orderId)}/return`, {
        method: 'POST',
        body: { reason: reason.trim() },
      })
      await revalidateApi('/api/orders')
      showToast({ body: `Return requested for order ${shortOrderId(orderId)}.` })
      onClose()
    } catch (error) {
      setSubmitError(describeApiError(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <VStack gap={4} padding={5}>
        <DialogHeader
          title={`Return order ${shortOrderId(orderId)}`}
          onOpenChange={(isOpen) => !isOpen && onClose()}
        />
        {submitError ? (
          <Banner status="error" title="Could not submit return request" description={submitError} />
        ) : null}
        <TextArea
          label="Reason for return"
          placeholder="Describe why you want to return this order"
          value={reason}
          onChange={setReason}
          status={reasonError ? { type: 'error', message: reasonError } : undefined}
          rows={4}
          isRequired
        />
        <HStack justify="end" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onClose} />
          <Button
            type="submit"
            label="Submit return request"
            variant="primary"
            isLoading={isSubmitting}
          />
        </HStack>
      </VStack>
    </form>
  )
}
