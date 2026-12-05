'use client'

import { useMemo, useState } from 'react'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Divider } from '@astryxdesign/core/Divider'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { Pagination } from '@astryxdesign/core/Pagination'
import { Selector } from '@astryxdesign/core/Selector'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional, type TableColumn } from '@astryxdesign/core/Table'
import { TabList, Tab } from '@astryxdesign/core/TabList'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from '@/lib/api'
import { formatAddress, formatDateTime, formatPrice, shortOrderId } from '@/lib/format'
import {
  ORDER_STATUS_FILTERS,
  ORDER_STATUS_META,
  getAllowedSellerStatuses,
  isTerminalOrderStatus,
  normalizeOrderStatus,
  type OrderStatusFilter,
} from '@/lib/order-status'
import { useSellerOrders } from '@/lib/queries'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { Order, OrderStatus } from '@/lib/types'
import { ApiErrorBanner } from '../api-error-banner'
import { OrderStatusBadge } from '../order-status-badge'
import { PageHeading } from '../page-heading'
import { ProductImage } from '../product-image'

type OrderRow = Order & Record<string, unknown>

const PAGE_SIZE = 15

function safeTimestamp(value: string) {
  const time = new Date(value).getTime()
  return Number.isNaN(time) ? 0 : time
}

export function SellerOrders() {
  const { data: orders, error, isLoading } = useSellerOrders()
  const [filter, setFilter] = useState<OrderStatusFilter>('ALL')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)

  const rows = useMemo<OrderRow[]>(() => {
    const needle = query.trim().toLowerCase()
    return (orders ?? [])
      .filter((order) => {
        const status = normalizeOrderStatus(order.orderStatus)
        return filter === 'ALL' || status === filter
      })
      .filter((order) => {
        if (needle === '') return true
        return (
          shortOrderId(order.orderId).toLowerCase().includes(needle) ||
          order.orderId.toLowerCase().includes(needle) ||
          formatAddress(order.shippingAddress).toLowerCase().includes(needle) ||
          order.orderItems.some((item) => item.productName.toLowerCase().includes(needle))
        )
      })
      .sort((a, b) => safeTimestamp(b.placedAt) - safeTimestamp(a.placedAt))
      .map((order) => ({ ...order }))
  }, [orders, filter, query])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return rows.slice(start, start + PAGE_SIZE)
  }, [rows, currentPage])

  const selectedOrder = orders?.find((order) => order.orderId === selectedOrderId) ?? null

  const columns = useMemo<TableColumn<OrderRow>[]>(
    () => [
      {
        key: 'order',
        header: 'Order',
        width: proportional(1.2, { minWidth: 150 }),
        renderCell: (item) => (
          <VStack gap={0}>
            <Text weight="semibold">{shortOrderId(item.orderId)}</Text>
            <Text type="supporting" color="secondary">
              {formatDateTime(item.placedAt)}
            </Text>
          </VStack>
        ),
      },
      {
        key: 'address',
        header: 'Ship to',
        width: proportional(2, { minWidth: 180 }),
        renderCell: (item) => (
          <Text maxLines={1} type="supporting">
            {formatAddress(item.shippingAddress)}
          </Text>
        ),
      },
      {
        key: 'items',
        header: 'Items',
        width: pixel(90),
        align: 'end',
        renderCell: (item) => (
          <Text>{item.orderItems.reduce((sum, line) => sum + line.quantity, 0)}</Text>
        ),
      },
      {
        key: 'total',
        header: 'Total',
        width: pixel(120),
        align: 'end',
        renderCell: (item) => <Text>{formatPrice(item.totalAmount)}</Text>,
      },
      {
        key: 'status',
        header: 'Status',
        width: pixel(130),
        renderCell: (item) => <OrderStatusBadge status={item.orderStatus} />,
      },
      {
        key: 'actions',
        header: '',
        width: pixel(110),
        align: 'end',
        renderCell: (item) => (
          <Button label="View" variant="secondary" size="sm" onClick={() => setSelectedOrderId(item.orderId)} />
        ),
      },
    ],
    [],
  )

  return (
    <VStack gap={6}>
      <PageHeading title="Orders" description="Review incoming orders and move them through fulfilment." />

      <ApiErrorBanner error={error} />

      <Card padding={5}>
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
              placeholder="Search order #, item, or address"
              startIcon={MagnifyingGlassIcon}
              value={query}
              onChange={(value) => {
                setQuery(value)
                setPage(1)
              }}
              hasClear
              width={280}
            />
          </HStack>

          {isLoading ? (
            <Skeleton height={240} />
          ) : rows.length === 0 ? (
            <EmptyState
              title={orders?.length ? 'No matching orders' : 'No orders yet'}
              description={
                orders?.length
                  ? 'Try another status tab or search term.'
                  : 'Orders from customers will show up here.'
              }
            />
          ) : (
            <VStack gap={4}>
              <Table<OrderRow> idKey="orderId" columns={columns} data={pagedRows} />
              {rows.length > PAGE_SIZE ? (
                <HStack justify="center">
                  <Pagination
                    page={currentPage}
                    onChange={setPage}
                    totalItems={rows.length}
                    pageSize={PAGE_SIZE}
                  />
                </HStack>
              ) : null}
            </VStack>
          )}
        </VStack>
      </Card>

      <Dialog
        isOpen={selectedOrder !== null}
        onOpenChange={(open) => !open && setSelectedOrderId(null)}
        width={480}
        maxHeight="100%"
        position={{ top: 0, bottom: 0, end: 0 }}
      >
        {selectedOrder ? (
          <OrderDetailPanel key={selectedOrder.orderId} order={selectedOrder} onClose={() => setSelectedOrderId(null)} />
        ) : null}
      </Dialog>
    </VStack>
  )
}

function OrderDetailPanel({ order, onClose }: { order: Order; onClose: () => void }) {
  const { request } = useApiClient()
  const showToast = useToast()
  const currentStatus = normalizeOrderStatus(order.orderStatus) ?? 'PENDING'
  const allowedStatuses = getAllowedSellerStatuses(currentStatus)
  const isFinalized = isTerminalOrderStatus(currentStatus)
  const [nextStatus, setNextStatus] = useState<OrderStatus>(currentStatus)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const hasChanged = nextStatus !== currentStatus

  async function saveStatus() {
    setIsSaving(true)
    setSaveError(null)
    try {
      await request(`/api/seller/orders/${encodeURIComponent(order.orderId)}/status`, {
        method: 'PATCH',
        body: { orderStatus: nextStatus },
      })
      await Promise.all([revalidateApi('/api/seller/orders'), revalidateApi('/api/orders')])
      showToast({ body: `Order ${shortOrderId(order.orderId)} marked ${ORDER_STATUS_META[nextStatus].label.toLowerCase()}.` })
    } catch (error) {
      const message = describeApiError(error)
      setSaveError(message)
      showToast({ body: message, type: 'error' })
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <VStack gap={5} padding={5}>
      <DialogHeader
        title={`Order ${shortOrderId(order.orderId)}`}
        subtitle={formatDateTime(order.placedAt)}
        onOpenChange={(open) => !open && onClose()}
      />
      {saveError ? <Banner status="error" title="Status not updated" description={saveError} /> : null}

      <MetadataList columns="single">
        <MetadataListItem label="Current status">
          <OrderStatusBadge status={order.orderStatus} />
        </MetadataListItem>
        <MetadataListItem label="Ship to">{formatAddress(order.shippingAddress)}</MetadataListItem>
      </MetadataList>

      <Divider />

      <VStack gap={3}>
        {order.orderItems.map((item, index) => (
          <HStack key={`${item.productId}-${index}`} gap={3} vAlign="center">
            <ProductImage src={item.productImage} alt={item.productName} size={48} />
            <VStack gap={0} width="fill">
              <Text weight="semibold" maxLines={1}>
                {item.productName}
              </Text>
              <Text type="supporting" color="secondary">
                {`${item.quantity} × ${formatPrice(item.priceAtPurchase)}`}
              </Text>
            </VStack>
            <Text>{formatPrice(item.subtotal)}</Text>
          </HStack>
        ))}
      </VStack>

      <HStack justify="between" vAlign="center">
        <Text weight="semibold">Order total</Text>
        <Text weight="semibold">{formatPrice(order.totalAmount)}</Text>
      </HStack>

      <Divider />

      {isFinalized ? (
        <Text type="supporting" color="secondary">
          This order is finalized and its status can no longer be changed.
        </Text>
      ) : (
        <VStack gap={3}>
          <Selector
            label="Update status"
            options={allowedStatuses.map((status) => ({
              value: status,
              label: ORDER_STATUS_META[status].label,
            }))}
            value={nextStatus}
            onChange={(value) => setNextStatus(value as OrderStatus)}
            width="fill"
          />
          <Button
            label="Save status"
            variant="primary"
            isDisabled={!hasChanged}
            isLoading={isSaving}
            clickAction={saveStatus}
          />
        </VStack>
      )}
    </VStack>
  )
}
