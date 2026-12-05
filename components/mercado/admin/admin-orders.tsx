'use client'

import { useMemo, useState } from 'react'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Divider } from '@astryxdesign/core/Divider'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { Pagination } from '@astryxdesign/core/Pagination'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional, type TableColumn } from '@astryxdesign/core/Table'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { formatAddress, formatDateTime, formatPrice, shortOrderId } from '@/lib/format'
import {
  ORDER_STATUS_FILTERS,
  ORDER_STATUS_META,
  normalizeOrderStatus,
  type OrderStatusFilter,
} from '@/lib/order-status'
import { useAdminOrders } from '@/lib/queries'
import type { Order } from '@/lib/types'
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

export function AdminOrders() {
  const { data: orders, error, isLoading } = useAdminOrders()
  const [filter, setFilter] = useState<OrderStatusFilter>('ALL')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null)

  const rows = useMemo<OrderRow[]>(() => {
    const needle = query.trim().toLowerCase()
    return (orders ?? [])
      .filter((order) => filter === 'ALL' || normalizeOrderStatus(order.orderStatus) === filter)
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
        width: pixel(80),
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
        width: pixel(100),
        align: 'end',
        renderCell: (item) => (
          <Button
            label="View"
            variant="secondary"
            size="sm"
            onClick={() => setSelectedOrderId(item.orderId)}
          />
        ),
      },
    ],
    [],
  )

  return (
    <VStack gap={6}>
      <PageHeading title="Orders" description="Monitor every order placed across the marketplace." />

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
              description={orders?.length ? 'Try another status tab or search.' : 'Customer orders will appear here.'}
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
          <VStack gap={4} padding={5}>
            <DialogHeader
              title={`Order ${shortOrderId(selectedOrder.orderId)}`}
              subtitle={formatDateTime(selectedOrder.placedAt)}
              onOpenChange={(open) => !open && setSelectedOrderId(null)}
            />
            <MetadataList columns="single">
              <MetadataListItem label="Status">
                <OrderStatusBadge status={selectedOrder.orderStatus} />
              </MetadataListItem>
              {selectedOrder.paymentStatus ? (
                <MetadataListItem label="Payment">{selectedOrder.paymentStatus}</MetadataListItem>
              ) : null}
              <MetadataListItem label="Ship to">
                {formatAddress(selectedOrder.shippingAddress)}
              </MetadataListItem>
            </MetadataList>
            <Divider />
            <VStack gap={3}>
              {selectedOrder.orderItems.map((item, index) => (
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
            <Divider />
            <HStack justify="between" vAlign="center">
              <Text weight="semibold">Total</Text>
              <Text weight="semibold">{formatPrice(selectedOrder.totalAmount)}</Text>
            </HStack>
          </VStack>
        ) : null}
      </Dialog>
    </VStack>
  )
}
