'use client'

import { useDeferredValue, useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { MagnifyingGlassIcon } from '@heroicons/react/24/outline'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Pagination } from '@astryxdesign/core/Pagination'
import { Selector } from '@astryxdesign/core/Selector'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { Heading, Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useCategories, useProducts } from '@/lib/queries'
import type { ProductSummary } from '@/lib/types'
import { ApiErrorBanner } from './api-error-banner'
import { ProductCard } from './product-card'

const ALL_CATEGORIES = 'all'
const PAGE_SIZE = 24

const SORT_OPTIONS = [
  { value: 'featured', label: 'Featured' },
  { value: 'price-asc', label: 'Price: low to high' },
  { value: 'price-desc', label: 'Price: high to low' },
  { value: 'name-asc', label: 'Name: A to Z' },
]

type SortValue = (typeof SORT_OPTIONS)[number]['value']

function isSortValue(value: string | null): value is SortValue {
  return SORT_OPTIONS.some((option) => option.value === value)
}

function sortProducts(products: ProductSummary[], sort: SortValue) {
  if (sort === 'featured') return products
  return [...products].sort((a, b) => {
    if (sort === 'price-asc') return a.productPrice - b.productPrice
    if (sort === 'price-desc') return b.productPrice - a.productPrice
    return a.productName.localeCompare(b.productName)
  })
}

function uniqueCategoryNames(products: ProductSummary[]) {
  return Array.from(new Set(products.map((product) => product.productCategory))).sort()
}

export function StorefrontHome() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()

  const { data: products, error: productsError, isLoading } = useProducts()
  const { data: categories, error: categoriesError } = useCategories()

  const initialCategory = searchParams.get('category') || ALL_CATEGORIES
  const initialQuery = searchParams.get('q') || ''
  const urlSort = searchParams.get('sort')
  const initialSort: SortValue = isSortValue(urlSort) ? urlSort : 'featured'
  const initialPage = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)

  const [category, setCategory] = useState<string>(initialCategory)
  const [query, setQuery] = useState(initialQuery)
  const [sort, setSort] = useState<SortValue>(initialSort)
  const [page, setPage] = useState<number>(initialPage)
  const deferredQuery = useDeferredValue(query)

  function syncUrl(next: { category?: string; q?: string; sort?: SortValue; page?: number }) {
    const params = new URLSearchParams(searchParams.toString())
    const nextCategory = next.category ?? category
    const nextQuery = next.q ?? query
    const nextSort = next.sort ?? sort
    const nextPage = next.page ?? page

    if (nextCategory && nextCategory !== ALL_CATEGORIES) params.set('category', nextCategory)
    else params.delete('category')

    if (nextQuery.trim()) params.set('q', nextQuery.trim())
    else params.delete('q')

    if (nextSort !== 'featured') params.set('sort', nextSort)
    else params.delete('sort')

    if (nextPage > 1) params.set('page', String(nextPage))
    else params.delete('page')

    const qs = params.toString()
    router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
  }

  const categoryNames = useMemo(() => {
    if (categories && categories.length > 0) {
      return categories.map((item) => item.categoryName)
    }
    return uniqueCategoryNames(products ?? [])
  }, [categories, products])

  const activeCategory =
    category === ALL_CATEGORIES || categoryNames.length === 0 || categoryNames.includes(category)
      ? category
      : ALL_CATEGORIES

  const visibleProducts = useMemo(() => {
    const needle = deferredQuery.trim().toLowerCase()
    const matches = (products ?? []).filter(
      (product) =>
        (activeCategory === ALL_CATEGORIES || product.productCategory === activeCategory) &&
        (needle === '' ||
          product.productName.toLowerCase().includes(needle) ||
          product.productCategory.toLowerCase().includes(needle)),
    )
    return sortProducts(matches, sort)
  }, [products, activeCategory, deferredQuery, sort])

  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedProducts = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return visibleProducts.slice(start, start + PAGE_SIZE)
  }, [visibleProducts, currentPage])

  const hasNoCatalog = !isLoading && !productsError && (products?.length ?? 0) === 0
  const hasFilters = activeCategory !== ALL_CATEGORIES || query.trim() !== '' || sort !== 'featured'

  function handleCategoryChange(nextCategory: string) {
    setCategory(nextCategory)
    setPage(1)
    syncUrl({ category: nextCategory, page: 1 })
  }

  function handleQueryChange(nextQuery: string) {
    setQuery(nextQuery)
    setPage(1)
    syncUrl({ q: nextQuery, page: 1 })
  }

  function handleSortChange(nextSort: string) {
    const resolved = isSortValue(nextSort) ? nextSort : 'featured'
    setSort(resolved)
    setPage(1)
    syncUrl({ sort: resolved, page: 1 })
  }

  function handlePageChange(nextPage: number) {
    setPage(nextPage)
    syncUrl({ page: nextPage })
  }

  function clearFilters() {
    setCategory(ALL_CATEGORIES)
    setQuery('')
    setSort('featured')
    setPage(1)
    syncUrl({ category: ALL_CATEGORIES, q: '', sort: 'featured', page: 1 })
  }

  return (
    <VStack gap={6}>
      <Card padding={8}>
        <VStack gap={3} maxWidth={720}>
          <Text type="supporting" color="secondary" weight="semibold">
            New season collections
          </Text>
          <Heading level={1}>Mercado collections, delivered to your door</Heading>
          <Text color="secondary">
            Browse every category in one place, compare prices, and check out in a few taps.
          </Text>
          <HStack>
            <Button label="Shop all products" variant="primary" href="#catalog" />
          </HStack>
        </VStack>
      </Card>

      <ApiErrorBanner error={productsError ?? categoriesError} />

      <section id="catalog" aria-labelledby="catalog-heading">
        <VStack gap={4}>
          <HStack justify="between" vAlign="end" gap={4}>
            <Heading level={2} id="catalog-heading">
              All products
            </Heading>
            <Text type="supporting" color="secondary" aria-live="polite">
              {isLoading ? 'Loading products…' : `${visibleProducts.length} shown`}
            </Text>
          </HStack>

          <TabList value={activeCategory} onChange={handleCategoryChange} overflow="scroll" layout="hug">
            <Tab value={ALL_CATEGORIES} label="All" />
            {categoryNames.map((name) => (
              <Tab key={name} value={name} label={name} />
            ))}
          </TabList>

          <HStack gap={3} vAlign="end" wrap="wrap">
            <TextInput
              label="Search products"
              isLabelHidden
              placeholder="Search by product name or category"
              startIcon={MagnifyingGlassIcon}
              value={query}
              onChange={handleQueryChange}
              hasClear
              width="fill"
            />
            <Selector
              label="Sort by"
              isLabelHidden
              options={SORT_OPTIONS}
              value={sort}
              onChange={handleSortChange}
              width={220}
            />
          </HStack>

          {isLoading ? (
            <Grid columns={{ minWidth: 240 }} gap={5}>
              {Array.from({ length: 8 }, (_, index) => (
                <Skeleton key={index} height={320} />
              ))}
            </Grid>
          ) : pagedProducts.length > 0 ? (
            <VStack gap={5}>
              <Grid columns={{ minWidth: 240 }} gap={5}>
                {pagedProducts.map((product) => (
                  <ProductCard key={product.productId} product={product} />
                ))}
              </Grid>
              {visibleProducts.length > PAGE_SIZE ? (
                <HStack justify="center">
                  <Pagination
                    page={currentPage}
                    onChange={handlePageChange}
                    totalItems={visibleProducts.length}
                    pageSize={PAGE_SIZE}
                  />
                </HStack>
              ) : null}
            </VStack>
          ) : (
            <EmptyState
              title={hasNoCatalog ? 'No products yet' : 'No products match your filters'}
              description={
                productsError
                  ? 'Products will appear here once the Mercado API is reachable.'
                  : hasNoCatalog
                    ? 'Check back soon, new items are on the way.'
                    : 'Try a different category or search term.'
              }
              actions={
                hasFilters && !hasNoCatalog ? (
                  <Button label="Clear filters" variant="secondary" onClick={clearFilters} />
                ) : undefined
              }
            />
          )}
        </VStack>
      </section>
    </VStack>
  )
}
