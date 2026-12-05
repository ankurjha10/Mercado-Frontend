'use client'

import { useEffect, useMemo, useRef, useState, type DragEvent, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import {
  ArrowLeft,
  CheckCircle2,
  ImagePlus,
  Layers,
  Minus,
  Package,
  Plus,
  Tag,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { Button as AstryxButton } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { useToast } from '@astryxdesign/core/Toast'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { RichTextEditor } from '@/components/ui/rich-text-editor'
import { describeApiError } from '@/lib/api'
import { formatPrice, getStockStatus } from '@/lib/format'
import { useCategories, useProduct } from '@/lib/queries'
import { stripHtmlText } from '@/lib/rich-text'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { Category, ProductDetail, ProductImageItem } from '@/lib/types'
import { cn } from '@/lib/utils'
import { ApiErrorBanner } from '../api-error-banner'

const MAX_IMAGE_BYTES = 5 * 1024 * 1024

interface StagedImage {
  file: File
  previewUrl: string
}

interface ProductFormState {
  productName: string
  productDescription: string
  priceText: string
  stockText: string
  categoryId: string
}

type ProductFormErrors = Partial<Record<keyof ProductFormState, string>>

function parseCommaDecimal(raw: string): number | null {
  const cleaned = raw.replace(/[,\s]/g, '').trim()
  if (cleaned === '' || !/^\d+(\.\d+)?$/.test(cleaned)) return null
  const num = Number(cleaned)
  return Number.isFinite(num) ? num : null
}

function parseCommaInteger(raw: string): number | null {
  const cleaned = raw.replace(/[,\s]/g, '').trim()
  if (cleaned === '' || !/^\d+$/.test(cleaned)) return null
  const num = Number(cleaned)
  return Number.isSafeInteger(num) ? num : null
}

function formatIndianGrouping(value: number, maximumFractionDigits: number): string {
  return new Intl.NumberFormat('en-IN', { maximumFractionDigits }).format(value)
}

function validate(state: ProductFormState): ProductFormErrors {
  const errors: ProductFormErrors = {}
  if (state.productName.trim() === '') errors.productName = 'Enter a product name.'
  if (stripHtmlText(state.productDescription) === '') {
    errors.productDescription = 'Describe the product.'
  }

  const price = parseCommaDecimal(state.priceText)
  if (price === null || price <= 0) {
    errors.priceText = 'Enter a valid price greater than zero (e.g. 1,499).'
  }

  const stock = parseCommaInteger(state.stockText)
  if (stock === null || stock < 0) {
    errors.stockText = 'Enter a whole stock count of zero or more.'
  }

  if (state.categoryId === '') errors.categoryId = 'Choose a category.'
  return errors
}

export function ProductWorkspaceForm({ productId }: { productId: string | null }) {
  const { data: categories, error: categoriesError, isLoading: isLoadingCategories } = useCategories()
  const { data: product, error: productError, isLoading: isLoadingProduct } = useProduct(productId)
  const isEditing = productId !== null
  const error = categoriesError ?? productError
  const isLoading = isLoadingCategories || (isEditing && isLoadingProduct)

  return (
    <div className="w-full space-y-6">
      <ApiErrorBanner error={error} hideNotFound={false} />
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton height={56} />
          <Skeleton height={420} />
        </div>
      ) : categoriesError || !categories ? (
        <EmptyState
          title="Categories unavailable"
          description="Could not load categories needed to save a product."
          actions={<AstryxButton label="Back to products" variant="secondary" href="/seller/products" />}
        />
      ) : isEditing && !product ? (
        <EmptyState
          title="Product not found"
          description="This product could not be loaded for editing."
          actions={<AstryxButton label="Back to products" variant="secondary" href="/seller/products" />}
        />
      ) : (
        <WorkspaceFormInner
          key={productId ?? 'new-product'}
          productId={productId}
          initialProduct={product}
          categories={categories}
        />
      )}
    </div>
  )
}

function WorkspaceFormInner({
  productId,
  initialProduct,
  categories,
}: {
  productId: string | null
  initialProduct: ProductDetail | undefined
  categories: Category[]
}) {
  const router = useRouter()
  const { request } = useApiClient()
  const showToast = useToast()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const isEditing = productId !== null

  const [values, setValues] = useState<ProductFormState>(() => ({
    productName: initialProduct?.productName ?? '',
    productDescription: initialProduct?.productDescription ?? '',
    priceText:
      initialProduct?.productPrice != null
        ? formatIndianGrouping(initialProduct.productPrice, 2)
        : '',
    stockText:
      initialProduct?.productStock != null
        ? formatIndianGrouping(initialProduct.productStock, 0)
        : '',
    categoryId:
      initialProduct?.categoryId ??
      categories.find((category) => category.categoryName === initialProduct?.categoryName)
        ?.categoryId ??
      '',
  }))

  const [existingImages, setExistingImages] = useState<ProductImageItem[]>(
    () => initialProduct?.images ?? [],
  )
  const [stagedImages, setStagedImages] = useState<StagedImage[]>([])
  const stagedRef = useRef<StagedImage[]>([])
  stagedRef.current = stagedImages

  useEffect(() => {
    return () => {
      for (const entry of stagedRef.current) {
        URL.revokeObjectURL(entry.previewUrl)
      }
    }
  }, [])

  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [isUploading, setIsUploading] = useState(false)
  const [isDragging, setIsDragging] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const errors = useMemo(
    () => (hasAttemptedSubmit ? validate(values) : {}),
    [hasAttemptedSubmit, values],
  )

  const parsedPrice = parseCommaDecimal(values.priceText)
  const parsedStock = parseCommaInteger(values.stockText)
  const selectedCategoryName =
    categories.find((cat) => cat.categoryId === values.categoryId)?.categoryName ?? 'Uncategorized'
  const totalImagesCount = existingImages.length + stagedImages.length

  function updateField<K extends keyof ProductFormState>(field: K, value: ProductFormState[K]) {
    setValues((current) => ({ ...current, [field]: value }))
  }

  function stepStock(delta: number) {
    const current = parsedStock ?? 0
    const next = Math.max(0, current + delta)
    updateField('stockText', formatIndianGrouping(next, 0))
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
      const additions = valid.map((file) => ({
        file,
        previewUrl: URL.createObjectURL(file),
      }))
      setStagedImages((current) => [...current, ...additions])
    }
  }

  function removeStagedImage(index: number) {
    setStagedImages((current) => {
      const target = current[index]
      if (target) URL.revokeObjectURL(target.previewUrl)
      return current.filter((_, i) => i !== index)
    })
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

    const productPrice = parseCommaDecimal(values.priceText)
    const productStock = parseCommaInteger(values.stockText)
    if (productPrice === null || productStock === null) return

    const body = {
      productName: values.productName.trim(),
      productDescription: values.productDescription.trim(),
      productPrice,
      productStock,
      categoryId: values.categoryId,
    }

    setIsSaving(true)
    try {
      if (productId) {
        await request(`/api/products/id/${encodeURIComponent(productId)}`, {
          method: 'PATCH',
          body,
        })
      } else {
        const created = await request<ProductDetail>('/api/products/add-product', {
          method: 'POST',
          body,
        })
        if (stagedImages.length > 0 && created?.productId) {
          await uploadFilesToProduct(
            created.productId,
            stagedImages.map((entry) => entry.file),
          )
        }
      }
      await Promise.all([revalidateApi('/api/products'), revalidateApi('/api/seller/products')])
      showToast({ body: isEditing ? 'Product updated.' : 'Product added to the catalog.' })
      router.push('/seller/products')
    } catch (error) {
      setSaveError(describeApiError(error))
    } finally {
      setIsSaving(false)
    }
  }

  const stockStatus = parsedStock !== null ? getStockStatus(parsedStock) : null

  return (
    <form onSubmit={handleSubmit} noValidate className="w-full space-y-6">
      {/* Top Workspace Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between border-b border-border pb-5">
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Link
              href="/seller/products"
              className="inline-flex items-center gap-1.5 font-medium text-muted-foreground hover:text-foreground transition-colors"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Products
            </Link>
            <span>/</span>
            <span className="text-foreground font-medium">
              {isEditing ? 'Edit product' : 'Add new product'}
            </span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            {isEditing ? 'Edit product' : 'Add a new product'}
          </h1>
          <p className="text-sm text-muted-foreground">
            {isEditing
              ? 'Update product pricing, inventory, category, and media.'
              : 'Fill out the product details below. New listings go live once your store is verified.'}
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Button variant="outline" asChild disabled={isSaving}>
            <Link href="/seller/products">Discard</Link>
          </Button>
          <Button type="submit" disabled={isSaving || isUploading}>
            {isSaving
              ? isEditing
                ? 'Saving...'
                : 'Publishing...'
              : isEditing
                ? 'Save changes'
                : 'Publish product'}
          </Button>
        </div>
      </div>

      {saveError ? (
        <div
          role="alert"
          className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-destructive"
        >
          {saveError}
        </div>
      ) : null}

      {/* Full-Tab 2-Column Workspace */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
        {/* Main Column */}
        <div className="xl:col-span-2 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Product details</CardTitle>
              <CardDescription>
                Give your listing a clear title and helpful description for shoppers.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="product-name">Product name</Label>
                <Input
                  id="product-name"
                  type="text"
                  placeholder="e.g. Sony WH-1000XM5 Wireless Headphones"
                  value={values.productName}
                  onChange={(e) => updateField('productName', e.target.value)}
                  disabled={isSaving}
                  className={cn(errors.productName && 'border-destructive focus-visible:ring-destructive')}
                />
                {errors.productName ? (
                  <p className="text-xs text-destructive">{errors.productName}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="product-description">Description</Label>
                  <span className="text-xs text-muted-foreground">
                    {stripHtmlText(values.productDescription).length} chars
                  </span>
                </div>
                <RichTextEditor
                  id="product-description"
                  value={values.productDescription}
                  onChange={(html) => updateField('productDescription', html)}
                  disabled={isSaving}
                  hasError={Boolean(errors.productDescription)}
                />
                {errors.productDescription ? (
                  <p className="text-xs text-destructive">{errors.productDescription}</p>
                ) : null}
              </div>
            </CardContent>
          </Card>

          {/* Media Upload Card */}
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Product media</CardTitle>
              <CardDescription>
                Upload crisp product photos (JPG, PNG, or WebP, max 5 MB each). The first image appears as the storefront cover.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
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
                disabled={isUploading || isSaving}
                className={cn(
                  'w-full flex flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed px-6 py-8 text-center transition-colors cursor-pointer',
                  isDragging
                    ? 'border-primary bg-primary/5'
                    : 'border-border bg-muted/40 hover:bg-muted/70',
                  (isUploading || isSaving) && 'opacity-60 cursor-progress',
                )}
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-full bg-background border border-border shadow-xs">
                  <UploadCloud className="h-5 w-5 text-muted-foreground" />
                </span>
                <div className="space-y-0.5">
                  <p className="text-sm font-medium text-foreground">
                    {isUploading ? 'Uploading images...' : 'Drop images here, or click to browse'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    Supports multiple files at once · Up to 5 MB per image
                  </p>
                </div>
              </button>

              {existingImages.length > 0 || stagedImages.length > 0 ? (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
                  {existingImages.map((img, index) => (
                    <div
                      key={img.id}
                      className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={img.imageUrl}
                        alt={`Product photo ${index + 1}`}
                        className="h-full w-full object-cover"
                      />
                      {index === 0 ? (
                        <span className="absolute left-2 top-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-medium text-white">
                          Cover
                        </span>
                      ) : null}
                      <button
                        type="button"
                        onClick={() => deleteExistingImage(img.id)}
                        aria-label={`Remove image ${index + 1}`}
                        className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-md bg-black/75 text-white opacity-90 hover:bg-destructive transition-colors cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}

                  {stagedImages.map((entry, index) => {
                    const displayIndex = existingImages.length + index
                    return (
                      <div
                        key={`${entry.file.name}-${index}`}
                        className="group relative aspect-square overflow-hidden rounded-lg border border-border bg-muted"
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={entry.previewUrl}
                          alt={entry.file.name}
                          className="h-full w-full object-cover"
                        />
                        {displayIndex === 0 ? (
                          <span className="absolute left-2 top-2 rounded-md bg-black/75 px-2 py-0.5 text-[10px] font-medium text-white">
                            Cover
                          </span>
                        ) : (
                          <span className="absolute left-2 top-2 rounded-md bg-primary/85 px-2 py-0.5 text-[10px] font-medium text-primary-foreground">
                            Ready
                          </span>
                        )}
                        <button
                          type="button"
                          onClick={() => removeStagedImage(index)}
                          aria-label={`Remove ${entry.file.name}`}
                          className="absolute right-2 top-2 flex h-7 w-7 items-center justify-center rounded-md bg-black/75 text-white opacity-90 hover:bg-destructive transition-colors cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    )
                  })}

                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading || isSaving}
                    className="flex aspect-square flex-col items-center justify-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/30 text-xs text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors cursor-pointer"
                  >
                    <ImagePlus className="h-5 w-5" />
                    <span>Add more</span>
                  </button>
                </div>
              ) : null}
            </CardContent>
          </Card>
        </div>

        {/* Right Sidebar Column */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Pricing &amp; stock</CardTitle>
              <CardDescription>
                Comma-grouped amounts like 1,499 or 1,20,000 work seamlessly.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="product-price">Price (INR)</Label>
                <div className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm font-medium text-muted-foreground">
                    ₹
                  </span>
                  <Input
                    id="product-price"
                    type="text"
                    inputMode="decimal"
                    placeholder="1,499.00"
                    value={values.priceText}
                    onChange={(e) => updateField('priceText', e.target.value)}
                    onBlur={() => {
                      const num = parseCommaDecimal(values.priceText)
                      if (num !== null && num > 0) {
                        updateField('priceText', formatIndianGrouping(num, 2))
                      }
                    }}
                    disabled={isSaving}
                    className={cn(
                      'pl-7 tabular-nums',
                      errors.priceText && 'border-destructive focus-visible:ring-destructive',
                    )}
                  />
                </div>
                {parsedPrice !== null && parsedPrice > 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Display price: <span className="font-medium text-foreground">{formatPrice(parsedPrice)}</span>
                  </p>
                ) : null}
                {errors.priceText ? (
                  <p className="text-xs text-destructive">{errors.priceText}</p>
                ) : null}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="product-stock">Available stock</Label>
                  {stockStatus ? (
                    <span
                      className={cn(
                        'rounded-full px-2 py-0.5 text-[11px] font-medium',
                        stockStatus === 'In Stock'
                          ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400'
                          : stockStatus === 'Low Stock'
                            ? 'bg-amber-500/15 text-amber-600 dark:text-amber-400'
                            : 'bg-destructive/15 text-destructive',
                      )}
                    >
                      {stockStatus}
                    </span>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => stepStock(-1)}
                    disabled={isSaving || (parsedStock ?? 0) <= 0}
                    aria-label="Decrease stock"
                    className="shrink-0"
                  >
                    <Minus className="h-4 w-4" />
                  </Button>
                  <Input
                    id="product-stock"
                    type="text"
                    inputMode="numeric"
                    placeholder="25"
                    value={values.stockText}
                    onChange={(e) => updateField('stockText', e.target.value)}
                    onBlur={() => {
                      const num = parseCommaInteger(values.stockText)
                      if (num !== null && num >= 0) {
                        updateField('stockText', formatIndianGrouping(num, 0))
                      }
                    }}
                    disabled={isSaving}
                    className={cn(
                      'text-center tabular-nums',
                      errors.stockText && 'border-destructive focus-visible:ring-destructive',
                    )}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    onClick={() => stepStock(1)}
                    disabled={isSaving}
                    aria-label="Increase stock"
                    className="shrink-0"
                  >
                    <Plus className="h-4 w-4" />
                  </Button>
                </div>
                {errors.stockText ? (
                  <p className="text-xs text-destructive">{errors.stockText}</p>
                ) : null}
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Organization</CardTitle>
              <CardDescription>Choose where shoppers will find this item.</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="product-category">Category</Label>
                <select
                  id="product-category"
                  value={values.categoryId}
                  onChange={(e) => updateField('categoryId', e.target.value)}
                  disabled={isSaving}
                  className={cn(
                    'flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50',
                    errors.categoryId && 'border-destructive focus-visible:ring-destructive',
                  )}
                >
                  <option value="">Select a category...</option>
                  {categories.map((category) => (
                    <option key={category.categoryId} value={category.categoryId}>
                      {category.categoryName}
                    </option>
                  ))}
                </select>
                {errors.categoryId ? (
                  <p className="text-xs text-destructive">{errors.categoryId}</p>
                ) : null}
              </div>
            </CardContent>
          </Card>

          {/* Listing Summary Card */}
          <Card className="bg-muted/30">
            <CardHeader className="pb-3">
              <CardTitle className="text-base">Listing summary</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5 text-sm">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Package className="h-3.5 w-3.5" />
                  Title
                </span>
                <span className="truncate font-medium text-foreground max-w-[180px]">
                  {values.productName.trim() || 'Untitled product'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Layers className="h-3.5 w-3.5" />
                  Category
                </span>
                <span className="font-medium text-foreground">{selectedCategoryName}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <Tag className="h-3.5 w-3.5" />
                  Price
                </span>
                <span className="font-medium text-foreground tabular-nums">
                  {parsedPrice !== null && parsedPrice > 0 ? formatPrice(parsedPrice) : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  Photos
                </span>
                <span className="font-medium text-foreground">
                  {totalImagesCount} {totalImagesCount === 1 ? 'image' : 'images'}
                </span>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </form>
  )
}
