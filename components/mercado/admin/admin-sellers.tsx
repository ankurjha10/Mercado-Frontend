'use client'

import { useMemo, useState } from 'react'
import { usePathname, useRouter, useSearchParams } from 'next/navigation'
import { Avatar } from '@astryxdesign/core/Avatar'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Badge } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Divider } from '@astryxdesign/core/Divider'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { Pagination } from '@astryxdesign/core/Pagination'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional, type TableColumn } from '@astryxdesign/core/Table'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from '@/lib/api'
import { useAdminSeller, useAdminSellers } from '@/lib/queries'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { AdminSeller } from '@/lib/types'
import { ApiErrorBanner } from '../api-error-banner'
import { PageHeading } from '../page-heading'

type SellerFilter = 'all' | 'pending' | 'verified'
type SellerRow = AdminSeller & Record<string, unknown>

const PAGE_SIZE = 15

const FILTER_LABELS: Record<SellerFilter, string> = {
  all: 'All',
  pending: 'Pending verification',
  verified: 'Verified',
}

function matchesSearch(seller: AdminSeller, needle: string) {
  if (needle === '') return true
  return [seller.storeName, seller.ownerName, seller.ownerEmail, seller.gstNumber].some((value) =>
    (value ?? '').toLowerCase().includes(needle),
  )
}

export function AdminSellers() {
  const router = useRouter()
  const pathname = usePathname()
  const searchParams = useSearchParams()
  const urlSellerId = searchParams.get('sellerId')

  const { data: sellers, error, isLoading } = useAdminSellers()
  const [filter, setFilter] = useState<SellerFilter>('all')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [manualSellerId, setManualSellerId] = useState<string | null>(null)
  const selectedSellerId = manualSellerId ?? urlSellerId

  function closeDetail() {
    setManualSellerId(null)
    if (urlSellerId) {
      const next = new URLSearchParams(searchParams.toString())
      next.delete('sellerId')
      const qs = next.toString()
      router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false })
    }
  }

  const rows = useMemo<SellerRow[]>(() => {
    const needle = query.trim().toLowerCase()
    return (sellers ?? [])
      .filter((seller) => {
        if (filter === 'pending') return !seller.verified
        if (filter === 'verified') return seller.verified
        return true
      })
      .filter((seller) => matchesSearch(seller, needle))
      .map((seller) => ({ ...seller }))
  }, [sellers, filter, query])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return rows.slice(start, start + PAGE_SIZE)
  }, [rows, currentPage])

  const columns = useMemo<TableColumn<SellerRow>[]>(
    () => [
      {
        key: 'store',
        header: 'Store',
        width: proportional(2, { minWidth: 200 }),
        renderCell: (item) => (
          <HStack gap={3} vAlign="center">
            <Avatar name={item.storeName} src={item.storeLogoUrl ?? undefined} size="sm" tooltip={false} />
            <Text weight="semibold" maxLines={1}>
              {item.storeName}
            </Text>
          </HStack>
        ),
      },
      {
        key: 'owner',
        header: 'Owner',
        width: proportional(1.5, { minWidth: 180 }),
        renderCell: (item) => (
          <VStack gap={0}>
            <Text maxLines={1}>{item.ownerName}</Text>
            <Text type="supporting" color="secondary" maxLines={1}>
              {item.ownerEmail}
            </Text>
          </VStack>
        ),
      },
      {
        key: 'gst',
        header: 'GST',
        width: pixel(170),
        renderCell: (item) => <Text>{item.gstNumber || '—'}</Text>,
      },
      {
        key: 'status',
        header: 'Status',
        width: pixel(150),
        renderCell: (item) =>
          item.verified ? (
            <Badge label="Verified" variant="success" />
          ) : (
            <Badge label="Pending" variant="warning" />
          ),
      },
      {
        key: 'actions',
        header: '',
        width: pixel(110),
        align: 'end',
        renderCell: (item) => (
          <Button
            label={`View ${item.storeName}`}
            variant="secondary"
            size="sm"
            onClick={() => setManualSellerId(item.sellerId)}
          >
            View
          </Button>
        ),
      },
    ],
    [],
  )

  return (
    <VStack gap={6}>
      <PageHeading title="Sellers" description="Review store details and verify or unverify sellers." />

      <ApiErrorBanner error={error} />

      <Card padding={5}>
        <VStack gap={4}>
          <HStack gap={3} vAlign="end" justify="between" wrap="wrap">
            <TabList
              value={filter}
              onChange={(value) => {
                setFilter(value as SellerFilter)
                setPage(1)
              }}
              overflow="scroll"
              layout="hug"
            >
              {(Object.keys(FILTER_LABELS) as SellerFilter[]).map((key) => (
                <Tab key={key} value={key} label={FILTER_LABELS[key]} />
              ))}
            </TabList>
            <TextInput
              label="Search sellers"
              isLabelHidden
              placeholder="Store, owner, email, or GST"
              value={query}
              onChange={(value) => {
                setQuery(value)
                setPage(1)
              }}
              hasClear
              width={300}
            />
          </HStack>

          {isLoading ? (
            <Skeleton height={240} />
          ) : rows.length === 0 ? (
            <EmptyState
              title={sellers?.length ? 'No sellers match' : 'No sellers yet'}
              description={sellers?.length ? 'Try a different filter or search.' : 'Sellers appear here after they create a store profile.'}
            />
          ) : (
            <VStack gap={4}>
              <Table<SellerRow> idKey="sellerId" columns={columns} data={pagedRows} />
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

      <SellerDetailDialog sellerId={selectedSellerId} onClose={closeDetail} />
    </VStack>
  )
}

function SellerDetailDialog({ sellerId, onClose }: { sellerId: string | null; onClose: () => void }) {
  const { data: seller, error, isLoading } = useAdminSeller(sellerId)
  const { request } = useApiClient()
  const showToast = useToast()
  const [confirmAction, setConfirmAction] = useState<'verify' | 'unverify' | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)

  async function toggleVerification(action: 'verify' | 'unverify') {
    if (!sellerId) return
    setIsUpdating(true)
    try {
      await request(`/api/admin/sellers/${encodeURIComponent(sellerId)}/${action}`, {
        method: 'PATCH',
      })
      await revalidateApi('/api/admin/sellers')
      showToast({
        body:
          action === 'verify'
            ? `${seller?.storeName ?? 'Seller'} is now verified.`
            : `${seller?.storeName ?? 'Seller'} was unverified.`,
      })
      setConfirmAction(null)
    } catch (updateError) {
      showToast({ body: describeApiError(updateError), type: 'error' })
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <>
      <Dialog
        isOpen={sellerId !== null}
        onOpenChange={(open) => !open && onClose()}
        width={480}
        maxHeight="100%"
        position={{ top: 0, bottom: 0, end: 0 }}
      >
        <VStack gap={5} padding={5}>
          <DialogHeader title={seller?.storeName ?? 'Seller details'} onOpenChange={(open) => !open && onClose()} />
          <ApiErrorBanner error={error} hideNotFound={false} />
          {isLoading ? (
            <Skeleton height={260} />
          ) : !seller ? (
            error ? null : (
              <EmptyState title="Seller not found" description="We could not find this seller profile." />
            )
          ) : (
            <VStack gap={4}>
              <HStack justify="between" vAlign="center">
                <Text color="secondary">Verification</Text>
                {seller.verified ? (
                  <Badge label="Verified" variant="success" />
                ) : (
                  <Badge label="Pending" variant="warning" />
                )}
              </HStack>
              <MetadataList columns="single">
                <MetadataListItem label="Owner">{seller.ownerName || '—'}</MetadataListItem>
                <MetadataListItem label="Owner email">{seller.ownerEmail || '—'}</MetadataListItem>
                <MetadataListItem label="Phone">{seller.phoneNumber || '—'}</MetadataListItem>
                <MetadataListItem label="GST number">{seller.gstNumber || '—'}</MetadataListItem>
              </MetadataList>
              <Divider />
              <VStack gap={1}>
                <Text type="supporting" color="secondary">
                  Store description
                </Text>
                <Text>{seller.storeDescription || 'No description provided.'}</Text>
              </VStack>
              {seller.verified ? (
                <Button
                  label="Unverify seller"
                  variant="destructive"
                  onClick={() => setConfirmAction('unverify')}
                />
              ) : (
                <Button
                  label="Verify seller"
                  variant="primary"
                  onClick={() => setConfirmAction('verify')}
                />
              )}
            </VStack>
          )}
        </VStack>
      </Dialog>

      <AlertDialog
        isOpen={confirmAction !== null}
        onOpenChange={(open) => !open && setConfirmAction(null)}
        title={confirmAction === 'verify' ? 'Verify this seller?' : 'Unverify this seller?'}
        description={
          confirmAction === 'verify'
            ? 'Verified sellers appear to customers and can publish products. Confirm the GST details before continuing.'
            : 'Unverifying hides this store and prevents its listings from appearing in the marketplace.'
        }
        cancelLabel="Cancel"
        actionLabel={confirmAction === 'verify' ? 'Verify seller' : 'Unverify seller'}
        actionVariant={confirmAction === 'verify' ? 'primary' : 'destructive'}
        isActionLoading={isUpdating}
        onAction={() => confirmAction && void toggleVerification(confirmAction)}
      />
    </>
  )
}
