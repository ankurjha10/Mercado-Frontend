'use client'

import { useMemo, useState } from 'react'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Badge, type BadgeVariant } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Pagination } from '@astryxdesign/core/Pagination'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional, type TableColumn } from '@astryxdesign/core/Table'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from '@/lib/api'
import { formatDate } from '@/lib/format'
import { useAdminUsers } from '@/lib/queries'
import { normalizeRole } from '@/lib/session'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { AdminUser, Role } from '@/lib/types'
import { ApiErrorBanner } from '../api-error-banner'
import { PageHeading } from '../page-heading'

type RoleFilter = 'ALL' | Role
type UserRow = AdminUser & Record<string, unknown>

const PAGE_SIZE = 15
const ROLE_FILTERS: RoleFilter[] = ['ALL', 'ADMIN', 'SELLER', 'CUSTOMER']

const ROLE_BADGE: Record<Role, { label: string; variant: BadgeVariant }> = {
  ADMIN: { label: 'Admin', variant: 'purple' },
  SELLER: { label: 'Seller', variant: 'blue' },
  CUSTOMER: { label: 'Customer', variant: 'neutral' },
}

export function AdminUsers() {
  const { data: users, error, isLoading } = useAdminUsers()
  const { request } = useApiClient()
  const showToast = useToast()
  const [role, setRole] = useState<RoleFilter>('ALL')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)
  const [statusTarget, setStatusTarget] = useState<AdminUser | null>(null)
  const [isUpdating, setIsUpdating] = useState(false)

  const rows = useMemo<UserRow[]>(() => {
    const needle = query.trim().toLowerCase()
    return (users ?? [])
      .filter((user) => role === 'ALL' || (normalizeRole(user.role) ?? 'CUSTOMER') === role)
      .filter(
        (user) =>
          needle === '' ||
          (user.name ?? '').toLowerCase().includes(needle) ||
          (user.username ?? '').toLowerCase().includes(needle) ||
          (user.email ?? '').toLowerCase().includes(needle),
      )
      .map((user) => ({ ...user }))
  }, [users, role, query])

  const totalPages = Math.max(1, Math.ceil(rows.length / PAGE_SIZE))
  const currentPage = Math.min(page, totalPages)
  const pagedRows = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE
    return rows.slice(start, start + PAGE_SIZE)
  }, [rows, currentPage])

  const columns = useMemo<TableColumn<UserRow>[]>(
    () => [
      {
        key: 'name',
        header: 'User',
        width: proportional(1.5, { minWidth: 180 }),
        renderCell: (item) => (
          <VStack gap={0}>
            <Text weight="semibold" maxLines={1}>
              {item.name || item.username || '—'}
            </Text>
            {item.username ? (
              <Text type="supporting" color="secondary" maxLines={1}>
                {`@${item.username}`}
              </Text>
            ) : null}
          </VStack>
        ),
      },
      {
        key: 'email',
        header: 'Contact',
        width: proportional(2, { minWidth: 200 }),
        renderCell: (item) => (
          <VStack gap={0}>
            <Text maxLines={1}>{item.email}</Text>
            {item.phoneNumber ? (
              <Text type="supporting" color="secondary" maxLines={1}>
                {item.phoneNumber}
              </Text>
            ) : null}
          </VStack>
        ),
      },
      {
        key: 'role',
        header: 'Role',
        width: pixel(120),
        renderCell: (item) => {
          const normalized = normalizeRole(item.role) ?? 'CUSTOMER'
          return <Badge label={ROLE_BADGE[normalized].label} variant={ROLE_BADGE[normalized].variant} />
        },
      },
      {
        key: 'status',
        header: 'Status',
        width: pixel(110),
        renderCell: (item) =>
          item.active === false ? (
            <Badge label="Inactive" variant="error" />
          ) : (
            <Badge label="Active" variant="success" />
          ),
      },
      {
        key: 'createdAt',
        header: 'Joined',
        width: pixel(130),
        renderCell: (item) => <Text>{formatDate(item.createdAt)}</Text>,
      },
      {
        key: 'actions',
        header: '',
        width: pixel(130),
        align: 'end',
        renderCell: (item) => {
          const isActive = item.active !== false
          return (
            <Button
              label={isActive ? 'Deactivate' : 'Activate'}
              variant={isActive ? 'ghost' : 'secondary'}
              size="sm"
              onClick={() => setStatusTarget(item)}
            />
          )
        },
      },
    ],
    [],
  )

  async function toggleUserStatus() {
    if (!statusTarget) return
    const nextActive = statusTarget.active === false
    setIsUpdating(true)
    try {
      await request(
        `/api/admin/users/${encodeURIComponent(statusTarget.userId)}/status?active=${nextActive}`,
        { method: 'PATCH' },
      )
      await revalidateApi('/api/admin/users')
      showToast({
        body: `${statusTarget.name || statusTarget.email} is now ${nextActive ? 'active' : 'inactive'}.`,
      })
      setStatusTarget(null)
    } catch (updateError) {
      showToast({ body: describeApiError(updateError), type: 'error' })
    } finally {
      setIsUpdating(false)
    }
  }

  return (
    <VStack gap={6}>
      <PageHeading title="Users" description="Everyone with a Mercado account, filtered by role." />

      <ApiErrorBanner error={error} />

      <Card padding={5}>
        <VStack gap={4}>
          <HStack gap={3} vAlign="end" justify="between" wrap="wrap">
            <TabList
              value={role}
              onChange={(value) => {
                setRole(value as RoleFilter)
                setPage(1)
              }}
              overflow="scroll"
              layout="hug"
            >
              {ROLE_FILTERS.map((filter) => (
                <Tab key={filter} value={filter} label={filter === 'ALL' ? 'All roles' : ROLE_BADGE[filter].label} />
              ))}
            </TabList>
            <TextInput
              label="Search users"
              isLabelHidden
              placeholder="Search by name, username, or email"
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
              title={users?.length ? 'No users match' : 'No users yet'}
              description={users?.length ? 'Try another role or search term.' : 'New accounts will appear here.'}
            />
          ) : (
            <VStack gap={4}>
              <Table<UserRow> idKey="userId" columns={columns} data={pagedRows} />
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

      <AlertDialog
        isOpen={statusTarget !== null}
        onOpenChange={(open) => !open && setStatusTarget(null)}
        title={statusTarget?.active === false ? 'Activate this user?' : 'Deactivate this user?'}
        description={
          statusTarget?.active === false
            ? `${statusTarget?.name || statusTarget?.email} will regain access to their Mercado account.`
            : `${statusTarget?.name || statusTarget?.email} will be blocked from signing in until reactivated.`
        }
        cancelLabel="Cancel"
        actionLabel={statusTarget?.active === false ? 'Activate' : 'Deactivate'}
        actionVariant={statusTarget?.active === false ? 'primary' : 'destructive'}
        isActionLoading={isUpdating}
        onAction={toggleUserStatus}
      />
    </VStack>
  )
}
