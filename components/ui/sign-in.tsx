'use client'

import * as React from 'react'
import { Eye, EyeOff, KeyRound, Mail, Sparkles } from 'lucide-react'
import { useTheme } from 'next-themes'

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

const GoogleIcon = ({ className, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src="https://cdn.21st.dev/assets/mirror/a6/a60266dab17c1c00981c7077fa025aa84c92782e0657ca2f78b7f70cbb8d5a56.svg"
    alt="Google"
    className={className}
    {...props}
  />
)

const MicrosoftIcon = ({ className, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) => (
  // eslint-disable-next-line @next/next/no-img-element
  <img
    src="https://cdn.21st.dev/assets/mirror/72/726aa11548b3771591ccbd747f744fbc8acc6879594c14edc740f2c0a00f016b.svg"
    alt="Microsoft"
    className={className}
    {...props}
  />
)

const AppleIcon = ({ className, ...props }: React.ImgHTMLAttributes<HTMLImageElement>) => {
  const { resolvedTheme, theme } = useTheme()
  const activeTheme = resolvedTheme ?? theme
  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={`https://svgl.app/library/apple${activeTheme === 'dark' ? '_dark' : ''}.svg`}
      alt="Apple"
      className={className}
      {...props}
    />
  )
}

export interface AuthFormProps extends React.HTMLAttributes<HTMLDivElement> {
  title?: string
  description?: string
  error?: string | null
  isSubmitting?: boolean
  footerExtra?: React.ReactNode
  onEmailSubmit?: (data: { email: string; password?: string }) => void
  onSocialSignIn?: (provider: 'google' | 'microsoft' | 'apple' | 'sso') => void
  onEmailLink?: () => void
  onForgotPassword?: () => void
}

const AuthForm = React.forwardRef<HTMLDivElement, AuthFormProps>(
  (
    {
      className,
      title = 'Sign in with email',
      description = 'Sign in to access your Mercado orders, wishlist, and seller workspace.',
      error,
      isSubmitting = false,
      footerExtra,
      onEmailSubmit,
      onSocialSignIn,
      onEmailLink,
      onForgotPassword,
      ...props
    },
    ref,
  ) => {
    const [showPassword, setShowPassword] = React.useState(false)

    const handleFormSubmit = (event: React.FormEvent<HTMLFormElement>) => {
      event.preventDefault()
      const formData = new FormData(event.currentTarget)
      const email = String(formData.get('email') ?? '')
      const password = String(formData.get('password') ?? '')
      onEmailSubmit?.({ email, password })
    }

    return (
      <Card ref={ref} className={cn('w-full max-w-md mx-auto', className)} {...props}>
        <CardHeader className="text-left pb-4">
          <CardTitle className="text-2xl">{title}</CardTitle>
          <CardDescription>{description}</CardDescription>
        </CardHeader>
        <CardContent className="pb-4">
          <div className="space-y-3">
            <div className="space-y-1.5">
              <Label className="text-xs text-muted-foreground">Sign in with</Label>
              <div className="grid grid-cols-4 gap-2">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onSocialSignIn?.('google')}
                  disabled={isSubmitting}
                >
                  <GoogleIcon className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onSocialSignIn?.('microsoft')}
                  disabled={isSubmitting}
                >
                  <MicrosoftIcon className="size-4" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onSocialSignIn?.('apple')}
                  disabled={isSubmitting}
                >
                  <AppleIcon className="size-5" />
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => onSocialSignIn?.('sso')}
                  disabled={isSubmitting}
                >
                  <KeyRound className="h-5 w-5" />
                  <span className="ml-1.5">SSO</span>
                </Button>
              </div>
            </div>

            <div className="relative">
              <div className="absolute inset-0 flex items-center">
                <span className="w-full border-t border-border" />
              </div>
              <div className="relative flex justify-center text-xs uppercase">
                <span className="bg-card px-2 text-muted-foreground">or</span>
              </div>
            </div>

            {error ? (
              <div
                role="alert"
                className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm text-destructive"
              >
                {error}
              </div>
            ) : null}

            <form onSubmit={handleFormSubmit} className="space-y-3">
              <div className="space-y-1.5">
                <Label htmlFor="email">Email or username</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    name="email"
                    type="text"
                    autoComplete="username"
                    placeholder="name@example.com"
                    className="pl-9"
                    disabled={isSubmitting}
                    required
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label htmlFor="password">Password</Label>
                  <button
                    type="button"
                    onClick={() => onForgotPassword?.()}
                    className="text-sm font-medium text-primary hover:underline cursor-pointer"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    className="pl-9 pr-10"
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
              </div>
              <Button type="submit" className="w-full" disabled={isSubmitting}>
                {isSubmitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>
          </div>
        </CardContent>
        <CardFooter className="flex-col items-start space-y-3 pt-0">
          <Button
            type="button"
            variant="ghost"
            className="w-full h-9 text-muted-foreground"
            onClick={() => onEmailLink?.()}
            disabled={isSubmitting}
          >
            <Sparkles className="mr-2 h-4 w-4" />
            Or email me a link
          </Button>
          {footerExtra}
          <p className="text-xs text-muted-foreground text-center w-full">
            By logging in, you agree to our{' '}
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
AuthForm.displayName = 'AuthForm'

export { AuthForm }
