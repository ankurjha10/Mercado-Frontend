'use client'

import { useMemo, useState, type FormEvent } from 'react'
import { Badge, type BadgeVariant } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Divider } from '@astryxdesign/core/Divider'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { Pagination } from '@astryxdesign/core/Pagination'
import { Selector } from '@astryxdesign/core/Selector'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional, type TableColumn } from '@astryxdesign/core/Table'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { Text } from '@astryxdesign/core/Text'
import { TextArea } from '@astryxdesign/core/TextArea'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from '@/lib/api'
import { formatDateTime, shortOrderId } from '@/lib/format'
import { useAdminReturns } from '@/lib/queries'
import { revalidateApi, useApiClient } from '@/lib/swr'
import { RETURN_STATUSES, type ReturnRequest, type ReturnStatus } from '@/lib/types'
import { ApiErrorBanner } from '../api-error-banner'
import { PageHeading } from '../page-heading'

type ReturnFilter = 'ALL' | ReturnStatus
type ReturnRow = ReturnRequest & Record<string, unknown>

const PAGE_SIZE = 15

const RETURN_BADGE: Record<ReturnStatus, { label: string; variant: BadgeVariant }> = {
  PENDING: { label: 'Pending', variant: 'warning' },
  APPROVED: { label: 'Approved', variant: 'info' },
  REJECTED: { label: 'Rejected', variant: 'error' },
  REFUNDED: { label: 'Refunded', variant: 'success' },
}

export function AdminReturns() {
  const { data: returns, error, isLoading } = useAdminReturns()
  const [filter, setFilter] = useState<ReturnFilter>('ALL')
  const [page, setPage] = useState(1)
  const [selected, setSelected] = useState<ReturnRequest | null>(null)

  const rows = useMemo<ReturnRow[]>(
    () =>
      (returns ?? [])
        .filter((item) => filter === 'ALL' || item.status === filter)
        .sort((a, b) => new Date(b.requestedAt).getTime() - new Date(a.requestedAt).getTime())
        .map((item) => ({ ...item })),
    [returns, filter],
  )

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return rows.slice(start, start + PAGE_SIZE)
  }, [rows, currentPage])

  const columns = useMemo<TableColumn<ReturnRow>[]>(
    () => [
      {
        key: 'order',
        header: 'Order',
        width: proportional(1, { minWidth: 140 }),
        renderCell: (item) => (
          <VStack gap={0}>
            <Text weight="semibold">{shortOrderId(item.orderId)}</Text>
            <Text type="supporting" color="secondary">
              {formatDateTime(item.requestedAt)}
            </Text>
          </VStack>
        ),
      },
      {
        key: 'reason',
        header: 'Reason',
        width: proportional(2.2, { minWidth: 200 }),
        renderCell: (item) => (
          <Text type="supporting" maxLines={2}>
            {item.reason}
          </Text>
        ),
      },
      {
        key: 'status',
        header: 'Status',
        width: pixel(130),
        renderCell: (item) => (
          <Badge label={RETURN_BADGE[item.status].label} variant={RETURN_BADGE[item.status].variant} />
        ),
      },
      {
        key: 'actions',
        header: '',
        width: pixel(110),
        align: 'end',
        renderCell: (item) => (
          <Button label="Review" variant="secondary" size="sm" onClick={() => setSelected(item)} />
        ),
      },
    ],
    [],
  )

  return (
    <VStack gap={6}>
      <PageHeading title="Returns" description="Approve, reject, or refund customer return requests." />

      <ApiErrorBanner error={error} />

      <Card padding={5}>
        <VStack gap={4}>
          <TabList
            value={filter}
            onChange={(value) => {
              setFilter(value as ReturnFilter)
              setPage(1)
            }}
            overflow="scroll"
            layout="hug"
          >
            <Tab value="ALL" label="All" />
            {RETURN_STATUSES.map((status) => (
              <Tab key={status} value={status} label={RETURN_BADGE[status].label} />
            ))}
          </TabList>

          {isLoading ? (
            <Skeleton height={240} />
          ) : rows.length === 0 ? (
            <EmptyState
              title={returns?.length ? 'No matching return requests' : 'No return requests'}
              description={returns?.length ? 'Try another status tab.' : 'Customer return requests will appear here.'}
            />
          ) : (
            <VStack gap={4}>
              <Table<ReturnRow> idKey="returnId" columns={columns} data={pagedRows} />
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

      <Dialog
        isOpen={selected !== null}
        onOpenChange={(open) => !open && setSelected(null)}
        width={480}
        purpose="form"
      >
        {selected ? (
          <ReturnDecisionForm
            key={selected.returnId}
            item={selected}
            onClose={() => setSelected(null)}
          />
        ) : null}
      </Dialog>
    </VStack>
  )
}

function ReturnDecisionForm({
  item,
  onClose,
}: {
  item: ReturnRequest
  onClose: () => void
}) {
  const { request } = useApiClient()
  const showToast = useToast()
  const [status, setStatus] = useState<ReturnStatus>(item.status)
  const [decisionNote, setDecisionNote] = useState(item.decisionNote ?? '')
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setSubmitError(null)
    setIsSaving(true)
    try {
      await request(`/api/admin/returns/${encodeURIComponent(item.returnId)}`, {
        method: 'PATCH',
        body: {
          status,
          decisionNote: decisionNote.trim() || undefined,
        },
      })
      await Promise.all([revalidateApi('/api/admin/returns'), revalidateApi('/api/admin/orders')])
      showToast({ body: `Return marked ${RETURN_BADGE[status].label.toLowerCase()}.` })
      onClose()
    } catch (error) {
      setSubmitError(describeApiError(error))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <VStack gap={4} padding={5}>
        <DialogHeader
          title={`Return for ${shortOrderId(item.orderId)}`}
          subtitle={formatDateTime(item.requestedAt)}
          onOpenChange={(open) => !open && onClose()}
        />
        {submitError ? (
          <Banner status="error" title="Could not update return" description={submitError} />
        ) : null}

        <MetadataList columns="single">
          <MetadataListItem label="Current status">
            <Badge label={RETURN_BADGE[item.status].label} variant={RETURN_BADGE[item.status].variant} />
          </MetadataListItem>
          <MetadataListItem label="Customer reason">{item.reason}</MetadataListItem>
        </MetadataList>

        <Divider />

        <Selector
          label="Decision"
          options={RETURN_STATUSES.map((s) => ({ value: s, label: RETURN_BADGE[s].label }))}
          value={status}
          onChange={(value) => setStatus(value as ReturnStatus)}
          width="fill"
        />
        <TextArea
          label="Decision note"
          placeholder="Optional note visible to the customer"
          value={decisionNote}
          onChange={setDecisionNote}
          rows={3}
        />

        <HStack justify="end" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onClose} />
          <Button type="submit" label="Save decision" variant="primary" isLoading={isSaving} />
        </HStack>
      </VStack>
    </form>
  )
}
