'use client'

import * as React from 'react'
import { AtSign, Eye, EyeOff, KeyRound, Mail, Phone, User } from 'lucide-react'

import { cn } from '@/lib/utils'
import { Button } from '@/components/ui/button'
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export interface SignUpFormValues {
  name: string
  username: string
  email: string
  phoneNumber: string
  password: string
}

export interface SignUpFieldErrors {
  name?: string
  username?: string
  email?: string
  phoneNumber?: string
  password?: string
}

export interface SignUpCardProps extends React.HTMLAttributes<HTMLDivElement> {
  badge?: React.ReactNode
  title?: string
  description?: string
  submitLabel?: string
  submittingLabel?: string
  values: SignUpFormValues
  fieldErrors?: SignUpFieldErrors
  error?: string | null
  isSubmitting?: boolean
  footerExtra?: React.ReactNode
  onFieldChange: <K extends keyof SignUpFormValues>(field: K, value: SignUpFormValues[K]) => void
  onSubmitForm: (event: React.FormEvent<HTMLFormElement>) => void
}

const SignUpCard = React.forwardRef<HTMLDivElement, SignUpCardProps>(
  (
    {
      className,
      badge,
      title = 'Create an account',
      description = 'Create your Mercado shopper account to browse, save favorites, and order.',
      submitLabel = 'Create account',
      submittingLabel = 'Creating account...',
      values,
      fieldErrors = {},
      error,
      isSubmitting = false,
      footerExtra,
      onFieldChange,
      onSubmitForm,
      ...props
    },
    ref,
  ) => {
    const [showPassword, setShowPassword] = React.useState(false)

    return (
      <Card ref={ref} className={cn('w-full max-w-md mx-auto', className)} {...props}>
        <CardHeader className="text-left pb-4">
          {badge ? <div className="mb-1">{badge}</div> : null}
          <CardTitle className="text-2xl">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>

        <CardContent className="pb-4">
          <form id="signup-form" onSubmit={onSubmitForm} noValidate className="space-y-3">
            {error ? (
              <div
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-xs text-destructive"
              >
                {error}
              </div>
            ) : null}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="signup-name">Full name</Label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signup-name"
                    name="name"
                    type="text"
                    autoComplete="name"
                    placeholder="John Doe"
                    value={values.name}
                    onChange={(e) => onFieldChange('name', e.target.value)}
                    className="pl-9 h-9"
                    disabled={isSubmitting}
                    required
                  />
                </div>
                {fieldErrors.name ? (
                  <p className="text-[11px] text-destructive leading-tight">{fieldErrors.name}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-username">Username</Label>
                <div className="relative">
                  <AtSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signup-username"
                    name="username"
                    type="text"
                    autoComplete="username"
                    placeholder="johndoe"
                    value={values.username}
                    onChange={(e) => onFieldChange('username', e.target.value)}
                    className="pl-9 h-9"
                    disabled={isSubmitting}
                    required
                  />
                </div>
                {fieldErrors.username ? (
                  <p className="text-[11px] text-destructive leading-tight">
                    {fieldErrors.username}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="signup-email">Email</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signup-email"
                    name="email"
                    type="email"
                    autoComplete="email"
                    placeholder="john@example.com"
                    value={values.email}
                    onChange={(e) => onFieldChange('email', e.target.value)}
                    className="pl-9 h-9"
                    disabled={isSubmitting}
                    required
                  />
                </div>
                {fieldErrors.email ? (
                  <p className="text-[11px] text-destructive leading-tight">{fieldErrors.email}</p>
                ) : null}
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="signup-phone">Phone number</Label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="signup-phone"
                    name="phoneNumber"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+91 9876543210"
                    value={values.phoneNumber}
                    onChange={(e) => onFieldChange('phoneNumber', e.target.value)}
                    className="pl-9 h-9"
                    disabled={isSubmitting}
                    required
                  />
                </div>
                {fieldErrors.phoneNumber ? (
                  <p className="text-[11px] text-destructive leading-tight">
                    {fieldErrors.phoneNumber}
                  </p>
                ) : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="signup-password">Password</Label>
              <div className="relative">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  id="signup-password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  placeholder="At least 6 characters"
                  value={values.password}
                  onChange={(e) => onFieldChange('password', e.target.value)}
                  className="pl-9 pr-10 h-9"
                  disabled={isSubmitting}
                  required
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7 text-muted-foreground"
                  onClick={() => setShowPassword(!showPassword)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </Button>
              </div>
              {fieldErrors.password ? (
                <p className="text-[11px] text-destructive leading-tight">{fieldErrors.password}</p>
              ) : null}
            </div>

            <Button type="submit" className="w-full" disabled={isSubmitting}>
              {isSubmitting ? submittingLabel : submitLabel}
            </Button>
          </form>
        </CardContent>

        <CardFooter className="flex-col items-start space-y-3 pt-0">
          {footerExtra}
          <p className="text-xs text-muted-foreground text-center w-full">
            By creating an account, you agree to our{' '}
            <a href="#" className="underline hover:text-primary">
              Terms of Service
            </a>{' '}
            &amp;{' '}
            <a href="#" className="underline hover:text-primary">
              Privacy Policy
            </a>
          </p>
        </CardFooter>
      </Card>
    )
  },
)
SignUpCard.displayName = 'SignUpCard'

export { SignUpCard }
