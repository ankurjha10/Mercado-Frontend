'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ShoppingBag, Store } from 'lucide-react'
import { useToast } from '@astryxdesign/core/Toast'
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
    <SignUpCard
      className={
        isSeller
          ? 'border-0 ring-1 ring-emerald-500/25 shadow-[0_20px_50px_-15px_rgba(16,185,129,0.18)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.75)]'
          : 'border-0 shadow-[0_20px_50px_-15px_rgba(0,0,0,0.12)] dark:shadow-[0_24px_60px_-12px_rgba(0,0,0,0.7)]'
      }
      badge={
        isSeller ? (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/12 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300">
            <Store className="h-3.5 w-3.5" />
            Seller Partner Account
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-0.5 text-xs font-medium text-primary">
            <ShoppingBag className="h-3.5 w-3.5" />
            Customer Account
          </span>
        )
      }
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
            <p className="border-t border-border/60 pt-2.5 text-xs text-muted-foreground">
              Looking to shop instead?{' '}
              <Link href="/create-account" className="font-medium text-primary hover:underline">
                Create customer account
              </Link>
            </p>
          ) : (
            <div className="border-t border-border/60 pt-2.5 text-xs text-muted-foreground flex items-center justify-center gap-1.5">
              <Store className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
              <span>Want to sell on Mercado?</span>
              <Link href="/become-seller" className="font-medium text-primary hover:underline">
                Become a Seller
              </Link>
            </div>
          )}
        </div>
      }
    />
  )
}
