'use client'

import { useMemo, useState } from 'react'
import { Badge, type BadgeVariant } from '@astryxdesign/core/Badge'
import { Card } from '@astryxdesign/core/Card'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Pagination } from '@astryxdesign/core/Pagination'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Table, pixel, proportional, type TableColumn } from '@astryxdesign/core/Table'
import { Tab, TabList } from '@astryxdesign/core/TabList'
import { Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { formatDate } from '@/lib/format'
import { useAdminUsers } from '@/lib/queries'
import { normalizeRole } from '@/lib/session'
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

const COLUMNS: TableColumn<UserRow>[] = [
  {
    key: 'name',
    header: 'Name',
    width: proportional(1.5, { minWidth: 160 }),
    renderCell: (item) => (
      <Text weight="semibold" maxLines={1}>
        {item.name}
      </Text>
    ),
  },
  {
    key: 'email',
    header: 'Email',
    width: proportional(2, { minWidth: 200 }),
    renderCell: (item) => <Text maxLines={1}>{item.email}</Text>,
  },
  {
    key: 'role',
    header: 'Role',
    width: pixel(130),
    renderCell: (item) => {
      const normalized = normalizeRole(item.role) ?? 'CUSTOMER'
      return <Badge label={ROLE_BADGE[normalized].label} variant={ROLE_BADGE[normalized].variant} />
    },
  },
  {
    key: 'createdAt',
    header: 'Joined',
    width: pixel(140),
    align: 'end',
    renderCell: (item) => <Text>{formatDate(item.createdAt)}</Text>,
  },
]

export function AdminUsers() {
  const { data: users, error, isLoading } = useAdminUsers()
  const [role, setRole] = useState<RoleFilter>('ALL')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(1)

  const rows = useMemo<UserRow[]>(() => {
    const needle = query.trim().toLowerCase()
    return (users ?? [])
      .filter((user) => role === 'ALL' || (normalizeRole(user.role) ?? 'CUSTOMER') === role)
      .filter(
        (user) =>
          needle === '' ||
          (user.name ?? '').toLowerCase().includes(needle) ||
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
              placeholder="Search by name or email"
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
              <Table<UserRow> idKey="userId" columns={COLUMNS} data={pagedRows} />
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
    </VStack>
  )
}
