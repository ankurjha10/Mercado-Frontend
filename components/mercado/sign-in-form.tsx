'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Store } from 'lucide-react'
import { useToast } from '@astryxdesign/core/Toast'
import { AuthSplitShell } from '@/components/mercado/auth-split-shell'
import { roleHome } from '@/components/mercado/role-home'
import { AuthForm } from '@/components/ui/sign-in'
import { apiRequest, describeApiError } from '@/lib/api'
import { normalizeRole, roleFromToken, useSession } from '@/lib/session'
import type { LoginResponse, UserProfile } from '@/lib/types'

function safeNextPath(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : null
}

export function SignInForm() {
  const router = useRouter()
  const showToast = useToast()
  const { signIn } = useSession()

  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  async function handleEmailSubmit(data: { email: string; password?: string }) {
    const identifier = data.email.trim()
    const password = data.password ?? ''
    setFormError(null)
    if (!identifier || !password) {
      setFormError('Please enter your email or username and password.')
      return
    }

    setIsSubmitting(true)
    try {
      const result = await apiRequest<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: { identifier, password },
      })
      let role = normalizeRole(result.role) ?? roleFromToken(result.token)
      let userId = result.id
      let username = identifier
      try {
        const profile = await apiRequest<UserProfile>('/api/profile', { token: result.token })
        role = normalizeRole(profile.role) ?? role
        userId = profile.userId || userId
        username = profile.username || username
      } catch {
        // Fall back to login response / JWT claims if /api/profile is unavailable.
      }
      signIn({
        token: result.token,
        userId,
        role,
        username,
      })
      showToast({ body: 'Welcome back to Mercado.' })
      const next = safeNextPath(new URLSearchParams(window.location.search).get('next'))
      router.push(next ?? roleHome(role))
    } catch (error) {
      setFormError(describeApiError(error))
    } finally {
      setIsSubmitting(false)
    }
  }

  function handleSocialSignIn(provider: 'google' | 'microsoft' | 'apple' | 'sso') {
    const label = provider === 'sso' ? 'SSO' : provider.charAt(0).toUpperCase() + provider.slice(1)
    showToast({
      body: `${label} sign-in is not configured on this server yet. Please sign in with your email and password.`,
    })
  }

  function handleEmailLink() {
    showToast({
      body: 'Email sign-in links are not configured on this server yet. Please sign in with your password.',
    })
  }

  function handleForgotPassword() {
    showToast({
      body: 'Self-service password reset is not available yet. Contact support for assistance.',
    })
  }

  return (
    <AuthSplitShell
      badge="Welcome back"
      headline="Every verified storefront and order, in one place."
      subline="Sign in to track active deliveries, manage your wishlist, or jump straight into your seller portal."
    >
      <AuthForm
        className="shadow-xl"
        error={formError}
        isSubmitting={isSubmitting}
        onEmailSubmit={handleEmailSubmit}
        onSocialSignIn={handleSocialSignIn}
        onEmailLink={handleEmailLink}
        onForgotPassword={handleForgotPassword}
        footerExtra={
          <div className="w-full space-y-2.5 text-center">
            <p className="text-sm text-muted-foreground">
              New to Mercado?{' '}
              <Link href="/create-account" className="font-medium text-primary hover:underline">
                Create customer account
              </Link>
            </p>
            <div className="border-t pt-2.5 text-xs text-muted-foreground flex items-center justify-center gap-1.5">
              <Store className="h-3.5 w-3.5 text-primary" />
              <span>Selling on Mercado?</span>
              <Link href="/become-seller" className="font-medium text-primary hover:underline">
                Become a Seller
              </Link>
            </div>
          </div>
        }
      />
    </AuthSplitShell>
  )
}
