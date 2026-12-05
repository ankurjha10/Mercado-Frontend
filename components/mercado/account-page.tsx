'use client'

import { useState, type FormEvent } from 'react'
import { TrashIcon } from '@heroicons/react/24/outline'
import { Badge, type BadgeVariant } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Divider } from '@astryxdesign/core/Divider'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { MetadataList, MetadataListItem } from '@astryxdesign/core/MetadataList'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { Heading, Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { useSavedAddresses } from '@/lib/addresses'
import { useProfile } from '@/lib/queries'
import { normalizeRole, useSession } from '@/lib/session'
import type { Role } from '@/lib/types'
import { isUuid } from '@/lib/validation'
import { ApiErrorBanner } from './api-error-banner'
import { PageHeading } from './page-heading'
import { roleHome } from './role-home'

const ROLE_META: Record<Role, { label: string; variant: BadgeVariant }> = {
  CUSTOMER: { label: 'Customer', variant: 'neutral' },
  SELLER: { label: 'Seller', variant: 'blue' },
  ADMIN: { label: 'Admin', variant: 'purple' },
}

export function AccountPage() {
  const { session } = useSession()
  const { data: profile, error, isLoading } = useProfile()
  const { addresses, saveAddress, removeAddress } = useSavedAddresses()
  const showToast = useToast()

  const [showAddForm, setShowAddForm] = useState(false)
  const [label, setLabel] = useState('')
  const [addressId, setAddressId] = useState('')
  const [hasAttempted, setHasAttempted] = useState(false)

  const role = normalizeRole(profile?.role) ?? session?.role ?? 'CUSTOMER'
  const roleBadge = ROLE_META[role]
  const addressError =
    hasAttempted && !isUuid(addressId) ? 'Enter a valid address ID (a UUID).' : undefined

  function handleSaveAddress(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasAttempted(true)
    if (!isUuid(addressId)) return
    saveAddress(addressId, label.trim() || 'Saved address')
    setLabel('')
    setAddressId('')
    setHasAttempted(false)
    setShowAddForm(false)
    showToast({ body: 'Shipping address saved for checkout.' })
  }

  return (
    <VStack gap={6} maxWidth={760}>
      <PageHeading title="My account" />

      <ApiErrorBanner error={error} />

      <Card padding={5}>
        <VStack gap={4}>
          <HStack justify="between" vAlign="center">
            <Heading level={2}>Profile</Heading>
            <Badge label={roleBadge.label} variant={roleBadge.variant} />
          </HStack>
          <Divider />
          {isLoading ? (
            <Skeleton height={132} />
          ) : (
            <MetadataList columns="multi">
              <MetadataListItem label="Full name">{profile?.name ?? '—'}</MetadataListItem>
              <MetadataListItem label="Username">
                {profile?.username ?? session?.username ?? '—'}
              </MetadataListItem>
              <MetadataListItem label="Email">{profile?.email ?? '—'}</MetadataListItem>
              <MetadataListItem label="Phone">{profile?.phoneNumber ?? '—'}</MetadataListItem>
            </MetadataList>
          )}
          {role !== 'CUSTOMER' ? (
            <>
              <Divider />
              <HStack>
                <Button
                  label={role === 'ADMIN' ? 'Open Admin Dashboard' : 'Open Seller Dashboard'}
                  variant="secondary"
                  href={roleHome(role)}
                />
              </HStack>
            </>
          ) : null}
        </VStack>
      </Card>

      <Card padding={5}>
        <VStack gap={4}>
          <HStack justify="between" vAlign="center" gap={3} wrap="wrap">
            <Heading level={2}>Saved shipping addresses</Heading>
            <Button
              label={showAddForm ? 'Cancel' : 'Add address ID'}
              variant={showAddForm ? 'ghost' : 'secondary'}
              size="sm"
              onClick={() => {
                setShowAddForm((open) => !open)
                setHasAttempted(false)
              }}
            />
          </HStack>

          {showAddForm ? (
            <form onSubmit={handleSaveAddress} noValidate>
              <VStack gap={3}>
                <TextInput
                  label="Address ID (UUID)"
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  value={addressId}
                  onChange={setAddressId}
                  status={addressError ? { type: 'error', message: addressError } : undefined}
                  isRequired
                  width="fill"
                />
                <TextInput
                  label="Nickname (optional)"
                  placeholder="Home or Office"
                  value={label}
                  onChange={setLabel}
                  width="fill"
                />
                <HStack justify="end">
                  <Button type="submit" label="Save" variant="primary" />
                </HStack>
              </VStack>
            </form>
          ) : null}

          {addresses.length === 0 ? (
            <EmptyState
              title="No saved addresses"
              description="Save a shipping address ID here or during checkout for one-click reuse."
              isCompact
            />
          ) : (
            <VStack gap={2}>
              {addresses.map((entry) => (
                <HStack key={entry.addressId} justify="between" vAlign="center" gap={3}>
                  <VStack gap={0} width="fill">
                    <Text weight="semibold">{entry.label}</Text>
                    <Text type="supporting" color="secondary" maxLines={1}>
                      {entry.addressId}
                    </Text>
                  </VStack>
                  <IconButton
                    label={`Remove ${entry.label}`}
                    variant="ghost"
                    size="sm"
                    icon={<Icon icon={TrashIcon} />}
                    onClick={() => removeAddress(entry.addressId)}
                  />
                </HStack>
              ))}
            </VStack>
          )}
        </VStack>
      </Card>
    </VStack>
  )
}
