'use client'

import type { ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { Button } from '@astryxdesign/core/Button'
import { EmptyState } from '@astryxdesign/core/EmptyState'
import { HStack, VStack } from '@astryxdesign/core/Layout'
import { Skeleton } from '@astryxdesign/core/Skeleton'
import { useSession } from '@/lib/session'
import type { Role } from '@/lib/types'
import { roleHome } from './role-home'

export function RequireRole({
  allowed,
  children,
}: {
  allowed: readonly Role[]
  children: ReactNode
}) {
  const { session, isHydrated } = useSession()
  const pathname = usePathname()

  if (!isHydrated) {
    return (
      <VStack gap={4}>
        <Skeleton height={40} width={240} />
        <Skeleton height={220} />
      </VStack>
    )
  }

  if (!session) {
    const nextHref =
      pathname && pathname !== '/sign-in' && pathname !== '/create-account'
        ? `/sign-in?next=${encodeURIComponent(pathname)}`
        : '/sign-in'

    return (
      <EmptyState
        title="Sign in to continue"
        description="This page needs an account. Sign in to pick up where you left off."
        actions={
          <HStack gap={2}>
            <Button label="Sign in" variant="primary" href={nextHref} />
            <Button label="Create account" variant="secondary" href="/create-account" />
          </HStack>
        }
      />
    )
  }

  if (!allowed.includes(session.role)) {
    return (
      <EmptyState
        title="This workspace is not available"
        description="Your account does not have access to this area. Use the workspace that matches your role."
        actions={<Button label="Go to your workspace" variant="primary" href={roleHome(session.role)} />}
      />
    )
  }

  return children
}
