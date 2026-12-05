'use client'

import { useMemo } from 'react'
import useSWR, { mutate, type SWRConfiguration } from 'swr'
import { apiRequest, ApiError, type ApiRequestOptions } from './api'
import { useSession } from './session'

export const API_CACHE_KEY = 'mercado-api'

export type ApiCacheKey = readonly [typeof API_CACHE_KEY, string, string | null]

interface UseApiOptions<T> extends SWRConfiguration<T, ApiError> {
  requiresAuth?: boolean
}

export interface PageResponse<T> {
  content: T[]
}

export function unwrapList<T>(value: T[] | PageResponse<T> | null | undefined): T[] {
  if (Array.isArray(value)) return value
  if (value && typeof value === 'object' && Array.isArray(value.content)) {
    return value.content
  }
  return []
}

export function useApiQuery<T>(
  path: string | null,
  fetcher: (requestPath: string, requestToken: string | null) => Promise<T>,
  { requiresAuth = false, ...config }: UseApiOptions<T> = {},
) {
  const { session } = useSession()
  const token = session?.token ?? null
  const key: ApiCacheKey | null =
    path === null || (requiresAuth && token === null)
      ? null
      : [API_CACHE_KEY, path, token]

  return useSWR<T, ApiError, ApiCacheKey | null>(
    key,
    ([, requestPath, requestToken]) => fetcher(requestPath, requestToken),
    { revalidateOnFocus: false, shouldRetryOnError: false, ...config },
  )
}

export function useApi<T>(path: string | null, options: UseApiOptions<T> = {}) {
  return useApiQuery<T>(
    path,
    (requestPath, requestToken) => apiRequest<T>(requestPath, { token: requestToken }),
    options,
  )
}

/** Fetches a list endpoint, unwrapping Spring Data Page payloads (`{ content: [...] }`) into an array. */
export function useApiList<T>(path: string | null, options: UseApiOptions<T[]> = {}) {
  return useApiQuery<T[]>(
    path,
    async (requestPath, requestToken) =>
      unwrapList(await apiRequest<T[] | PageResponse<T>>(requestPath, { token: requestToken })),
    options,
  )
}

/** Refetches every cached API response whose path starts with the given prefix. */
export function revalidateApi(pathPrefix: string) {
  return mutate(
    (key) =>
      Array.isArray(key) &&
      key[0] === API_CACHE_KEY &&
      typeof key[1] === 'string' &&
      key[1].startsWith(pathPrefix),
  )
}

export function useApiClient() {
  const { session } = useSession()
  const token = session?.token ?? null

  return useMemo(
    () => ({
      request: <R,>(path: string, options: Omit<ApiRequestOptions, 'token'> = {}) =>
        apiRequest<R>(path, { ...options, token }),
    }),
    [token],
  )
}
