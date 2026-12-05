import type { BadgeVariant } from '@astryxdesign/core/Badge'
import { ORDER_STATUSES, type OrderStatus } from './types'

export const ORDER_STATUS_META: Record<
  OrderStatus,
  { label: string; variant: BadgeVariant }
> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  PROCESSING: { label: 'Processing', variant: 'info' },
  SHIPPED: { label: 'Shipped', variant: 'blue' },
  DELIVERED: { label: 'Delivered', variant: 'success' },
  CANCELLED: { label: 'Cancelled', variant: 'error' },
  RETURNED: { label: 'Returned', variant: 'purple' },
}

export const ORDER_STATUS_FILTERS = ['ALL', ...ORDER_STATUSES] as const

export type OrderStatusFilter = (typeof ORDER_STATUS_FILTERS)[number]

const CANCELLABLE_STATUSES: readonly OrderStatus[] = ['PENDING', 'PROCESSING']

const SELLER_NEXT_STATUSES: Record<OrderStatus, readonly OrderStatus[]> = {
  PENDING: ['PENDING', 'PROCESSING', 'SHIPPED', 'CANCELLED'],
  PROCESSING: ['PROCESSING', 'SHIPPED', 'CANCELLED'],
  SHIPPED: ['SHIPPED', 'DELIVERED', 'RETURNED'],
  DELIVERED: ['DELIVERED', 'RETURNED'],
  CANCELLED: ['CANCELLED'],
  RETURNED: ['RETURNED'],
}

export function normalizeOrderStatus(value: unknown): OrderStatus | null {
  if (typeof value !== 'string') return null
  const upper = value.toUpperCase() as OrderStatus
  return ORDER_STATUSES.includes(upper) ? upper : null
}

export function canCancelOrder(status: OrderStatus) {
  return CANCELLABLE_STATUSES.includes(status)
}

export function getAllowedSellerStatuses(status: OrderStatus): readonly OrderStatus[] {
  return SELLER_NEXT_STATUSES[status] ?? ORDER_STATUSES
}

export function isTerminalOrderStatus(status: OrderStatus) {
  return status === 'CANCELLED' || status === 'RETURNED'
}
