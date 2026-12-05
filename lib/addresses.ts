'use client'

import { useCallback, useMemo, useSyncExternalStore } from 'react'
import { useSession } from './session'

export interface SavedAddressEntry {
  addressId: string
  label: string
}

const listeners = new Set<() => void>()

function storageKey(userId: string) {
  return `mercado.addresses.${userId}`
}

function subscribe(listener: () => void) {
  listeners.add(listener)
  window.addEventListener('storage', listener)
  return () => {
    listeners.delete(listener)
    window.removeEventListener('storage', listener)
  }
}

function readRaw(userId: string | null) {
  if (!userId) return null
  try {
    return window.localStorage.getItem(storageKey(userId))
  } catch {
    return null
  }
}

function writeRaw(userId: string, entries: SavedAddressEntry[]) {
  try {
    window.localStorage.setItem(storageKey(userId), JSON.stringify(entries))
  } catch {
    // Ignore storage failures in restricted browser modes.
  }
  listeners.forEach((listener) => listener())
}

function parseEntries(raw: string | null): SavedAddressEntry[] {
  if (!raw) return []
  try {
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is SavedAddressEntry =>
        Boolean(item) &&
        typeof item === 'object' &&
        typeof item.addressId === 'string' &&
        typeof item.label === 'string',
    )
  } catch {
    return []
  }
}

export function useSavedAddresses() {
  const { session } = useSession()
  const userId = session?.userId ?? null

  const raw = useSyncExternalStore(
    subscribe,
    () => readRaw(userId),
    () => null,
  )

  const addresses = useMemo(() => parseEntries(raw), [raw])

  const saveAddress = useCallback(
    (addressId: string, label: string) => {
      if (!userId) return
      const trimmedId = addressId.trim()
      const trimmedLabel = label.trim() || 'Saved address'
      const current = parseEntries(readRaw(userId))
      const withoutDup = current.filter((item) => item.addressId !== trimmedId)
      writeRaw(userId, [{ addressId: trimmedId, label: trimmedLabel }, ...withoutDup])
    },
    [userId],
  )

  const removeAddress = useCallback(
    (addressId: string) => {
      if (!userId) return
      const current = parseEntries(readRaw(userId))
      writeRaw(
        userId,
        current.filter((item) => item.addressId !== addressId),
      )
    },
    [userId],
  )

  return useMemo(
    () => ({ addresses, saveAddress, removeAddress }),
    [addresses, saveAddress, removeAddress],
  )
}
