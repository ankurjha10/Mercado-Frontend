'use client'

import { useState, type FormEvent } from 'react'
import { Badge } from '@astryxdesign/core/Badge'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Grid } from '@astryxdesign/core/Grid'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { TextArea } from '@astryxdesign/core/TextArea'
import { TextInput } from '@astryxdesign/core/TextInput'
import { Text } from '@astryxdesign/core/Text'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError, ApiError } from '@/lib/api'
import { useSellerProfile } from '@/lib/queries'
import { revalidateApi, useApiClient } from '@/lib/swr'
import type { SellerProfile } from '@/lib/types'
import { isHttpUrl, isPhone } from '@/lib/validation'
import { ApiErrorBanner } from '../api-error-banner'
import { PageHeading } from '../page-heading'
import { ProductImage } from '../product-image'
import { VerificationBanner } from './seller-overview'

const GST_PATTERN = /^[0-9A-Z]{15}$/i

interface ProfileValues {
  storeName: string
  storeDescription: string
  storeLogoUrl: string
  phoneNumber: string
  gstNumber: string
}

type ProfileErrors = Partial<Record<keyof ProfileValues, string>>

function toValues(profile: SellerProfile | undefined): ProfileValues {
  return {
    storeName: profile?.storeName ?? '',
    storeDescription: profile?.storeDescription ?? '',
    storeLogoUrl: profile?.storeLogoUrl ?? '',
    phoneNumber: profile?.phoneNumber ?? '',
    gstNumber: profile?.gstNumber ?? '',
  }
}

function validate(values: ProfileValues): ProfileErrors {
  const errors: ProfileErrors = {}
  if (values.storeName.trim() === '') errors.storeName = 'Enter your store name.'
  if (values.storeDescription.trim() === '') {
    errors.storeDescription = 'Describe your store for shoppers.'
  }
  if (!isHttpUrl(values.storeLogoUrl)) {
    errors.storeLogoUrl = 'Enter a full http or https link to your store logo.'
  }
  if (!isPhone(values.phoneNumber)) errors.phoneNumber = 'Enter a valid business phone number.'
  if (!GST_PATTERN.test(values.gstNumber.trim())) {
    errors.gstNumber = 'Enter a valid 15-character GST number.'
  }
  return errors
}

export function SellerProfilePage() {
  const { data: profile, error, isLoading } = useSellerProfile()
  const hasProfile = Boolean(profile)
  const isMissingProfile = error?.isNotFound === true
  const loadError = error && !error.isNotFound ? error : undefined

  if (isLoading) {
    return (
      <VStack gap={6}>
        <PageHeading title="Store profile" />
        <Skeleton height={200} />
      </VStack>
    )
  }

  return (
    <VStack gap={6}>
      <PageHeading
        title="Store profile"
        description={
          hasProfile || isMissingProfile
            ? 'Keep your store details accurate. Customers see this information on your listings.'
            : undefined
        }
        actions={
          profile ? (
            <Badge
              label={profile.verified ? 'Verified store' : 'Pending verification'}
              variant={profile.verified ? 'success' : 'warning'}
            />
          ) : undefined
        }
      />
      <ApiErrorBanner error={loadError} />
      {profile ? <VerificationBanner isVerified={profile.verified} hasProfile /> : null}
      <ProfileForm
        key={profile?.sellerId ?? 'new-profile'}
        profile={profile}
        mode={profile ? 'edit' : 'create'}
        isMissingProfile={isMissingProfile}
      />
    </VStack>
  )
}

function ProfileForm({
  profile,
  mode,
  isMissingProfile,
}: {
  profile: SellerProfile | undefined
  mode: 'create' | 'edit'
  isMissingProfile: boolean
}) {
  const { request } = useApiClient()
  const showToast = useToast()
  const [values, setValues] = useState<ProfileValues>(() => toValues(profile))
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false)
  const [isSaving, setIsSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)

  const errors = hasAttemptedSubmit ? validate(values) : {}

  function update<K extends keyof ProfileValues>(field: K) {
    return (value: string) => setValues((current) => ({ ...current, [field]: value }))
  }

  function statusFor(field: keyof ProfileValues) {
    const message = errors[field]
    return message ? { type: 'error' as const, message } : undefined
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasAttemptedSubmit(true)
    setSaveError(null)
    if (Object.keys(validate(values)).length > 0) return

    const body = {
      storeName: values.storeName.trim(),
      storeDescription: values.storeDescription.trim(),
      storeLogoUrl: values.storeLogoUrl.trim(),
      phoneNumber: values.phoneNumber.trim(),
      gstNumber: values.gstNumber.trim().toUpperCase(),
    }

    setIsSaving(true)
    try {
      if (mode === 'create') {
        await request<SellerProfile>('/api/seller/profile', { method: 'POST', body })
      } else {
        await request<SellerProfile>('/api/seller/profile', { method: 'PUT', body })
      }
      await revalidateApi('/api/seller/profile')
      showToast({ body: mode === 'create' ? 'Store profile created.' : 'Store profile saved.' })
    } catch (error) {
      if (error instanceof ApiError && error.status === 409) {
        setSaveError('A store profile already exists for this account. Refresh to continue.')
      } else {
        setSaveError(describeApiError(error))
      }
    } finally {
      setIsSaving(false)
    }
  }

  return (
    <Card padding={6}>
      <form onSubmit={handleSubmit} noValidate>
        <VStack gap={6}>
          {mode === 'create' && isMissingProfile ? (
            <Text type="supporting" color="secondary">
              You have not created a store yet. Fill in your details to submit it for verification.
            </Text>
          ) : null}
          {saveError ? (
            <Banner status="error" title="We could not save your store" description={saveError} />
          ) : null}

          <Grid columns={{ minWidth: 280 }} gap={5}>
            <TextInput
              label="Store name"
              value={values.storeName}
              onChange={update('storeName')}
              status={statusFor('storeName')}
              isRequired
              width="fill"
            />
            <TextInput
              label="Business phone"
              value={values.phoneNumber}
              onChange={update('phoneNumber')}
              status={statusFor('phoneNumber')}
              autoComplete="tel"
              isRequired
              width="fill"
            />
            <TextInput
              label="GST number"
              description="15-character GSTIN required for seller verification."
              value={values.gstNumber}
              onChange={update('gstNumber')}
              status={statusFor('gstNumber')}
              isRequired
              width="fill"
            />
            <TextInput
              label="Logo URL"
              description="Link to a square image (http or https)."
              value={values.storeLogoUrl}
              onChange={update('storeLogoUrl')}
              status={statusFor('storeLogoUrl')}
              isRequired
              width="fill"
            />
          </Grid>

          <TextArea
            label="Store description"
            value={values.storeDescription}
            onChange={update('storeDescription')}
            status={statusFor('storeDescription')}
            rows={4}
            isRequired
          />

          <HStack gap={4} vAlign="center">
            <ProductImage
              src={
                values.storeLogoUrl.trim() && isHttpUrl(values.storeLogoUrl)
                  ? values.storeLogoUrl.trim()
                  : null
              }
              alt={`${values.storeName || 'Store'} logo`}
              size={72}
            />
            <Text type="supporting" color="secondary">
              Logo preview updates as you type.
            </Text>
          </HStack>

          <HStack justify="end">
            <Button
              type="submit"
              label={mode === 'create' ? 'Create store profile' : 'Save changes'}
              variant="primary"
              isLoading={isSaving}
            />
          </HStack>
        </VStack>
      </form>
    </Card>
  )
}
