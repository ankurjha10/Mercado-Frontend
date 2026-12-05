'use client'

import { useMemo, useState } from 'react'
import Link from 'next/link'
import {
  AlertTriangle,
  CheckCircle2,
  Package,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
  XCircle,
} from 'lucide-react'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Pagination } from '@astryxdesign/core/Pagination'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { useToast } from '@astryxdesign/core/Toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { describeApiError } from '@/lib/api'
import { formatPrice, getStockStatus, type StockStatus } from '@/lib/format'
import { useCategories, useSellerProducts } from '@/lib/queries'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { ProductSummary } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ApiErrorBanner } from '../api-error-banner'
import { ProductImage } from '../product-image'

const ALL_CATEGORIES = 'all'
const PAGE_SIZE = 15

const STOCK_PILL_STYLES: Record<StockStatus, string> = {
  'In Stock': 'bg-emerald-500/12 text-emerald-700 dark:text-emerald-300',
  'Low Stock': 'bg-amber-500/15 text-amber-700 dark:text-amber-300',
  'Out of Stock': 'bg-destructive/12 text-destructive',
}

export function SellerProducts() {
  const { data: products, error, isLoading } = useSellerProducts()
  const { data: categories } = useCategories()
  const { request } = useApiClient()
  const showToast = useToast()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState(ALL_CATEGORIES)
  const [page, setPage] = useState(1)
  const [deleteTarget, setDeleteTarget] = useState<ProductSummary | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const stats = useMemo(() => {
    const items = products ?? []
    let inStock = 0
    let lowStock = 0
    let outOfStock = 0
    for (const item of items) {
      if (item.productStock === undefined) continue
      const status = getStockStatus(item.productStock)
      if (status === 'In Stock') inStock += 1
      else if (status === 'Low Stock') lowStock += 1
      else outOfStock += 1
    }
    return { total: items.length, inStock, lowStock, outOfStock }
  }, [products])

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase()
    return (products ?? []).filter(
      (product) =>
        (category === ALL_CATEGORIES || product.productCategory === category) &&
        (needle === '' || product.productName.toLowerCase().includes(needle)),
    )
  }, [products, query, category])

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return filtered.slice(start, start + PAGE_SIZE)
  }, [filtered, currentPage])

  async function deleteProduct() {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await request(`/api/products/id/${encodeURIComponent(deleteTarget.productId)}`, {
        method: 'DELETE',
      })
      await Promise.all([revalidateApi('/api/products'), revalidateApi('/api/seller/products')])
      showToast({ body: `${deleteTarget.productName} was deleted.` })
      setDeleteTarget(null)
    } catch (deleteError) {
      showToast({ body: describeApiError(deleteError), type: 'error' })
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <div className="w-full space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">Products</h1>
          <p className="text-sm text-muted-foreground">
            Manage what customers can buy from your store.
          </p>
        </div>
        <Button asChild>
          <Link href="/seller/products/new">
            <Plus className="mr-2 h-4 w-4" />
            Add product
          </Link>
        </Button>
      </div>

      <ApiErrorBanner error={error} />

      {/* Summary Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-muted-foreground">Total listings</p>
              <p className="text-2xl font-semibold tabular-nums">{stats.total}</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-muted text-muted-foreground">
              <Package className="h-4 w-4" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-muted-foreground">In stock</p>
              <p className="text-2xl font-semibold tabular-nums">{stats.inStock}</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-emerald-500/12 text-emerald-600 dark:text-emerald-400">
              <CheckCircle2 className="h-4 w-4" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-muted-foreground">Low stock</p>
              <p className="text-2xl font-semibold tabular-nums">{stats.lowStock}</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-500/12 text-amber-600 dark:text-amber-400">
              <AlertTriangle className="h-4 w-4" />
            </span>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="flex items-center justify-between p-4">
            <div className="space-y-0.5">
              <p className="text-xs font-medium text-muted-foreground">Out of stock</p>
              <p className="text-2xl font-semibold tabular-nums">{stats.outOfStock}</p>
            </div>
            <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-destructive/12 text-destructive">
              <XCircle className="h-4 w-4" />
            </span>
          </CardContent>
        </Card>
      </div>

      {/* Catalog Card */}
      <Card>
        <CardContent className="p-5 space-y-5">
          {/* Filters */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                type="text"
                aria-label="Search products"
                placeholder="Search by product name..."
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value)
                  setPage(1)
                }}
                className="pl-9 pr-9"
              />
              {query ? (
                <button
                  type="button"
                  onClick={() => {
                    setQuery('')
                    setPage(1)
                  }}
                  aria-label="Clear search"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              ) : null}
            </div>

            <select
              aria-label="Filter by category"
              value={category}
              onChange={(e) => {
                setCategory(e.target.value)
                setPage(1)
              }}
              className="h-10 w-full sm:w-56 rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2"
            >
              <option value={ALL_CATEGORIES}>All categories</option>
              {(categories ?? []).map((item) => (
                <option key={item.categoryId} value={item.categoryName}>
                  {item.categoryName}
                </option>
              ))}
            </select>
          </div>

          {isLoading ? (
            <Skeleton height={240} />
          ) : filtered.length === 0 ? (
            <EmptyState
              title={products?.length ? 'No products match' : 'No products yet'}
              description={
                products?.length
                  ? 'Try another search or category.'
                  : 'Add your first product to start selling.'
              }
              actions={
                !products?.length ? (
                  <Button asChild>
                    <Link href="/seller/products/new">
                      <Plus className="mr-2 h-4 w-4" />
                      Add first product
                    </Link>
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="space-y-4">
              <div className="overflow-x-auto rounded-lg border border-border">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border bg-muted/40 text-left text-xs font-medium text-muted-foreground">
                      <th className="px-4 py-3">Product</th>
                      <th className="px-4 py-3">Category</th>
                      <th className="px-4 py-3">Stock</th>
                      <th className="px-4 py-3 text-right">Price</th>
                      <th className="px-4 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {pagedRows.map((item) => {
                      const status =
                        item.productStock !== undefined
                          ? getStockStatus(item.productStock)
                          : null
                      return (
                        <tr
                          key={item.productId}
                          className="transition-colors hover:bg-muted/30"
                        >
                          <td className="px-4 py-3">
                            <div className="flex items-center gap-3 min-w-[200px]">
                              <ProductImage src={item.productImage} alt="" size={44} />
                              <Link
                                href={`/products/${encodeURIComponent(item.productId)}`}
                                className="font-medium text-foreground hover:underline line-clamp-1"
                              >
                                {item.productName}
                              </Link>
                            </div>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            <span className="inline-flex items-center rounded-md bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                              {item.productCategory}
                            </span>
                          </td>
                          <td className="px-4 py-3 whitespace-nowrap">
                            {status && item.productStock !== undefined ? (
                              <span
                                className={cn(
                                  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium tabular-nums',
                                  STOCK_PILL_STYLES[status],
                                )}
                              >
                                {item.productStock} · {status}
                              </span>
                            ) : (
                              <span className="text-muted-foreground">—</span>
                            )}
                          </td>
                          <td className="px-4 py-3 text-right font-medium tabular-nums whitespace-nowrap">
                            {formatPrice(item.productPrice)}
                          </td>
                          <td className="px-4 py-3 text-right whitespace-nowrap">
                            <div className="inline-flex items-center justify-end gap-1.5">
                              <Button variant="outline" size="sm" asChild>
                                <Link
                                  href={`/seller/products/${encodeURIComponent(item.productId)}/edit`}
                                >
                                  <Pencil className="mr-1.5 h-3.5 w-3.5" />
                                  Edit
                                </Link>
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon"
                                className="h-9 w-9 text-muted-foreground hover:text-destructive"
                                aria-label={`Delete ${item.productName}`}
                                onClick={() => setDeleteTarget(item)}
                              >
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>

              {filtered.length > PAGE_SIZE ? (
                <div className="flex justify-center pt-1">
                  <Pagination
                    page={currentPage}
                    onChange={setPage}
                    totalItems={filtered.length}
                    pageSize={PAGE_SIZE}
                  />
                </div>
              ) : null}
            </div>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        isOpen={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete this product?"
        description={`${deleteTarget?.productName ?? 'This product'} will be removed from the catalog. Existing orders keep their records.`}
        cancelLabel="Keep product"
        actionLabel="Delete product"
        actionVariant="destructive"
        isActionLoading={isDeleting}
        onAction={deleteProduct}
      />
    </div>
  )
}
