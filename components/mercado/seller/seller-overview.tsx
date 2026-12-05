'use client'

import { Badge } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Divider } from '@astryxdesign/core/Divider'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { formatDateTime, formatPrice, shortOrderId } from '@/lib/format'
import { useSellerOrders, useSellerProducts, useSellerProfile } from '@/lib/queries'
import type { Order, OrderStatus } from '@/lib/types'
import { ApiErrorBanner } from '../api-error-banner'
import { OrderStatusBadge } from '../order-status-badge'
import { PageHeading } from '../page-heading'
import { PortalStatCard } from '../portal-stat-card'

const NON_REVENUE_STATUSES: readonly OrderStatus[] = ['CANCELLED', 'RETURNED']

function sumNetRevenue(orders: Order[]) {
  return orders
    .filter((order) => !NON_REVENUE_STATUSES.includes(order.orderStatus))
    .reduce((sum, order) => sum + order.totalAmount, 0)
}

export function SellerOverview() {
  const { data: orders, error: ordersError, isLoading: isLoadingOrders } = useSellerOrders()
  const { data: products, error: productsError, isLoading: isLoadingProducts } = useSellerProducts()
  const { data: profile, error: profileError } = useSellerProfile()
  const isLoading = isLoadingOrders || isLoadingProducts
  const recentOrders = [...(orders ?? [])]
    .sort((a, b) => new Date(b.placedAt).getTime() - new Date(a.placedAt).getTime())
    .slice(0, 5)

  return (
    <VStack gap={6}>
      <PageHeading
        title="Seller overview"
        description="Revenue, orders, and catalog health for your store."
        actions={<Button label="Add a product" variant="primary" href="/seller/products/new" />}
      />

      <VerificationBanner isVerified={profile?.verified} hasProfile={Boolean(profile)} />
      <ApiErrorBanner error={ordersError ?? productsError ?? (profileError?.isNotFound ? null : profileError)} />

      <Grid columns={{ minWidth: 220 }} gap={4}>
        {isLoading ? (
          Array.from({ length: 4 }, (_, index) => <Skeleton key={index} height={132} />)
        ) : (
          <>
            <PortalStatCard
              label="Total revenue"
              value={formatPrice(sumNetRevenue(orders ?? []))}
              supporting="Excludes cancelled and returned orders"
            />
            <PortalStatCard
              label="Total orders"
              value={orders?.length ?? 0}
              supporting="All statuses"
              href="/seller/orders"
            />
            <PortalStatCard
              label="Active products"
              value={products?.length ?? 0}
              supporting="Listed by your store"
              href="/seller/products"
            />
            <PortalStatCard
              label="Verification status"
              value={profile?.verified ? 'Verified' : profile ? 'Pending' : 'No store yet'}
              supporting={
                profile?.verified
                  ? 'Your store is visible to customers'
                  : 'Complete your profile to get verified'
              }
              href="/seller/profile"
            />
          </>
        )}
      </Grid>

      <Card padding={5}>
        <VStack gap={4}>
          <HStack justify="between" vAlign="center">
            <Text weight="semibold">Recent orders</Text>
            <Button label="View all orders" variant="ghost" href="/seller/orders" />
          </HStack>
          <Divider />
          {isLoadingOrders ? (
            <Skeleton height={160} />
          ) : recentOrders.length === 0 ? (
            <Text type="supporting" color="secondary">
              No orders yet. Orders from customers will appear here.
            </Text>
          ) : (
            <VStack gap={3}>
              {recentOrders.map((order) => (
                <HStack key={order.orderId} justify="between" vAlign="center" gap={3}>
                  <VStack gap={0}>
                    <Text weight="semibold">{shortOrderId(order.orderId)}</Text>
                    <Text type="supporting" color="secondary">
                      {formatDateTime(order.placedAt)}
                    </Text>
                  </VStack>
                  <HStack gap={3} vAlign="center">
                    <OrderStatusBadge status={order.orderStatus} />
                    <Text weight="semibold">{formatPrice(order.totalAmount)}</Text>
                  </HStack>
                </HStack>
              ))}
            </VStack>
          )}
        </VStack>
      </Card>
    </VStack>
  )
}

export function VerificationBanner({
  isVerified,
  hasProfile,
}: {
  isVerified: boolean | undefined
  hasProfile: boolean
}) {
  if (!hasProfile) {
    return (
      <Banner
        status="info"
        title="Create your store profile"
        description="Add your store details so customers and the admin team can verify your business."
        endContent={<Badge label="Not started" variant="neutral" />}
      />
    )
  }
  if (isVerified) {
    return null
  }
  return (
    <Banner
      status="warning"
      title="Pending admin verification"
      description="An admin reviews new stores before they go live. Your products stay hidden until verification completes."
    />
  )
}
