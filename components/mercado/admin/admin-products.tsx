'use client'

import { useMemo, useState } from 'react'
import { TrashIcon } from '@heroicons/react/24/outline'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Badge, type BadgeVariant } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Icon } from '@astryxdesign/core/Icon'
import { Link } from '@astryxdesign/core/Link'
import { HStack, StackItem, VStack } from '@astryxdesign/core/Layout'
import { Pagination } from '@astryxdesign/core/Pagination'
import { Selector } from '@astryxdesign/core/Selector'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from '@/lib/api'
import { formatPrice, getStockStatus, type StockStatus } from '@/lib/format'
import { useCategories, useProducts } from '@/lib/queries'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { ProductSummary } from '@/lib/types'
import { ApiErrorBanner } from '../api-error-banner'
import { PageHeading } from '../page-heading'
import { ProductImage } from '../product-image'

type ProductRow = ProductSummary & Record<string, unknown>

const ALL_CATEGORIES = 'all'
const PAGE_SIZE = 15

const STOCK_BADGE_VARIANT: Record<StockStatus, BadgeVariant> = {
  'In Stock': 'success',
  'Low Stock': 'warning',
  'Out of Stock': 'error',
}

export function AdminProducts() {
  const { data: products, error, isLoading } = useProducts()
  const { data: categories } = useCategories()
  const { request } = useApiClient()
  const showToast = useToast()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(ALL_CATEGORIES)
  const [page, setPage] = useState(1)
  const [moderationTarget, setModerationTarget] = useState<ProductRow | null>(null)
  const [isRemoving, setIsRemoving] = useState(false)

  const rows = useMemo<ProductRow[]>(() => {
    const needle = query.trim().toLowerCase()
    return (products ?? [])
      .filter(
        (product) =>
          (category === ALL_CATEGORIES || product.productCategory === category) &&
          (needle === '' ||
            product.productName.toLowerCase().includes(needle) ||
            (product.storeName ?? '').toLowerCase().includes(needle)),
      )
      .map((product) => ({ ...product }))
  }, [products, query, category])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return rows.slice(start, start + PAGE_SIZE)
  }, [rows, currentPage])

  const columns = useMemo<TableColumn<ProductRow>[]>(
    () => [
      {
        key: 'product',
        header: 'Product',
        width: proportional(2.5, { minWidth: 210 }),
        renderCell: (item) => (
          <HStack gap={3} vAlign="center">
            <ProductImage src={item.productImage} alt="" size={44} />
            <Link href={`/products/${encodeURIComponent(item.productId)}`}>
              <Text maxLines={1}>{item.productName}</Text>
            </Link>
          </HStack>
        ),
      },
      {
        key: 'store',
        header: 'Seller',
        width: proportional(1.4, { minWidth: 140 }),
        renderCell: (item) => <Text maxLines={1}>{item.storeName || '—'}</Text>,
      },
      {
        key: 'category',
        header: 'Category',
        width: proportional(1.2, { minWidth: 120 }),
        renderCell: (item) => <Text>{item.productCategory}</Text>,
      },
      {
        key: 'stock',
        header: 'Stock',
        width: pixel(130),
        renderCell: (item) => {
          if (item.productStock === undefined) return <Text>—</Text>
          const status = getStockStatus(item.productStock)
          return (
            <Badge
              label={`${item.productStock} · ${status}`}
              variant={STOCK_BADGE_VARIANT[status]}
            />
          )
        },
      },
      {
        key: 'price',
        header: 'Price',
        width: pixel(110),
        align: 'end',
        renderCell: (item) => <Text>{formatPrice(item.productPrice)}</Text>,
      },
      {
        key: 'actions',
        header: '',
        width: pixel(120),
        align: 'end',
        renderCell: (item) => (
          <Button
            label={`Remove ${item.productName}`}
            variant="ghost"
            size="sm"
            icon={<Icon icon={TrashIcon} />}
            onClick={() => setModerationTarget(item)}
          >
            Remove
          </Button>
        ),
      },
    ],
    [],
  )

  async function removeProduct() {
    if (!moderationTarget) return
    setIsRemoving(true)
    try {
      await request(`/api/admin/products/${encodeURIComponent(moderationTarget.productId)}`, { method: 'DELETE' })
      await Promise.all([revalidateApi('/api/products'), revalidateApi('/api/seller/products')])
      showToast({ body: `${moderationTarget.productName} was removed from the marketplace.` })
      setModerationTarget(null)
    } catch (error) {
      showToast({ body: describeApiError(error), type: 'error' })
    } finally {
      setIsRemoving(false)
    }
  }

  return (
    <VStack gap={6}>
      <PageHeading title="Catalog moderation" description="Review every listing across all sellers and remove policy-breaking products." />

      <ApiErrorBanner error={error} />

      <Card padding={5}>
        <VStack gap={4}>
          <HStack gap={3} vAlign="end" wrap="wrap">
            <StackItem size="fill">
              <TextInput
                label="Search products"
                isLabelHidden
                placeholder="Search by product name or seller"
                value={query}
                onChange={(value) => {
                  setQuery(value)
                  setPage(1)
                }}
                hasClear
                width="fill"
              />
            </StackItem>
            <Selector
              label="Category"
              isLabelHidden
              options={[
                { value: ALL_CATEGORIES, label: 'All categories' },
                ...(categories ?? []).map((item) => ({ value: item.categoryName, label: item.categoryName })),
              ]}
              value={category}
              onChange={(value) => {
                setCategory(value)
                setPage(1)
              }}
              width={220}
            />
          </HStack>

          {isLoading ? (
            <Skeleton height={240} />
          ) : rows.length === 0 ? (
            <EmptyState
              title={products?.length ? 'No products match' : 'No products listed'}
              description={products?.length ? 'Try another search or category.' : 'Products from sellers will appear here.'}
            />
          ) : (
            <VStack gap={4}>
              <Table<ProductRow> idKey="productId" columns={columns} data={pagedRows} />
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

      <AlertDialog
        isOpen={moderationTarget !== null}
        onOpenChange={(open) => !open && setModerationTarget(null)}
        title="Remove this listing?"
        description={`${moderationTarget?.productName ?? 'This product'} will be removed from the marketplace for all shoppers. This is a moderation action.`}
        cancelLabel="Keep listing"
        actionLabel="Remove listing"
        actionVariant="destructive"
        isActionLoading={isRemoving}
        onAction={removeProduct}
      />
    </VStack>
  )
}
