'use client'

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useSyncExternalStore,
  type ReactNode,
} from 'react'
import { ApiError, apiRequest } from './api'
import { ROLE_OPTIONS, type Role, type Session, type UserProfile } from './types'

const STORAGE_KEY = 'mercado.session'
const listeners = new Set<() => void>()

interface SessionContextValue {
  session: Session | null
  isHydrated: boolean
  signIn: (session: Session) => void
  signOut: () => void
}

const SessionContext = createContext<SessionContextValue | null>(null)

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function subscribeNoop() {
  return () => {}
}

function readRawSession() {
  try {
    return window.localStorage.getItem(STORAGE_KEY)
  } catch {
    return null
  }
}

function writeRawSession(value: Session | null) {
  try {
    if (value) window.localStorage.setItem(STORAGE_KEY, JSON.stringify(value))
    else window.localStorage.removeItem(STORAGE_KEY)
  } catch {
    // Storage can be unavailable (private mode, blocked cookies); the session then lasts for this page only.
  }
  listeners.forEach((listener) => listener())
}

function parseSession(raw: string | null): Session | null {
  if (!raw) return null
  try {
    const value = JSON.parse(raw) as Partial<Session>
    if (
      typeof value.token === 'string' &&
      typeof value.userId === 'string' &&
      typeof value.username === 'string' &&
      ROLE_OPTIONS.includes(value.role as Role)
    ) {
      return value as Session
    }
    return null
  } catch {
    return null
  }
}

export function normalizeRole(value: unknown): Role | null {
  if (typeof value !== 'string') return null
  const role = value.replace(/^ROLE_/, '').toUpperCase() as Role
  return ROLE_OPTIONS.includes(role) ? role : null
}

function extractClaimRole(claim: unknown): Role | null {
  if (typeof claim === 'string') return normalizeRole(claim)
  if (claim && typeof claim === 'object') {
    const record = claim as Record<string, unknown>
    return normalizeRole(record.authority ?? record.role)
  }
  return null
}

/**
 * Reads the role claim from a JWT payload. The signature is not verified here: the API enforces
 * authorization on every request, and this value only chooses which portal the UI shows.
 */
export function roleFromToken(token: string): Role {
  const payloadSegment = token.split('.')[1]
  if (!payloadSegment) return 'CUSTOMER'
  try {
    const base64 = payloadSegment.replace(/-/g, '+').replace(/_/g, '/')
    const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, '=')
    const payload = JSON.parse(atob(padded)) as Record<string, unknown>
    const claims = [
      payload.role,
      payload.userRole,
      payload.roles,
      payload.authorities,
      typeof payload.scope === 'string' ? payload.scope.split(' ') : payload.scope,
    ].flat(2)
    for (const claim of claims) {
      const role = extractClaimRole(claim)
      if (role) return role
    }
  } catch {
    return 'CUSTOMER'
  }
  return 'CUSTOMER'
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const raw = useSyncExternalStore(subscribe, readRawSession, () => null)
  const isHydrated = useSyncExternalStore(subscribeNoop, () => true, () => false)
  const session = useMemo(() => parseSession(raw), [raw])
  const token = session?.token ?? null
  const currentRole = session?.role
  const currentUserId = session?.userId
  const currentUsername = session?.username

  useEffect(() => {
    if (!token || !currentRole || !currentUserId || !currentUsername) return
    let cancelled = false
    apiRequest<UserProfile>('/api/profile', { token })
      .then((profile) => {
        if (cancelled) return
        const resolvedRole = normalizeRole(profile.role) ?? currentRole
        const nextUserId = profile.userId || currentUserId
        const nextUsername = profile.username || currentUsername
        if (
          resolvedRole !== currentRole ||
          nextUserId !== currentUserId ||
          nextUsername !== currentUsername
        ) {
          writeRawSession({
            token,
            role: resolvedRole,
            userId: nextUserId,
            username: nextUsername,
          })
        }
      })
      .catch((error: unknown) => {
        if (cancelled) return
        if (error instanceof ApiError && error.status === 401) {
          writeRawSession(null)
        }
      })
    return () => {
      cancelled = true
    }
  }, [token, currentRole, currentUserId, currentUsername])

  const value = useMemo<SessionContextValue>(
    () => ({
      session,
      isHydrated,
      signIn: (next) => writeRawSession(next),
      signOut: () => writeRawSession(null),
    }),
    [session, isHydrated],
  )

  return (
    <SessionContext.Provider value={value}>{children}</SessionContext.Provider>
  )
}

export function useSession() {
  const value = useContext(SessionContext)
  if (value == null) {
    throw new Error('useSession must be used inside SessionProvider')
  }
  return value
}
