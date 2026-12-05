'use client'

import { useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import {
  ArrowPathIcon,
  ArrowRightIcon,
  BuildingStorefrontIcon,
  ShieldCheckIcon,
  ShoppingBagIcon,
  TruckIcon,
} from '@heroicons/react/24/outline'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Carousel } from '@astryxdesign/core/Carousel'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { Icon } from '@astryxdesign/core/Icon'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Pagination } from '@astryxdesign/core/Pagination'
import { Selector } from '@astryxdesign/core/Selector'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { Heading, Text } from '@astryxdesign/core/Text'
import { useCategories, useProducts } from '@/lib/queries'
import { useSession } from '@/lib/session'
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

const TRUST_FEATURES = [
  {
    icon: ShieldCheckIcon,
    title: 'Verified sellers',
    description: 'Every store is reviewed by our marketplace team before going live.',
  },
  {
    icon: TruckIcon,
    title: 'Order tracking',
    description: 'Follow every purchase from checkout to doorstep delivery.',
  },
  {
    icon: ArrowPathIcon,
    title: 'Easy cancellations',
    description: 'Cancel pending or processing orders in one click before dispatch.',
  },
  {
    icon: ShoppingBagIcon,
    title: 'One unified cart',
    description: 'Shop across multiple sellers and place one seamless checkout.',
  },
] as const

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
  const { session } = useSession()

  const { data: products, error: productsError, isLoading, mutate } = useProducts()
  const { data: categories, error: categoriesError } = useCategories()

  const urlCategory = searchParams.get('category') || ALL_CATEGORIES
  const urlSellerId = searchParams.get('sellerId') || ''
  const urlQuery = searchParams.get('q') || ''
  const urlSort = searchParams.get('sort')
  const urlPage = Math.max(1, Number.parseInt(searchParams.get('page') ?? '1', 10) || 1)

  const [sort, setSort] = useState<SortValue>(isSortValue(urlSort) ? urlSort : 'featured')
  const [page, setPage] = useState<number>(urlPage)

  function syncUrl(next: { category?: string; sellerId?: string; q?: string; sort?: SortValue; page?: number }) {
    const params = new URLSearchParams(searchParams.toString())
    const nextCategory = next.category ?? urlCategory
    const nextSellerId = next.sellerId ?? urlSellerId
    const nextQuery = next.q ?? urlQuery
    const nextSort = next.sort ?? sort
    const nextPage = next.page ?? page

    if (nextCategory && nextCategory !== ALL_CATEGORIES) params.set('category', nextCategory)
    else params.delete('category')

    if (nextSellerId.trim()) params.set('sellerId', nextSellerId.trim())
    else params.delete('sellerId')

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
    urlCategory === ALL_CATEGORIES ||
    categoryNames.length === 0 ||
    categoryNames.includes(urlCategory)
      ? urlCategory
      : ALL_CATEGORIES

  const visibleProducts = useMemo(() => {
    const needle = urlQuery.trim().toLowerCase()
    const matches = (products ?? []).filter(
      (product) =>
        (activeCategory === ALL_CATEGORIES || product.productCategory === activeCategory) &&
        (urlSellerId === '' || product.sellerId === urlSellerId) &&
        (needle === '' ||
          product.productName.toLowerCase().includes(needle) ||
          product.productCategory.toLowerCase().includes(needle) ||
          (product.storeName ?? '').toLowerCase().includes(needle)),
    )
    return sortProducts(matches, sort)
  }, [products, activeCategory, urlSellerId, urlQuery, sort])

  const filteredStoreName = useMemo(() => {
    if (!urlSellerId) return null
    return (products ?? []).find((p) => p.sellerId === urlSellerId)?.storeName ?? 'Selected store'
  }, [products, urlSellerId])

  const categoryShowcases = useMemo(() => {
    if (!products || products.length === 0) return []
    const grouped = new Map<string, ProductSummary[]>()
    for (const product of products) {
      const list = grouped.get(product.productCategory) ?? []
      list.push(product)
      grouped.set(product.productCategory, list)
    }
    return Array.from(grouped.entries()).slice(0, 3)
  }, [products])

  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedProducts = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return visibleProducts.slice(start, start + PAGE_SIZE)
  }, [visibleProducts, currentPage])

  const hasCatalog = (products?.length ?? 0) > 0
  const hasNoCatalog = !isLoading && !productsError && !hasCatalog
  const hasActiveSearch = urlQuery.trim() !== ''
  const hasFilters =
    activeCategory !== ALL_CATEGORIES || urlSellerId !== '' || hasActiveSearch || sort !== 'featured'
  const showDiscoverySections = !hasActiveSearch && !urlSellerId && activeCategory === ALL_CATEGORIES

  function handleCategoryChange(nextCategory: string) {
    setPage(1)
    syncUrl({ category: nextCategory, page: 1 })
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
    setSort('featured')
    setPage(1)
    syncUrl({ category: ALL_CATEGORIES, sellerId: '', q: '', sort: 'featured', page: 1 })
  }

  const primaryCategory = categoryNames[0]

  return (
    <VStack gap={8}>
      {/* Category Strip */}
      {categoryNames.length > 0 ? (
        <TabList value={activeCategory} onChange={handleCategoryChange} overflow="scroll" layout="hug">
          <Tab value={ALL_CATEGORIES} label="All" />
          {categoryNames.map((name) => (
            <Tab key={name} value={name} label={name} />
          ))}
        </TabList>
      ) : null}

      <ApiErrorBanner error={productsError ?? categoriesError} />

      {/* Hero Promo Carousel */}
      {showDiscoverySections ? (
        <Carousel
          aria-label="Featured marketplace highlights"
          gap={0}
          hasLoop
          hasSnap
          hasEdgeFade={false}
        >
          <div className="mercado-hero-slide">
            <VStack gap={3} maxWidth={620}>
              <Badge label="Multi-seller marketplace" variant="info" />
              <Heading level={1}>Everything you need, from verified sellers</Heading>
              <Text color="secondary">
                Compare listings across independent stores, add to one unified cart, and track
                every order to your doorstep.
              </Text>
              <HStack gap={3} wrap="wrap">
                <Button label="Browse catalog" variant="primary" href="#catalog" />
                {primaryCategory ? (
                  <Button
                    label={`Shop ${primaryCategory}`}
                    variant="secondary"
                    onClick={() => handleCategoryChange(primaryCategory)}
                  />
                ) : null}
              </HStack>
            </VStack>
          </div>

          <div className="mercado-hero-slide mercado-hero-slide--alt">
            <VStack gap={3} maxWidth={620}>
              <Badge label="Explore categories" variant="success" />
              <Heading level={1}>
                {primaryCategory
                  ? `Discover ${primaryCategory} and more`
                  : 'Curated categories across the store'}
              </Heading>
              <Text color="secondary">
                Filter instantly by category, sort by price, and jump straight to live stock
                availability on every product.
              </Text>
              <HStack gap={2} wrap="wrap">
                {categoryNames.slice(0, 4).map((name) => (
                  <Button
                    key={name}
                    label={name}
                    variant="secondary"
                    onClick={() => handleCategoryChange(name)}
                  />
                ))}
              </HStack>
            </VStack>
          </div>

          <div className="mercado-hero-slide mercado-hero-slide--seller">
            <VStack gap={3} maxWidth={620}>
              <Badge label="Sell on Mercado" variant="purple" />
              <Heading level={1}>Grow your store with built-in order tools</Heading>
              <Text color="secondary">
                List products, manage inventory, and fulfil customer orders from a dedicated Seller
                Portal.
              </Text>
              <HStack gap={3}>
                {session?.role === 'SELLER' ? (
                  <Button label="Open Seller Portal" variant="primary" href="/seller" />
                ) : (
                  <Button label="Become a seller" variant="primary" href="/become-seller" />
                )}
              </HStack>
            </VStack>
          </div>
        </Carousel>
      ) : null}

      {/* Category Showcase Carousels */}
      {showDiscoverySections && categoryShowcases.length > 0 ? (
        <VStack gap={6}>
          {categoryShowcases.map(([catName, items]) => (
            <section key={catName} aria-label={`${catName} highlights`}>
              <VStack gap={3}>
                <HStack justify="between" vAlign="center" gap={3}>
                  <Heading level={2}>{`Top in ${catName}`}</Heading>
                  <Button
                    label="View all"
                    variant="ghost"
                    size="sm"
                    icon={<Icon icon={ArrowRightIcon} />}
                    onClick={() => handleCategoryChange(catName)}
                  />
                </HStack>
                <Carousel aria-label={`${catName} products`} gap={4} hasSnap>
                  {items.slice(0, 10).map((product) => (
                    <div key={product.productId} className="mercado-carousel-card-slot">
                      <ProductCard product={product} />
                    </div>
                  ))}
                </Carousel>
              </VStack>
            </section>
          ))}
        </VStack>
      ) : null}

      {/* Main Catalog Grid */}
      <section id="catalog" aria-labelledby="catalog-heading">
        <VStack gap={4}>
          <HStack justify="between" vAlign="center" gap={4} wrap="wrap">
            <VStack gap={0}>
              <Heading level={2} id="catalog-heading">
                {hasActiveSearch
                  ? `Search results for "${urlQuery.trim()}"`
                  : filteredStoreName
                    ? `Products from ${filteredStoreName}`
                    : activeCategory === ALL_CATEGORIES
                      ? 'All products'
                      : activeCategory}
              </Heading>
              <Text type="supporting" color="secondary" aria-live="polite">
                {isLoading
                  ? 'Loading products…'
                  : `${visibleProducts.length} ${visibleProducts.length === 1 ? 'product' : 'products'}`}
              </Text>
            </VStack>

            {hasCatalog ? (
              <HStack gap={2} vAlign="center">
                {hasFilters ? (
                  <Button label="Clear filters" variant="ghost" size="sm" onClick={clearFilters} />
                ) : null}
                <Selector
                  label="Sort by"
                  isLabelHidden
                  options={SORT_OPTIONS}
                  value={sort}
                  onChange={handleSortChange}
                  width={200}
                />
              </HStack>
            ) : null}
          </HStack>

          {isLoading ? (
            <Grid columns={{ minWidth: 230 }} gap={5}>
              {Array.from({ length: 8 }, (_, index) => (
                <Skeleton key={index} height={320} />
              ))}
            </Grid>
          ) : pagedProducts.length > 0 ? (
            <VStack gap={5}>
              <Grid columns={{ minWidth: 230 }} gap={5}>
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
            <Card padding={8}>
              <EmptyState
                icon={<Icon icon={ShoppingBagIcon} size="lg" />}
                title={hasNoCatalog ? 'No products listed yet' : 'No products match your filters'}
                description={
                  productsError
                    ? 'Products will appear here once the Mercado API is reachable.'
                    : hasNoCatalog
                      ? 'Sellers are setting up their storefronts. Check back soon or refresh to see new arrivals.'
                      : 'Try clearing your search or choosing another category.'
                }
                actions={
                  hasFilters && !hasNoCatalog ? (
                    <Button label="Clear filters" variant="secondary" onClick={clearFilters} />
                  ) : session?.role === 'SELLER' ? (
                    <Button label="Add a product" variant="primary" href="/seller/products/new" />
                  ) : (
                    <Button
                      label="Refresh catalog"
                      variant="secondary"
                      clickAction={async () => {
                        await mutate()
                      }}
                    />
                  )
                }
              />
            </Card>
          )}
        </VStack>
      </section>

      {/* Marketplace Trust Strip */}
      <Grid columns={{ minWidth: 220 }} gap={4}>
        {TRUST_FEATURES.map((feature) => (
          <Card key={feature.title} padding={4}>
            <VStack gap={2}>
              <Icon icon={feature.icon} />
              <Text weight="semibold">{feature.title}</Text>
              <Text type="supporting" color="secondary">
                {feature.description}
              </Text>
            </VStack>
          </Card>
        ))}
      </Grid>

      {/* Seller Onboarding CTA */}
      {session?.role !== 'SELLER' && session?.role !== 'ADMIN' ? (
        <Card padding={6}>
          <HStack justify="between" vAlign="center" gap={4} wrap="wrap">
            <HStack gap={3} vAlign="center">
              <Icon icon={BuildingStorefrontIcon} size="lg" />
              <VStack gap={1}>
                <Heading level={3}>Want to sell on Mercado?</Heading>
                <Text type="supporting" color="secondary">
                  Create a seller account, verify your store, and start reaching shoppers today.
                </Text>
              </VStack>
            </HStack>
            <Button label="Start selling" variant="primary" href="/become-seller" />
          </HStack>
        </Card>
      ) : null}
    </VStack>
  )
}
