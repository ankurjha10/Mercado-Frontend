'use client'

import { useMemo, useState } from 'react'
import { MagnifyingGlassIcon, PencilSquareIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Icon } from '@astryxdesign/core/Icon'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Pagination } from '@astryxdesign/core/Pagination'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from '@/lib/api'
import { useCategories } from '@/lib/queries'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { Category } from '@/lib/types'
import { ApiErrorBanner } from '../api-error-banner'
import { PageHeading } from '../page-heading'
import { CategoryFormDialog } from './category-form-dialog'

type CategoryRow = Category & Record<string, unknown>

const PAGE_SIZE = 15

export function AdminCategories() {
  const { data: categories, error, isLoading } = useCategories()
  const { request } = useApiClient()
  const showToast = useToast()
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [formState, setFormState] = useState<{ isOpen: boolean; category: Category | null }>({
    isOpen: false,
    category: null,
  })
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const rows = useMemo<CategoryRow[]>(() => {
    const needle = query.trim().toLowerCase()
    return (categories ?? [])
      .filter(
        (category) =>
          needle === '' ||
          (category.categoryName ?? '').toLowerCase().includes(needle) ||
          (category.categoryDescription ?? '').toLowerCase().includes(needle),
      )
      .map((category) => ({ ...category }))
  }, [categories, query])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return rows.slice(start, start + PAGE_SIZE)
  }, [rows, currentPage])

  const columns = useMemo<TableColumn<CategoryRow>[]>(
    () => [
      {
        key: 'name',
        header: 'Category',
        width: proportional(1, { minWidth: 160 }),
        renderCell: (item) => (
          <Text weight="semibold" maxLines={1}>
            {item.categoryName}
          </Text>
        ),
      },
      {
        key: 'description',
        header: 'Description',
        width: proportional(2.5, { minWidth: 220 }),
        renderCell: (item) => (
          <Text type="supporting" color="secondary" maxLines={2}>
            {item.categoryDescription || '—'}
          </Text>
        ),
      },
      {
        key: 'actions',
        header: '',
        width: pixel(170),
        align: 'end',
        renderCell: (item) => (
          <HStack gap={2} justify="end">
            <Button
              label="Edit"
              variant="secondary"
              size="sm"
              icon={<Icon icon={PencilSquareIcon} />}
              onClick={() => setFormState({ isOpen: true, category: item })}
            />
            <Button
              label={`Delete ${item.categoryName}`}
              variant="ghost"
              size="sm"
              isIconOnly
              icon={<Icon icon={TrashIcon} />}
              onClick={() => setDeleteTarget(item)}
            />
          </HStack>
        ),
      },
    ],
    [],
  )

  async function deleteCategory() {
    if (!deleteTarget) return
    setIsDeleting(true)
    try {
      await request(`/api/categories/id/${encodeURIComponent(deleteTarget.categoryId)}`, { method: 'DELETE' })
      await Promise.all([
        revalidateApi('/api/categories'),
        revalidateApi('/api/products'),
        revalidateApi('/api/seller/products'),
      ])
      showToast({ body: `${deleteTarget.categoryName} was deleted.` })
      setDeleteTarget(null)
    } catch (error) {
      showToast({ body: describeApiError(error), type: 'error' })
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <VStack gap={6}>
      <PageHeading
        title="Categories"
        description="Organise the catalog so shoppers can filter products quickly."
        actions={
          <Button
            label="New category"
            variant="primary"
            icon={<Icon icon={PlusIcon} />}
            onClick={() => setFormState({ isOpen: true, category: null })}
          />
        }
      />

      <ApiErrorBanner error={error} />

      <Card padding={5}>
        <VStack gap={4}>
          <HStack justify="between" vAlign="center" gap={3} wrap="wrap">
            <TextInput
              label="Search categories"
              isLabelHidden
              placeholder="Search by name or description"
              startIcon={MagnifyingGlassIcon}
              value={query}
              onChange={(value) => {
                setQuery(value)
                setPage(1)
              }}
              hasClear
              width={320}
            />
            <Text type="supporting" color="secondary">
              {isLoading ? 'Loading…' : `${rows.length} ${rows.length === 1 ? 'category' : 'categories'}`}
            </Text>
          </HStack>

          {isLoading ? (
            <Skeleton height={240} />
          ) : rows.length === 0 ? (
            <EmptyState
              title={categories?.length ? 'No categories match' : 'No categories yet'}
              description={
                categories?.length
                  ? 'Try another search term.'
                  : 'Create a category so sellers can file products under it.'
              }
            />
          ) : (
            <VStack gap={4}>
              <Table<CategoryRow> idKey="categoryId" columns={columns} data={pagedRows} />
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

      <CategoryFormDialog
        isOpen={formState.isOpen}
        category={formState.category}
        onClose={() => setFormState((current) => ({ ...current, isOpen: false }))}
      />

      <AlertDialog
        isOpen={deleteTarget !== null}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title="Delete this category?"
        description={`${deleteTarget?.categoryName ?? 'This category'} will be removed. Products in it may need a new category.`}
        cancelLabel="Keep category"
        actionLabel="Delete category"
        actionVariant="destructive"
        isActionLoading={isDeleting}
        onAction={deleteCategory}
      />
    </VStack>
  )
}
