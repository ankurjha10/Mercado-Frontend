'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { PencilSquareIcon, PlusIcon, TrashIcon } from '@heroicons/react/24/outline'
import { AlertDialog } from '@astryxdesign/core/AlertDialog'
import { Badge, type BadgeVariant } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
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
import { describeApiError } from '@/lib/api'
import { useAddresses, useProfile } from '@/lib/queries'
import { normalizeRole, useSession } from '@/lib/session'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { Address, Role, UserProfile } from '@/lib/types'
import { isEmail, isPhone, PASSWORD_MIN_LENGTH } from '@/lib/validation'
import { AddressFormDialog } from './address-form-dialog'
import { ApiErrorBanner } from './api-error-banner'
import { PageHeading } from './page-heading'
import { PasswordField } from './password-field'
import { roleHome } from './role-home'

const ROLE_META: Record<Role, { label: string; variant: BadgeVariant }> = {
  CUSTOMER: { label: 'Customer', variant: 'neutral' },
  SELLER: { label: 'Seller', variant: 'blue' },
  ADMIN: { label: 'Admin', variant: 'purple' },
}

export function AccountPage() {
  const router = useRouter()
  const { session, signOut } = useSession()
  const { request } = useApiClient()
  const showToast = useToast()

  const { data: profile, error: profileError, isLoading: isLoadingProfile } = useProfile()
  const {
    data: addresses,
    error: addressesError,
    isLoading: isLoadingAddresses,
  } = useAddresses()

  const [isEditingProfile, setIsEditingProfile] = useState(false)
  const [addressDialog, setAddressDialog] = useState<{ isOpen: boolean; address: Address | null }>({
    isOpen: false,
    address: null,
  })
  const [deleteAddressTarget, setDeleteAddressTarget] = useState<Address | null>(null)
  const [isDeletingAddress, setIsDeletingAddress] = useState(false)

  const [currentPassword, setCurrentPassword] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [passwordAttempted, setPasswordAttempted] = useState(false)
  const [passwordError, setPasswordError] = useState<string | null>(null)
  const [isChangingPassword, setIsChangingPassword] = useState(false)

  const [isDeactivateOpen, setIsDeactivateOpen] = useState(false)
  const [isDeactivating, setIsDeactivating] = useState(false)

  const role = normalizeRole(profile?.role) ?? session?.role ?? 'CUSTOMER'
  const roleBadge = ROLE_META[role]

  async function setDefaultAddress(addressId: string) {
    try {
      await request(`/api/address/${encodeURIComponent(addressId)}/default`, { method: 'PATCH' })
      await revalidateApi('/api/address')
      showToast({ body: 'Default shipping address updated.' })
    } catch (error) {
      showToast({ body: describeApiError(error), type: 'error' })
    }
  }

  async function deleteAddress() {
    if (!deleteAddressTarget) return
    setIsDeletingAddress(true)
    try {
      await request(`/api/address/${encodeURIComponent(deleteAddressTarget.addressId)}`, {
        method: 'DELETE',
      })
      await revalidateApi('/api/address')
      showToast({ body: 'Address deleted.' })
      setDeleteAddressTarget(null)
    } catch (error) {
      showToast({ body: describeApiError(error), type: 'error' })
    } finally {
      setIsDeletingAddress(false)
    }
  }

  async function handleChangePassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setPasswordAttempted(true)
    setPasswordError(null)
    if (!currentPassword || newPassword.length < PASSWORD_MIN_LENGTH) return

    setIsChangingPassword(true)
    try {
      await request('/api/profile/password', {
        method: 'PATCH',
        body: { currentPassword, newPassword },
      })
      setCurrentPassword('')
      setNewPassword('')
      setPasswordAttempted(false)
      showToast({ body: 'Password updated.' })
    } catch (error) {
      setPasswordError(describeApiError(error))
    } finally {
      setIsChangingPassword(false)
    }
  }

  async function deactivateAccount() {
    setIsDeactivating(true)
    try {
      await request('/api/profile', { method: 'DELETE' })
      signOut()
      showToast({ body: 'Your account has been deactivated.' })
      router.push('/')
    } catch (error) {
      showToast({ body: describeApiError(error), type: 'error' })
    } finally {
      setIsDeactivating(false)
    }
  }

  return (
    <VStack gap={6} maxWidth={780}>
      <PageHeading title="My account" description="Manage your profile, shipping addresses, and security." />

      <ApiErrorBanner error={profileError ?? addressesError} />

      {/* Profile Card */}
      <Card padding={5}>
        <VStack gap={4}>
          <HStack justify="between" vAlign="center" gap={3} wrap="wrap">
            <HStack gap={2} vAlign="center">
              <Heading level={2}>Profile</Heading>
              <Badge label={roleBadge.label} variant={roleBadge.variant} />
            </HStack>
            {profile ? (
              <Button
                label={isEditingProfile ? 'Cancel' : 'Edit profile'}
                variant={isEditingProfile ? 'ghost' : 'secondary'}
                size="sm"
                icon={isEditingProfile ? undefined : <Icon icon={PencilSquareIcon} />}
                onClick={() => setIsEditingProfile((editing) => !editing)}
              />
            ) : null}
          </HStack>
          <Divider />
          {isLoadingProfile ? (
            <Skeleton height={132} />
          ) : isEditingProfile && profile ? (
            <ProfileEditForm
              profile={profile}
              onSaved={() => setIsEditingProfile(false)}
              onCancel={() => setIsEditingProfile(false)}
            />
          ) : (
            <MetadataList columns="multi">
              <MetadataListItem label="Full name">{profile?.name || '—'}</MetadataListItem>
              <MetadataListItem label="Username">
                {profile?.username ?? session?.username ?? '—'}
              </MetadataListItem>
              <MetadataListItem label="Email">{profile?.email || '—'}</MetadataListItem>
              <MetadataListItem label="Phone">{profile?.phoneNumber || '—'}</MetadataListItem>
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

      {/* Address Book Card */}
      <Card padding={5}>
        <VStack gap={4}>
          <HStack justify="between" vAlign="center" gap={3} wrap="wrap">
            <Heading level={2}>Shipping addresses</Heading>
            <Button
              label="Add address"
              variant="secondary"
              size="sm"
              icon={<Icon icon={PlusIcon} />}
              onClick={() => setAddressDialog({ isOpen: true, address: null })}
            />
          </HStack>

          {isLoadingAddresses ? (
            <Skeleton height={120} />
          ) : !addresses || addresses.length === 0 ? (
            <EmptyState
              title="No saved addresses"
              description="Add a shipping address for faster checkout."
              isCompact
            />
          ) : (
            <VStack gap={3}>
              {addresses.map((entry) => (
                <Card key={entry.addressId} padding={4}>
                  <HStack justify="between" vAlign="start" gap={3} wrap="wrap">
                    <VStack gap={1} width="fill">
                      <HStack gap={2} vAlign="center" wrap="wrap">
                        <Text weight="semibold">{entry.fullName}</Text>
                        {entry.default ? <Badge label="Default" variant="info" /> : null}
                      </HStack>
                      <Text type="supporting" color="secondary">
                        {[
                          entry.addressLine1,
                          entry.addressLine2,
                          `${entry.city}, ${entry.state} ${entry.postalCode}`,
                          entry.country,
                        ]
                          .filter(Boolean)
                          .join(', ')}
                      </Text>
                      <Text type="supporting" color="secondary">
                        {`Phone: ${entry.phoneNumber}`}
                      </Text>
                    </VStack>
                    <HStack gap={1} vAlign="center">
                      {!entry.default ? (
                        <Button
                          label="Set default"
                          variant="ghost"
                          size="sm"
                          clickAction={() => setDefaultAddress(entry.addressId)}
                        />
                      ) : null}
                      <IconButton
                        label={`Edit ${entry.fullName} address`}
                        variant="ghost"
                        size="sm"
                        icon={<Icon icon={PencilSquareIcon} />}
                        onClick={() => setAddressDialog({ isOpen: true, address: entry })}
                      />
                      <IconButton
                        label={`Delete ${entry.fullName} address`}
                        variant="ghost"
                        size="sm"
                        icon={<Icon icon={TrashIcon} />}
                        onClick={() => setDeleteAddressTarget(entry)}
                      />
                    </HStack>
                  </HStack>
                </Card>
              ))}
            </VStack>
          )}
        </VStack>
      </Card>

      {/* Change Password Card */}
      <Card padding={5}>
        <form onSubmit={handleChangePassword} noValidate>
          <VStack gap={4}>
            <Heading level={2}>Change password</Heading>
            {passwordError ? (
              <Banner status="error" title="Could not update password" description={passwordError} />
            ) : null}
            <PasswordField
              label="Current password"
              value={currentPassword}
              onChange={setCurrentPassword}
              status={
                passwordAttempted && !currentPassword
                  ? { type: 'error', message: 'Enter your current password.' }
                  : undefined
              }
              autoComplete="current-password"
            />
            <PasswordField
              label="New password"
              value={newPassword}
              onChange={setNewPassword}
              description={`At least ${PASSWORD_MIN_LENGTH} characters.`}
              status={
                passwordAttempted && newPassword.length < PASSWORD_MIN_LENGTH
                  ? { type: 'error', message: `Use at least ${PASSWORD_MIN_LENGTH} characters.` }
                  : undefined
              }
              autoComplete="new-password"
            />
            <HStack justify="end">
              <Button
                type="submit"
                label="Update password"
                variant="secondary"
                isLoading={isChangingPassword}
              />
            </HStack>
          </VStack>
        </form>
      </Card>

      {/* Deactivate Account Card */}
      <Card padding={5}>
        <HStack justify="between" vAlign="center" gap={4} wrap="wrap">
          <VStack gap={1}>
            <Text weight="semibold">Deactivate account</Text>
            <Text type="supporting" color="secondary">
              Disable your Mercado account and sign out across this browser.
            </Text>
          </VStack>
          <Button
            label="Deactivate account"
            variant="destructive"
            onClick={() => setIsDeactivateOpen(true)}
          />
        </HStack>
      </Card>

      <AddressFormDialog
        isOpen={addressDialog.isOpen}
        address={addressDialog.address}
        onClose={() => setAddressDialog({ isOpen: false, address: null })}
      />

      <AlertDialog
        isOpen={deleteAddressTarget !== null}
        onOpenChange={(open) => !open && setDeleteAddressTarget(null)}
        title="Delete this address?"
        description="This saved shipping address will be removed from your account."
        cancelLabel="Keep address"
        actionLabel="Delete address"
        actionVariant="destructive"
        isActionLoading={isDeletingAddress}
        onAction={deleteAddress}
      />

      <AlertDialog
        isOpen={isDeactivateOpen}
        onOpenChange={setIsDeactivateOpen}
        title="Deactivate your account?"
        description="Your account will be deactivated and you will be signed out immediately."
        cancelLabel="Cancel"
        actionLabel="Deactivate"
        actionVariant="destructive"
        isActionLoading={isDeactivating}
        onAction={deactivateAccount}
      />
    </VStack>
  )
}

function ProfileEditForm({
  profile,
  onSaved,
  onCancel,
}: {
  profile: UserProfile
  onSaved: () => void
  onCancel: () => void
}) {
  const { request } = useApiClient()
  const showToast = useToast()
  const [name, setName] = useState(profile.name ?? '')
  const [email, setEmail] = useState(profile.email ?? '')
  const [phoneNumber, setPhoneNumber] = useState(profile.phoneNumber ?? '')
  const [hasAttempted, setHasAttempted] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [isSaving, setIsSaving] = useState(false)

  const emailError = hasAttempted && !isEmail(email) ? 'Enter a valid email address.' : undefined
  const phoneError = hasAttempted && !isPhone(phoneNumber) ? 'Enter a valid phone number.' : undefined

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasAttempted(true)
    setSaveError(null)
    if (!isEmail(email) || !isPhone(phoneNumber)) return

    setIsSaving(true)
    try {
      await request('/api/profile', {
        method: 'PUT',
        body: {
          name: name.trim(),
          email: email.trim(),
          phoneNumber: phoneNumber.trim(),
        },
      })
      await revalidateApi('/api/profile')
      showToast({ body: 'Profile updated.' })
      onSaved()
    } catch (error) {
      setSaveError(describeApiError(error))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <VStack gap={4}>
        {saveError ? (
          <Banner status="error" title="Could not update profile" description={saveError} />
        ) : null}
        <TextInput
          label="Full name"
          value={name}
          onChange={setName}
          width="fill"
        />
        <TextInput
          label="Email"
          type="email"
          value={email}
          onChange={setEmail}
          status={emailError ? { type: 'error', message: emailError } : undefined}
          isRequired
          width="fill"
        />
        <TextInput
          label="Phone number"
          value={phoneNumber}
          onChange={setPhoneNumber}
          status={phoneError ? { type: 'error', message: phoneError } : undefined}
          isRequired
          width="fill"
        />
        <HStack justify="end" gap={2}>
          <Button label="Cancel" variant="ghost" onClick={onCancel} />
          <Button type="submit" label="Save changes" variant="primary" isLoading={isSaving} />
        </HStack>
      </VStack>
    </form>
  )
}
