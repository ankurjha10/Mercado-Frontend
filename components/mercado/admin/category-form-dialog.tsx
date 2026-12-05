'use client'

import { useState, type FormEvent } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from '@/lib/api'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { Category } from '@/lib/types'

interface CategoryValues {
  categoryName: string
  categoryDescription: string
}

function validate(values: CategoryValues) {
  const errors: Partial<Record<keyof CategoryValues, string>> = {}
  if (values.categoryName.trim() === '') errors.categoryName = 'Enter a category name.'
  if (values.categoryDescription.trim() === '') errors.categoryDescription = 'Describe what belongs in this category.'
  return errors
}

export function CategoryFormDialog({
  isOpen,
  category,
  onClose,
}: {
  isOpen: boolean
  category: Category | null
  onClose: () => void
}) {
  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()} width={520} purpose="form">
      {isOpen ? (
        <CategoryForm key={category?.categoryId ?? 'new-category'} category={category} onClose={onClose} />
      ) : null}
    </Dialog>
  )
}

function CategoryForm({ category, onClose }: { category: Category | null; onClose: () => void }) {
  const { request } = useApiClient()
  const showToast = useToast()
  const [values, setValues] = useState<CategoryValues>({
    categoryName: category?.categoryName ?? '',
    categoryDescription: category?.categoryDescription ?? '',
  })
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const errors = hasAttemptedSubmit ? validate(values) : {}

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasAttemptedSubmit(true)
    setSaveError(null)
    if (Object.keys(validate(values)).length > 0) return

    const body = {
      categoryName: values.categoryName.trim(),
      categoryDescription: values.categoryDescription.trim(),
    }
    setIsSaving(true)
    try {
      if (category) {
        await request(`/api/categories/id/${encodeURIComponent(category.categoryId)}`, { method: 'PATCH', body })
      } else {
        await request('/api/categories', { method: 'POST', body })
      }
      await Promise.all([
        revalidateApi('/api/categories'),
        revalidateApi('/api/products'),
        revalidateApi('/api/seller/products'),
      ])
      showToast({ body: category ? 'Category updated.' : 'Category created.' })
      onClose()
    } catch (error) {
      setSaveError(describeApiError(error))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <VStack gap={5} padding={6}>
        <DialogHeader title={category ? 'Edit category' : 'New category'} onOpenChange={(open) => !open && onClose()} />
        {saveError ? <Banner status="error" title="We could not save the category" description={saveError} /> : null}
        <TextInput
          label="Category name"
          value={values.categoryName}
          onChange={(value) => setValues((current) => ({ ...current, categoryName: value }))}
          status={errors.categoryName ? { type: 'error', message: errors.categoryName } : undefined}
          isRequired
          width="fill"
        />
        <TextArea
          label="Description"
          value={values.categoryDescription}
          onChange={(value) => setValues((current) => ({ ...current, categoryDescription: value }))}
          status={errors.categoryDescription ? { type: 'error', message: errors.categoryDescription } : undefined}
          rows={3}
          isRequired
        />
        <HStack justify="end" gap={3}>
          <Button label="Cancel" variant="secondary" onClick={onClose} />
          <Button type="submit" label={category ? 'Save changes' : 'Create category'} variant="primary" isLoading={isSaving} />
        </HStack>
      </VStack>
    </form>
  )
}
