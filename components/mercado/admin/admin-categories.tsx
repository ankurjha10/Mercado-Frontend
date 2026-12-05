'use client'

import { useMemo, useState } from 'react'
import { PencilSquareIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Icon } from '@astryxdesign/core/Icon'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional, type TableColumn } from '@astryxdesign/core/Table'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from '@/lib/api'
import { useCategories } from '@/lib/queries'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { Category } from '@/lib/types'
import { ApiErrorBanner } from '../api-error-banner'
import { PageHeading } from '../page-heading'
import { CategoryFormDialog } from './category-form-dialog'

type CategoryRow = Category & Record<string, unknown>

export function AdminCategories() {
  const { data: categories, error, isLoading } = useCategories()
  const { request } = useApiClient()
  const showToast = useToast()
  const [formState, setFormState] = useState<{ isOpen: boolean; category: Category | null }>({
    isOpen: false,
    category: null,
  })
  const [deleteTarget, setDeleteTarget] = useState<Category | null>(null)
  const [isDeleting, setIsDeleting] = useState(false)

  const rows = useMemo<CategoryRow[]>(() => (categories ?? []).map((category) => ({ ...category })), [categories])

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
            {item.categoryDescription}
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
        {isLoading ? (
          <Skeleton height={240} />
        ) : rows.length === 0 ? (
          <EmptyState title="No categories yet" description="Create a category so sellers can file products under it." />
        ) : (
          <Table<CategoryRow> idKey="categoryId" columns={columns} data={rows} />
        )}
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
        isActionLoading={isDeleting}
        onAction={deleteCategory}
      />
    </VStack>
  )
}
