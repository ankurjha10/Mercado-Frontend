'use client'

import { useState, type FormEvent } from 'react'
import { TrashIcon } from '@heroicons/react/24/outline'
import { Badge, type BadgeVariant } from '@astryxdesign/core/Badge'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Divider } from '@astryxdesign/core/Divider'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { Grid } from '@astryxdesign/core/Grid'
import { Icon } from '@astryxdesign/core/Icon'
import { IconButton } from '@astryxdesign/core/IconButton'
import { HStack, VStack } from '@astryxdesign/core/Layout'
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
    showToast({ body: 'Shipping address saved for faster checkout.' })
  }

  return (
    <VStack gap={6}>
      <PageHeading
        title="My account"
        description="View your profile details and manage saved shipping address IDs for checkout."
      />

      <ApiErrorBanner error={error} />

      <Grid columns={{ minWidth: 320 }} gap={6}>
        <Card padding={5}>
          <VStack gap={4}>
            <HStack justify="between" vAlign="center">
              <Heading level={2}>Profile</Heading>
              <Badge label={roleBadge.label} variant={roleBadge.variant} />
            </HStack>
            <Divider />
            {isLoading ? (
              <Skeleton height={160} />
            ) : (
              <VStack gap={3}>
                <ProfileRow label="Full name" value={profile?.name ?? '—'} />
                <ProfileRow label="Username" value={profile?.username ?? session?.username ?? '—'} />
                <ProfileRow label="Email" value={profile?.email ?? '—'} />
                <ProfileRow label="Phone" value={profile?.phoneNumber ?? '—'} />
              </VStack>
            )}
            <Divider />
            <HStack gap={2} wrap="wrap">
              <Button label="My orders" variant="secondary" href="/orders" />
              <Button label="View cart" variant="secondary" href="/cart" />
              {role !== 'CUSTOMER' ? (
                <Button label="Open portal" variant="primary" href={roleHome(role)} />
              ) : null}
            </HStack>
          </VStack>
        </Card>

        <Card padding={5}>
          <VStack gap={4}>
            <Heading level={2}>Saved shipping addresses</Heading>
            <Text type="supporting" color="secondary">
              Store your Mercado address IDs locally so you can select them in one click at checkout.
            </Text>

            <form onSubmit={handleSaveAddress} noValidate>
              <VStack gap={3}>
                <TextInput
                  label="Label"
                  placeholder="Home, Office…"
                  value={label}
                  onChange={setLabel}
                  width="fill"
                />
                <TextInput
                  label="Address ID (UUID)"
                  placeholder="xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"
                  value={addressId}
                  onChange={setAddressId}
                  status={addressError ? { type: 'error', message: addressError } : undefined}
                  isRequired
                  width="fill"
                />
                <HStack justify="end">
                  <Button type="submit" label="Save address ID" variant="primary" />
                </HStack>
              </VStack>
            </form>

            <Divider />

            {addresses.length === 0 ? (
              <EmptyState
                title="No saved addresses"
                description="Add an address ID above or place an order at checkout to remember it here."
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
      </Grid>
    </VStack>
  )
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <HStack justify="between" vAlign="center" gap={3}>
      <Text color="secondary">{label}</Text>
      <Text weight="semibold">{value}</Text>
    </HStack>
  )
}
