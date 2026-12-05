'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { EnvelopeIcon, KeyIcon, PhoneIcon, UserIcon } from '@heroicons/react/24/outline'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { Divider } from '@astryxdesign/core/Divider'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Link } from '@astryxdesign/core/Link'
import { Selector } from '@astryxdesign/core/Selector'
import { useToast } from '@astryxdesign/core/Toast'
import { Heading, Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { ALLOW_ADMIN_SIGNUP } from '@/lib/config'
import { apiRequest, describeApiError } from '@/lib/api'
import { PASSWORD_MIN_LENGTH, isEmail, isPhone, isUsername } from '@/lib/validation'
import type { RegisterResponse, Role } from '@/lib/types'
import { PasswordField } from './password-field'

const ROLE_SELECT_OPTIONS: { value: Role; label: string }[] = [
  { value: 'CUSTOMER', label: 'Customer: shop products' },
  { value: 'SELLER', label: 'Seller: list products and fulfil orders' },
  ...(ALLOW_ADMIN_SIGNUP ? [{ value: 'ADMIN' as const, label: 'Admin (internal testing)' }] : []),
]

interface FormValues {
  name: string
  username: string
  email: string
  password: string
  phoneNumber: string
  role: Role
}

type FieldErrors = Partial<Record<keyof FormValues, string>>

function validate(values: FormValues): FieldErrors {
  const errors: FieldErrors = {}
  if (values.name.trim() === '') errors.name = 'Enter your full name.'
  if (!isUsername(values.username)) {
    errors.username = 'Use 3 to 32 letters, numbers, dots, dashes, or underscores.'
  }
  if (!isEmail(values.email)) errors.email = 'Enter a valid email address.'
  if (values.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Use at least ${PASSWORD_MIN_LENGTH} characters.`
  }
  if (!isPhone(values.phoneNumber)) errors.phoneNumber = 'Enter a valid phone number.'
  return errors
}

export function CreateAccountForm() {
  const router = useRouter()
  const showToast = useToast()
  const [values, setValues] = useState<FormValues>({
    name: '',
    username: '',
    email: '',
    password: '',
    phoneNumber: '',
    role: 'CUSTOMER',
  })
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const errors = hasAttemptedSubmit ? validate(values) : {}

  function update<K extends keyof FormValues>(field: K) {
    return (value: FormValues[K]) => setValues((current) => ({ ...current, [field]: value }))
  }

  function statusFor(field: keyof FormValues) {
    const message = errors[field]
    return message ? { type: 'error' as const, message } : undefined
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasAttemptedSubmit(true)
    setFormError(null)
    if (Object.keys(validate(values)).length > 0) return

    setIsSubmitting(true)
    try {
      await apiRequest<RegisterResponse>('/api/auth/register', {
        method: 'POST',
        body: {
          name: values.name.trim(),
          username: values.username.trim(),
          email: values.email.trim(),
          password: values.password,
          phoneNumber: values.phoneNumber.trim(),
          role: values.role,
        },
      })
      showToast({ body: 'Account created. Sign in to start shopping.' })
      router.push('/sign-in')
    } catch (error) {
      setFormError(describeApiError(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <Card padding={6} width="100%" maxWidth={480} elevation="med">
      <form onSubmit={handleSubmit} noValidate>
        <VStack gap={4}>
          <VStack gap={1}>
            <Heading level={1}>Create your account</Heading>
            <Text type="supporting" color="secondary">
              Join Mercado as a shopper or register your store as a seller.
            </Text>
          </VStack>

          {formError ? (
            <Banner status="error" title="We could not create your account" description={formError} />
          ) : null}

          <TextInput
            label="Full name"
            startIcon={UserIcon}
            value={values.name}
            onChange={update('name')}
            status={statusFor('name')}
            autoComplete="name"
            isRequired
            width="fill"
          />
          <TextInput
            label="Username"
            startIcon={UserIcon}
            value={values.username}
            onChange={update('username')}
            status={statusFor('username')}
            autoComplete="username"
            isRequired
            width="fill"
          />
          <TextInput
            label="Email"
            type="email"
            startIcon={EnvelopeIcon}
            value={values.email}
            onChange={update('email')}
            status={statusFor('email')}
            autoComplete="email"
            isRequired
            width="fill"
          />
          <TextInput
            label="Phone number"
            type="text"
            startIcon={PhoneIcon}
            value={values.phoneNumber}
            onChange={update('phoneNumber')}
            status={statusFor('phoneNumber')}
            autoComplete="tel"
            isRequired
            width="fill"
          />
          <PasswordField
            label="Password"
            startIcon={KeyIcon}
            value={values.password}
            onChange={update('password')}
            status={statusFor('password')}
            description={`At least ${PASSWORD_MIN_LENGTH} characters.`}
            autoComplete="new-password"
          />
          <Selector
            label="Account type"
            options={ROLE_SELECT_OPTIONS}
            value={values.role}
            onChange={(value) => update('role')(value as Role)}
            width="fill"
          />

          <Button type="submit" label="Create account" variant="primary" width="fill" isLoading={isSubmitting} />

          <HStack gap={3} vAlign="center">
            <Divider />
            <Text type="supporting" color="secondary">
              or
            </Text>
            <Divider />
          </HStack>

          <Button label="Sign in instead" variant="secondary" width="fill" href="/sign-in" />

          <HStack justify="center">
            <Link href="/">
              <Text type="supporting" color="secondary">
                Continue browsing storefront
              </Text>
            </Link>
          </HStack>
        </VStack>
      </form>
    </Card>
  )
}
