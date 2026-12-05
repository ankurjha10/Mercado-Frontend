'use client'

import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Divider } from '@astryxdesign/core/Divider'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Text } from '@astryxdesign/core/Text'
import { useAdminSellers, useAdminUsers, useCategories, useProducts } from '@/lib/queries'
import { ApiErrorBanner } from '../api-error-banner'
import { PageHeading } from '../page-heading'
import { PortalStatCard } from '../portal-stat-card'

export function AdminOverview() {
  const users = useAdminUsers()
  const sellers = useAdminSellers()
  const products = useProducts()
  const categories = useCategories()

  const isLoading = [users, sellers, products, categories].some((query) => query.isLoading)
  const error = [users, sellers, products, categories].map((query) => query.error).find(Boolean)
  const pendingSellers = (sellers.data ?? []).filter((seller) => !seller.isVerified)

  return (
    <VStack gap={6}>
      <PageHeading title="Admin overview" description="Marketplace health at a glance." />

      <ApiErrorBanner error={error} />

      <Grid columns={{ minWidth: 200 }} gap={4}>
        {isLoading ? (
          Array.from({ length: 5 }, (_, index) => <Skeleton key={index} height={132} />)
        ) : (
          <>
            <PortalStatCard label="Total users" value={users.data?.length ?? 0} />
            <PortalStatCard label="Total sellers" value={sellers.data?.length ?? 0} />
            <PortalStatCard
              label="Pending verifications"
              value={pendingSellers.length}
              supporting="Sellers waiting for review"
            />
            <PortalStatCard label="Total products" value={products.data?.length ?? 0} />
            <PortalStatCard label="Total categories" value={categories.data?.length ?? 0} />
          </>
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
                  <VStack gap={0}>
                    <Text weight="semibold">{seller.storeName}</Text>
                    <Text type="supporting" color="secondary">
                      {`${seller.ownerName} · ${seller.ownerEmail}`}
                    </Text>
                  </VStack>
                  <HStack gap={3} vAlign="center">
                    <Badge label="Pending" variant="warning" />
                    <Button
                      label="Review"
                      variant="secondary"
                      size="sm"
                      href={`/admin/sellers?sellerId=${encodeURIComponent(seller.sellerId)}`}
                    />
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
