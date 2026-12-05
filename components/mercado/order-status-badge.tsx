import { Badge } from '@astryxdesign/core/Badge'
import { normalizeOrderStatus, ORDER_STATUS_META } from '@/lib/order-status'
import type { OrderStatus } from '@/lib/types'

export function OrderStatusBadge({ status }: { status: OrderStatus | string }) {
  const normalized = normalizeOrderStatus(status)
  if (!normalized) {
    return <Badge label={String(status || 'Unknown')} variant="neutral" />
  }
  const meta = ORDER_STATUS_META[normalized]
  return <Badge label={meta.label} variant={meta.variant} />
}
