'use client'

import { Avatar } from '@astryxdesign/core/Avatar'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Divider } from '@astryxdesign/core/Divider'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import {
  useAdminOrders,
  useAdminReturns,
  useAdminSellers,
  useAdminUsers,
  useCategories,
  useProducts,
} from '@/lib/queries'
import { ApiErrorBanner } from '../api-error-banner'
import { PageHeading } from '../page-heading'
import { PortalStatCard } from '../portal-stat-card'

export function AdminOverview() {
  const users = useAdminUsers()
  const sellers = useAdminSellers()
  const products = useProducts()
  const categories = useCategories()
  const orders = useAdminOrders()
  const returns = useAdminReturns()

  const error = [users, sellers, products, categories, orders, returns]
    .map((query) => query.error)
    .find(Boolean)
  const pendingSellers = (sellers.data ?? []).filter((seller) => !seller.verified)
  const pendingReturns = (returns.data ?? []).filter((req) => req.status === 'PENDING')

  return (
    <VStack gap={6}>
      <PageHeading title="Admin overview" description="Marketplace health at a glance." />

      <ApiErrorBanner error={error} />

      <Grid columns={{ minWidth: 200 }} gap={4}>
        {users.isLoading ? (
          <Skeleton height={124} />
        ) : (
          <PortalStatCard label="Total users" value={users.data?.length ?? 0} href="/admin/users" />
        )}
        {sellers.isLoading ? (
          <Skeleton height={124} />
        ) : (
          <PortalStatCard label="Total sellers" value={sellers.data?.length ?? 0} href="/admin/sellers" />
        )}
        {sellers.isLoading ? (
          <Skeleton height={124} />
        ) : (
          <PortalStatCard
            label="Pending verifications"
            value={pendingSellers.length}
            supporting="Waiting for review"
            href="/admin/sellers"
          />
        )}
        {orders.isLoading ? (
          <Skeleton height={124} />
        ) : (
          <PortalStatCard label="Total orders" value={orders.data?.length ?? 0} href="/admin/orders" />
        )}
        {returns.isLoading ? (
          <Skeleton height={124} />
        ) : (
          <PortalStatCard
            label="Pending returns"
            value={pendingReturns.length}
            supporting="Awaiting decision"
            href="/admin/returns"
          />
        )}
        {products.isLoading ? (
          <Skeleton height={124} />
        ) : (
          <PortalStatCard label="Total products" value={products.data?.length ?? 0} href="/admin/products" />
        )}
        {categories.isLoading ? (
          <Skeleton height={124} />
        ) : (
          <PortalStatCard
            label="Total categories"
            value={categories.data?.length ?? 0}
            href="/admin/categories"
          />
        )}
      </Grid>

      <Card padding={5}>
        <VStack gap={4}>
          <HStack justify="between" vAlign="center">
            <Text weight="semibold">Pending seller verifications</Text>
            <Button label="Open sellers" variant="ghost" href="/admin/sellers" />
          </HStack>
          <Divider />
          {sellers.isLoading ? (
            <Skeleton height={120} />
          ) : pendingSellers.length === 0 ? (
            <Text type="supporting" color="secondary">
              The verification queue is clear.
            </Text>
          ) : (
            <VStack gap={3}>
              {pendingSellers.slice(0, 5).map((seller) => (
                <HStack key={seller.sellerId} justify="between" vAlign="center" gap={3}>
                  <HStack gap={3} vAlign="center">
                    <Avatar
                      name={seller.storeName}
                      src={seller.storeLogoUrl ?? undefined}
                      size="sm"
                      tooltip={false}
                    />
                    <VStack gap={0}>
                      <Text weight="semibold">{seller.storeName}</Text>
                      <Text type="supporting" color="secondary">
                        {[seller.ownerName, seller.ownerEmail].filter(Boolean).join(' · ') || '—'}
                      </Text>
                    </VStack>
                  </HStack>
                  <Button
                    label="Review"
                    variant="secondary"
                    size="sm"
                    href={`/admin/sellers?sellerId=${encodeURIComponent(seller.sellerId)}`}
                  />
                </HStack>
              ))}
            </VStack>
          )}
        </VStack>
      </Card>
    </VStack>
  )
}
