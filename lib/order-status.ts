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

export function canCancelOrder(status: OrderStatus) {
  return CANCELLABLE_STATUSES.includes(status)
}
