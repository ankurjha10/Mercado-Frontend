'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Banner } from '@astryxdesign/core/Banner'
import { Button } from '@astryxdesign/core/Button'
import { Card } from '@astryxdesign/core/Card'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Link } from '@astryxdesign/core/Link'
import { useToast } from '@astryxdesign/core/Toast'
import { Heading, Text } from '@astryxdesign/core/Text'
import { TextInput } from '@astryxdesign/core/TextInput'
import { apiRequest, describeApiError } from '@/lib/api'
import { normalizeRole, roleFromToken, useSession } from '@/lib/session'
import type { LoginResponse, UserProfile } from '@/lib/types'
import { PasswordField } from './password-field'
import { roleHome } from './role-home'

function safeNextPath(next: string | null) {
  return next && next.startsWith('/') && !next.startsWith('//') ? next : null
}

export function SignInForm() {
  const router = useRouter()
  const showToast = useToast()
  const { signIn } = useSession()
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false)
  const [formError, setFormError] = useState<string | null>(null)
  const [isSubmitting, setIsSubmitting] = useState(false)

  const identifierError =
    hasAttemptedSubmit && identifier.trim() === '' ? 'Enter your username, email, or phone number.' : undefined
  const passwordError = hasAttemptedSubmit && password === '' ? 'Enter your password.' : undefined

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setHasAttemptedSubmit(true)
    setFormError(null)
    if (identifier.trim() === '' || password === '') return

    setIsSubmitting(true)
    try {
      const result = await apiRequest<LoginResponse>('/api/auth/login', {
        method: 'POST',
        body: { identifier: identifier.trim(), password },
      })
      let role = normalizeRole(result.role) ?? roleFromToken(result.token)
      let userId = result.id
      let username = identifier.trim()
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

  return (
    <HStack justify="center">
      <Card padding={6} width={440}>
        <form onSubmit={handleSubmit} noValidate>
          <VStack gap={5}>
            <VStack gap={1}>
              <Heading level={1}>Sign in</Heading>
              <Text type="supporting" color="secondary">
                Use your username, email, or phone number.
              </Text>
            </VStack>

            {formError ? (
              <Banner status="error" title="Sign in failed" description={formError} />
            ) : null}

            <TextInput
              label="Username, email, or phone"
              value={identifier}
              onChange={setIdentifier}
              status={identifierError ? { type: 'error', message: identifierError } : undefined}
              autoComplete="username"
              isRequired
              width="fill"
            />
            <PasswordField
              label="Password"
              value={password}
              onChange={setPassword}
              status={passwordError ? { type: 'error', message: passwordError } : undefined}
              autoComplete="current-password"
            />

            <Button
              type="submit"
              label="Sign in"
              variant="primary"
              width="fill"
              isLoading={isSubmitting}
            />

            <HStack gap={2} justify="center">
              <Text type="supporting" color="secondary">
                New to Mercado?
              </Text>
              <Link href="/create-account">
                <Text type="supporting" weight="semibold">
                  Create an account
                </Text>
              </Link>
            </HStack>
          </VStack>
        </form>
      </Card>
    </HStack>
  )
}
