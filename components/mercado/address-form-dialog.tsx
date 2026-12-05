'use client'

import { useState, type FormEvent } from 'react'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { CheckboxInput } from '@astryxdesign/core/CheckboxInput'
import { Dialog, DialogHeader } from '@astryxdesign/core/Dialog'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { TextInput } from '@astryxdesign/core/TextInput'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from '@/lib/api'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { Address, AddressPayload } from '@/lib/types'
import { isPhone } from '@/lib/validation'

interface AddressFormValues {
  fullName: string
  phoneNumber: string
  addressLine1: string
  addressLine2: string
  city: string
  state: string
  postalCode: string
  country: string
  isDefault: boolean
}

type AddressFormErrors = Partial<Record<keyof AddressFormValues, string>>

function validate(values: AddressFormValues): AddressFormErrors {
  const errors: AddressFormErrors = {}
  if (values.fullName.trim() === '') errors.fullName = 'Enter recipient name.'
  if (!isPhone(values.phoneNumber)) errors.phoneNumber = 'Enter a valid phone number.'
  if (values.addressLine1.trim() === '') errors.addressLine1 = 'Enter street address.'
  if (values.city.trim() === '') errors.city = 'Enter city.'
  if (values.state.trim() === '') errors.state = 'Enter state.'
  if (values.postalCode.trim() === '') errors.postalCode = 'Enter postal code.'
  if (values.country.trim() === '') errors.country = 'Enter country.'
  return errors
}

export function AddressFormDialog({
  isOpen,
  address,
  onClose,
  onSaved,
}: {
  isOpen: boolean
  address: Address | null
  onClose: () => void
  onSaved?: (saved: Address) => void
}) {
  return (
    <Dialog
      isOpen={isOpen}
      onOpenChange={(open) => !open && onClose()}
      width={580}
      purpose="form"
      maxHeight="100%"
    >
      {isOpen ? (
        <AddressForm
          key={address?.addressId ?? 'new-address'}
          address={address}
          onClose={onClose}
          onSaved={onSaved}
        />
      ) : null}
    </Dialog>
  )
}

function AddressForm({
  address,
  onClose,
  onSaved,
}: {
  address: Address | null
  onClose: () => void
  onSaved?: (saved: Address) => void
}) {
  const { request } = useApiClient()
  const showToast = useToast()
  const [values, setValues] = useState<AddressFormValues>(() => ({
    fullName: address?.fullName ?? '',
    phoneNumber: address?.phoneNumber ?? '',
    addressLine1: address?.addressLine1 ?? '',
    addressLine2: address?.addressLine2 ?? '',
    city: address?.city ?? '',
    state: address?.state ?? '',
    postalCode: address?.postalCode ?? '',
    country: address?.country ?? 'India',
    isDefault: address?.default ?? false,
  }))
  const [hasAttempted, setHasAttempted] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const errors = hasAttempted ? validate(values) : {}

  function update<K extends keyof AddressFormValues>(field: K) {
    return (value: AddressFormValues[K]) =>
      setValues((current) => ({ ...current, [field]: value }))
  }

  function statusFor(field: keyof AddressFormValues) {
    const message = errors[field]
    return message ? { type: 'error' as const, message } : undefined
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasAttempted(true)
    setSaveError(null)
    if (Object.keys(validate(values)).length > 0) return

    const body: AddressPayload = {
      fullName: values.fullName.trim(),
      phoneNumber: values.phoneNumber.trim(),
      addressLine1: values.addressLine1.trim(),
      addressLine2: values.addressLine2.trim() || undefined,
      city: values.city.trim(),
      state: values.state.trim(),
      postalCode: values.postalCode.trim(),
      country: values.country.trim(),
      default: values.isDefault,
    }

    setIsSaving(true)
    try {
      const saved = address
        ? await request<Address>(`/api/address/${encodeURIComponent(address.addressId)}`, {
            method: 'PUT',
            body,
          })
        : await request<Address>('/api/address', {
            method: 'POST',
            body,
          })
      await revalidateApi('/api/address')
      showToast({ body: address ? 'Address updated.' : 'Shipping address added.' })
      onSaved?.(saved)
      onClose()
    } catch (error) {
      setSaveError(describeApiError(error))
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} noValidate>
      <VStack gap={4} padding={6}>
        <DialogHeader
          title={address ? 'Edit shipping address' : 'Add shipping address'}
          onOpenChange={(open) => !open && onClose()}
        />

        {saveError ? (
          <Banner status="error" title="Could not save address" description={saveError} />
        ) : null}

        <Grid columns={{ minWidth: 220 }} gap={4}>
          <TextInput
            label="Full name"
            value={values.fullName}
            onChange={update('fullName')}
            status={statusFor('fullName')}
            autoComplete="name"
            isRequired
            width="fill"
          />
          <TextInput
            label="Phone number"
            value={values.phoneNumber}
            onChange={update('phoneNumber')}
            status={statusFor('phoneNumber')}
            autoComplete="tel"
            isRequired
            width="fill"
          />
        </Grid>

        <TextInput
          label="Address line 1"
          placeholder="House no., building, street"
          value={values.addressLine1}
          onChange={update('addressLine1')}
          status={statusFor('addressLine1')}
          autoComplete="address-line1"
          isRequired
          width="fill"
        />
        <TextInput
          label="Address line 2"
          placeholder="Apartment, landmark (optional)"
          value={values.addressLine2}
          onChange={update('addressLine2')}
          autoComplete="address-line2"
          isOptional
          width="fill"
        />

        <Grid columns={{ minWidth: 160 }} gap={4}>
          <TextInput
            label="City"
            value={values.city}
            onChange={update('city')}
            status={statusFor('city')}
            autoComplete="address-level2"
            isRequired
            width="fill"
          />
          <TextInput
            label="State"
            value={values.state}
            onChange={update('state')}
            status={statusFor('state')}
            autoComplete="address-level1"
            isRequired
            width="fill"
          />
        </Grid>

        <Grid columns={{ minWidth: 160 }} gap={4}>
          <TextInput
            label="Postal code"
            value={values.postalCode}
            onChange={update('postalCode')}
            status={statusFor('postalCode')}
            autoComplete="postal-code"
            isRequired
            width="fill"
          />
          <TextInput
            label="Country"
            value={values.country}
            onChange={update('country')}
            status={statusFor('country')}
            autoComplete="country-name"
            isRequired
            width="fill"
          />
        </Grid>

        <CheckboxInput
          label="Set as default shipping address"
          value={values.isDefault}
          onChange={update('isDefault')}
        />

        <HStack justify="end" gap={3}>
          <Button label="Cancel" variant="secondary" onClick={onClose} />
          <Button
            type="submit"
            label={address ? 'Save address' : 'Add address'}
            variant="primary"
            isLoading={isSaving}
          />
        </HStack>
      </VStack>
    </form>
  )
}
