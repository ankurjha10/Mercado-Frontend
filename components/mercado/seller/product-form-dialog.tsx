'use client'

import { useRef, useState, type DragEvent, type FormEvent } from 'react'
import { PhotoIcon, TrashIcon } from '@heroicons/react/24/outline'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Divider } from '@astryxdesign/core/Divider'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { NumberInput } from '@astryxdesign/core/NumberInput'
import { Selector } from '@astryxdesign/core/Selector'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from '@/lib/api'
import { useCategories, useProduct } from '@/lib/queries'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { Category, ProductDetail, ProductImageItem } from '@/lib/types'
import { ApiErrorBanner } from '../api-error-banner'
import { ProductImage } from '../product-image'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

interface ProductFormValues {
  productName: string
  productDescription: string
  productPrice: number | null
  productStock: number | null
  categoryId: string
}

type ProductFormErrors = Partial<Record<keyof ProductFormValues, string>>

function validate(values: ProductFormValues): ProductFormErrors {
  const errors: ProductFormErrors = {}
  if (values.productName.trim() === '') errors.productName = 'Enter a product name.'
  if (values.productDescription.trim() === '') errors.productDescription = 'Describe the product.'
  if (values.productPrice === null || values.productPrice <= 0) {
    errors.productPrice = 'Enter a price greater than zero.'
  }
  if (values.productStock === null || !Number.isInteger(values.productStock) || values.productStock < 0) {
    errors.productStock = 'Enter a whole number of zero or more.'
  }
  if (values.categoryId === '') errors.categoryId = 'Choose a category.'
  return errors
}

export function ProductFormDialog({
  isOpen,
  productId,
  onClose,
}: {
  isOpen: boolean
  productId: string | null
  onClose: () => void
}) {
  const { data: categories, error: categoriesError, isLoading: isLoadingCategories } = useCategories()
  const { data: product, error: productError, isLoading: isLoadingProduct } = useProduct(
    isOpen ? productId : null,
  )
  const isEditing = productId !== null
  const error = categoriesError ?? productError
  const isLoading = isLoadingCategories || (isEditing && isLoadingProduct)

  return (
    <Dialog isOpen={isOpen} onOpenChange={(open) => !open && onClose()} width={680} purpose="form" maxHeight="100%">
      <VStack gap={5} padding={6}>
        <DialogHeader
          title={isEditing ? 'Edit product' : 'Add a product'}
          subtitle={isEditing ? undefined : 'New products appear to shoppers once your store is verified.'}
          onOpenChange={(open) => !open && onClose()}
        />
        <ApiErrorBanner error={error} hideNotFound={false} />
        {isLoading ? (
          <Skeleton height={360} />
        ) : categoriesError || !categories ? (
          <EmptyState
            title="Categories unavailable"
            description="Could not load categories needed to save a product."
            actions={<Button label="Close" variant="secondary" onClick={onClose} />}
            isCompact
          />
        ) : isEditing && !product ? (
          <EmptyState
            title="Product not found"
            description="This product could not be loaded for editing."
            actions={<Button label="Close" variant="secondary" onClick={onClose} />}
            isCompact
          />
        ) : (
          <ProductForm
            key={productId ?? 'new-product'}
            productId={productId}
            initialProduct={product}
            categories={categories}
            onClose={onClose}
          />
        )}
      </VStack>
    </Dialog>
  )
}

function ProductForm({
  productId,
  initialProduct,
  categories,
  onClose,
}: {
  productId: string | null
  initialProduct: ProductDetail | undefined
  categories: Category[]
  onClose: () => void
}) {
  const { request } = useApiClient()
  const showToast = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [values, setValues] = useState<ProductFormValues>(() => ({
    productName: initialProduct?.productName ?? '',
    productDescription: initialProduct?.productDescription ?? '',
    productPrice: initialProduct?.productPrice ?? null,
    productStock: initialProduct?.productStock ?? null,
    categoryId:
      initialProduct?.categoryId ??
      categories.find((category) => category.categoryName === initialProduct?.categoryName)
        ?.categoryId ??
      '',
  }))
  const [existingImages, setExistingImages] = useState<ProductImageItem[]>(
    () => initialProduct?.images ?? [],
  )
  const [stagedFiles, setStagedFiles] = useState<File[]>([])
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const errors = hasAttemptedSubmit ? validate(values) : {}

  function update<K extends keyof ProductFormValues>(field: K) {
    return (value: ProductFormValues[K]) => setValues((current) => ({ ...current, [field]: value }))
  }

  function statusFor(field: keyof ProductFormValues) {
    const message = errors[field]
    return message ? { type: 'error' as const, message } : undefined
  }

  function validateFiles(files: File[]) {
    const valid: File[] = []
    for (const file of files) {
      if (!file.type.startsWith('image/')) {
        showToast({ body: `${file.name}: Choose an image file (JPG, PNG, or WebP).`, type: 'error' })
        continue
      }
      if (file.size > MAX_IMAGE_BYTES) {
        showToast({ body: `${file.name}: Images must be 5 MB or smaller.`, type: 'error' })
        continue
      }
      valid.push(file)
    }
    return valid
  }

  async function uploadFilesToProduct(targetProductId: string, files: File[]) {
    if (files.length === 0) return []
    const body = new FormData()
    for (const file of files) {
      body.append('files', file)
    }
    return request<ProductImageItem[]>(
      `/api/products/${encodeURIComponent(targetProductId)}/images`,
      { method: 'POST', body },
    )
  }

  async function handlePickedFiles(fileList: FileList | null) {
    if (!fileList || fileList.length === 0) return
    const valid = validateFiles(Array.from(fileList))
    if (valid.length === 0) return

    if (productId) {
      setIsUploading(true)
      try {
        const uploaded = await uploadFilesToProduct(productId, valid)
        setExistingImages((current) => [...current, ...uploaded])
        await Promise.all([
          revalidateApi(`/api/products/id/${encodeURIComponent(productId)}`),
          revalidateApi('/api/products'),
          revalidateApi('/api/seller/products'),
        ])
        showToast({
          body: uploaded.length === 1 ? 'Image uploaded.' : `${uploaded.length} images uploaded.`,
        })
      } catch (error) {
        showToast({ body: describeApiError(error), type: 'error' })
      } finally {
        setIsUploading(false)
      }
    } else {
      setStagedFiles((current) => [...current, ...valid])
    }
  }

  async function deleteExistingImage(imageId: string) {
    if (!productId) return
    try {
      await request(
        `/api/products/${encodeURIComponent(productId)}/images/${encodeURIComponent(imageId)}`,
        { method: 'DELETE' },
      )
      setExistingImages((current) => current.filter((img) => img.id !== imageId))
      await Promise.all([
        revalidateApi(`/api/products/id/${encodeURIComponent(productId)}`),
        revalidateApi('/api/products'),
        revalidateApi('/api/seller/products'),
      ])
      showToast({ body: 'Image removed.' })
    } catch (error) {
      showToast({ body: describeApiError(error), type: 'error' })
    }
  }

  function handleDrop(event: DragEvent<HTMLButtonElement>) {
    event.preventDefault()
    setIsDragging(false)
    void handlePickedFiles(event.dataTransfer.files)
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasAttemptedSubmit(true)
    setSaveError(null)
    if (Object.keys(validate(values)).length > 0) return

    const body = {
      productName: values.productName.trim(),
      productDescription: values.productDescription.trim(),
      productPrice: values.productPrice,
      productStock: values.productStock,
      categoryId: values.categoryId,
    }

    setIsSaving(true)
    try {
      if (productId) {
        await request(`/api/products/id/${encodeURIComponent(productId)}`, { method: 'PATCH', body })
      } else {
        const created = await request<ProductDetail>('/api/products/add-product', {
          method: 'POST',
          body,
        })
        if (stagedFiles.length > 0 && created?.productId) {
          await uploadFilesToProduct(created.productId, stagedFiles)
        }
      }
      await Promise.all([revalidateApi('/api/products'), revalidateApi('/api/seller/products')])
      showToast({ body: productId ? 'Product updated.' : 'Product added to the catalog.' })
      onClose()
    } catch (error) {
      setSaveError(describeApiError(error))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <VStack gap={5}>
        {saveError ? (
          <Banner status="error" title="We could not save this product" description={saveError} />
        ) : null}

        <TextInput
          label="Product name"
          value={values.productName}
          onChange={update('productName')}
          status={statusFor('productName')}
          isRequired
          width="fill"
        />
        <TextArea
          label="Description"
          value={values.productDescription}
          onChange={update('productDescription')}
          status={statusFor('productDescription')}
          rows={4}
          isRequired
        />

        <Grid columns={{ minWidth: 200 }} gap={4}>
          <NumberInput
            label="Price (INR)"
            value={values.productPrice}
            onChange={update('productPrice')}
            min={0.01}
            step={0.01}
            status={statusFor('productPrice')}
            isRequired
            width="fill"
          />
          <NumberInput
            label="Stock"
            value={values.productStock}
            onChange={update('productStock')}
            min={0}
            isIntegerOnly
            status={statusFor('productStock')}
            isRequired
            width="fill"
          />
        </Grid>

        <Selector
          label="Category"
          options={categories.map((category) => ({ value: category.categoryId, label: category.categoryName }))}
          value={values.categoryId}
          onChange={update('categoryId')}
          status={statusFor('categoryId')}
          width="fill"
        />

        <Divider />

        <VStack gap={3}>
          <Text weight="semibold">Product images</Text>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            multiple
            hidden
            onChange={(event) => {
              void handlePickedFiles(event.target.files)
              event.target.value = ''
            }}
          />
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            onDragOver={(event) => {
              event.preventDefault()
              setIsDragging(true)
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            disabled={isUploading}
            aria-busy={isUploading}
            style={{
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 'var(--spacing-3)',
              padding: 'var(--spacing-5)',
              borderRadius: 'var(--radius-container)',
              border: `1px dashed ${isDragging ? 'var(--color-border-emphasized)' : 'var(--color-border)'}`,
              background: 'var(--color-background-muted)',
              color: 'var(--color-text-secondary)',
              cursor: isUploading ? 'progress' : 'pointer',
              font: 'inherit',
              width: '100%',
            }}
          >
            <Icon icon={PhotoIcon} />
            <span>
              {isUploading
                ? 'Uploading images…'
                : 'Drop images here, or click to choose files (up to 5 MB each)'}
            </span>
          </button>

          {existingImages.length > 0 ? (
            <HStack gap={3} wrap="wrap">
              {existingImages.map((img) => (
                <VStack key={img.id} gap={1} hAlign="center">
                  <ProductImage src={img.imageUrl} alt="Product image" size={96} />
                  <Button
                    label="Remove"
                    variant="ghost"
                    size="sm"
                    icon={<Icon icon={TrashIcon} />}
                    clickAction={() => deleteExistingImage(img.id)}
                  />
                </VStack>
              ))}
            </HStack>
          ) : null}

          {stagedFiles.length > 0 ? (
            <VStack gap={2}>
              <Text type="supporting" color="secondary">
                {`${stagedFiles.length} ${stagedFiles.length === 1 ? 'image' : 'images'} ready to upload on save:`}
              </Text>
              {stagedFiles.map((file, index) => (
                <HStack key={`${file.name}-${index}`} justify="between" vAlign="center" gap={2}>
                  <Text type="supporting" maxLines={1}>
                    {file.name}
                  </Text>
                  <IconButton
                    label={`Remove ${file.name}`}
                    variant="ghost"
                    size="sm"
                    icon={<Icon icon={TrashIcon} />}
                    onClick={() =>
                      setStagedFiles((current) => current.filter((_, i) => i !== index))
                    }
                  />
                </HStack>
              ))}
            </VStack>
          ) : null}
        </VStack>

        <HStack justify="end" gap={3}>
          <Button label="Cancel" variant="secondary" onClick={onClose} />
          <Button type="submit" label={productId ? 'Save changes' : 'Add product'} variant="primary" isLoading={isSaving} />
        </HStack>
      </VStack>
    </form>
  )
}
