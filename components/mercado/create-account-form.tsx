'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Store } from 'lucide-react'
import { useToast } from '@astryxdesign/core/Toast'
import { AuthSplitShell } from '@/components/mercado/auth-split-shell'
import { SignUpCard, type SignUpFieldErrors, type SignUpFormValues } from '@/components/ui/sign-up'
import { apiRequest, describeApiError } from '@/lib/api'
import type { RegisterResponse } from '@/lib/types'
import { PASSWORD_MIN_LENGTH, isEmail, isPhone, isUsername } from '@/lib/validation'

interface CreateAccountFormProps {
  accountType?: 'CUSTOMER' | 'SELLER'
}

function validate(values: SignUpFormValues): SignUpFieldErrors {
  const errors: SignUpFieldErrors = {}
  if (values.name.trim() === '') errors.name = 'Enter your full name.'
  if (!isUsername(values.username)) {
    errors.username = '3-32 letters, numbers, dots, dashes, or _.'
  }
  if (!isEmail(values.email)) errors.email = 'Enter a valid email address.'
  if (values.password.length < PASSWORD_MIN_LENGTH) {
    errors.password = `Use at least ${PASSWORD_MIN_LENGTH} characters.`
  }
  if (!isPhone(values.phoneNumber)) errors.phoneNumber = 'Enter a valid phone number.'
  return errors
}

export function CreateAccountForm({ accountType = 'CUSTOMER' }: CreateAccountFormProps) {
  const router = useRouter()
  const showToast = useToast()
  const isSeller = accountType === 'SELLER'

  const [values, setValues] = useState<SignUpFormValues>({
    name: '',
    username: '',
    email: '',
    phoneNumber: '',
    password: '',
  })
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const fieldErrors = hasAttemptedSubmit ? validate(values) : {}

  function handleFieldChange<K extends keyof SignUpFormValues>(
    field: K,
    value: SignUpFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }))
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
          role: isSeller ? 'SELLER' : 'CUSTOMER',
        },
      })
      showToast({
        body: isSeller
          ? 'Seller account created. Sign in to set up your store.'
          : 'Customer account created. Sign in to start shopping.',
      })
      router.push('/sign-in')
    } catch (error) {
      setFormError(describeApiError(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <AuthSplitShell
      badge={isSeller ? 'Seller Onboarding' : 'Shopper Registration'}
      headline={
        isSeller
          ? 'Launch your storefront and reach buyers across Mercado.'
          : 'Curated goods from independent stores, delivered cleanly.'
      }
      subline={
        isSeller
          ? 'Create your seller account to publish listings, manage inventory, and fulfil customer orders.'
          : 'Create your customer account to save favorites, check out fast, and follow every shipment.'
      }
    >
      <SignUpCard
        className="shadow-xl"
        title={isSeller ? 'Become a Seller' : 'Create an account'}
        description={
          isSeller
            ? 'Register your seller account to list products and manage orders.'
            : 'Sign up as a customer to shop verified sellers across Mercado.'
        }
        submitLabel={isSeller ? 'Create seller account' : 'Create customer account'}
        submittingLabel="Creating account..."
        values={values}
        fieldErrors={fieldErrors}
        error={formError}
        isSubmitting={isSubmitting}
        onFieldChange={handleFieldChange}
        onSubmitForm={handleSubmit}
        footerExtra={
          <div className="w-full space-y-2.5 text-center">
            <p className="text-sm text-muted-foreground">
              Already have an account?{' '}
              <Link href="/sign-in" className="font-medium text-primary hover:underline">
                Sign in
              </Link>
            </p>
            {isSeller ? (
              <p className="border-t pt-2.5 text-xs text-muted-foreground">
                Looking to shop instead?{' '}
                <Link href="/create-account" className="font-medium text-primary hover:underline">
                  Create customer account
                </Link>
              </p>
            ) : (
              <div className="border-t pt-2.5 text-xs text-muted-foreground flex items-center justify-center gap-1.5">
                <Store className="h-3.5 w-3.5 text-primary" />
                <span>Want to sell on Mercado?</span>
                <Link href="/become-seller" className="font-medium text-primary hover:underline">
                  Become a Seller
                </Link>
              </div>
            )}
          </div>
        }
      />
    </AuthSplitShell>
  )
}
