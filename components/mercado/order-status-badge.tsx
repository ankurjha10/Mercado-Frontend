import { Badge } from '@astryxdesign/core/Badge'
import { ORDER_STATUS_META } from '@/lib/order-status'
import type { OrderStatus } from '@/lib/types'

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const meta = ORDER_STATUS_META[status]
  return <Badge label={meta.label} variant={meta.variant} />
}
