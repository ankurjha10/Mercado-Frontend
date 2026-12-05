'use client'

import { useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from './api'
import { useWishlist } from './queries'
import { useSession } from './session'
import { revalidateApi, useApiClient } from './swr'

function signInRedirectHref() {
  if (typeof window === 'undefined') return '/sign-in'
  const current = `${window.location.pathname}${window.location.search}`
  if (!current || current === '/sign-in' || current === '/create-account') return '/sign-in'
  return `/sign-in?next=${encodeURIComponent(current)}`
}

export function useWishlistActions() {
  const { session } = useSession()
  const { data: wishlist } = useWishlist()
  const { request } = useApiClient()
  const showToast = useToast()
  const router = useRouter()

  const wishlistedIds = useMemo(
    () => new Set((wishlist ?? []).map((item) => item.product.productId)),
    [wishlist],
  )

  const toggleWishlist = useCallback(
    async (productId: string, productName: string) => {
      if (!session) {
        showToast({ body: 'Sign in to save items to your wishlist.', type: 'info' })
        router.push(signInRedirectHref())
        return
      }
      const isWishlisted = wishlistedIds.has(productId)
      try {
        await request(`/api/wishlist/${encodeURIComponent(productId)}`, {
          method: isWishlisted ? 'DELETE' : 'POST',
        })
        await revalidateApi('/api/wishlist')
        showToast({
          body: isWishlisted
            ? `${productName} removed from wishlist.`
            : `${productName} saved to wishlist.`,
        })
      } catch (error) {
        showToast({ body: describeApiError(error), type: 'error' })
      }
    },
    [request, router, session, showToast, wishlistedIds],
  )

  const moveToCart = useCallback(
    async (productId: string, productName: string) => {
      if (!session) return
      try {
        await request(`/api/wishlist/${encodeURIComponent(productId)}/move-to-cart`, {
          method: 'POST',
        })
        await Promise.all([revalidateApi('/api/wishlist'), revalidateApi('/api/cart')])
        showToast({ body: `${productName} moved to your cart.` })
      } catch (error) {
        showToast({ body: describeApiError(error), type: 'error' })
      }
    },
    [request, session, showToast],
  )

  const clearWishlist = useCallback(async () => {
    if (!session) return
    try {
      await request('/api/wishlist', { method: 'DELETE' })
      await revalidateApi('/api/wishlist')
      showToast({ body: 'Wishlist cleared.' })
    } catch (error) {
      showToast({ body: describeApiError(error), type: 'error' })
    }
  }, [request, session, showToast])

  return useMemo(
    () => ({ wishlistedIds, toggleWishlist, moveToCart, clearWishlist }),
    [wishlistedIds, toggleWishlist, moveToCart, clearWishlist],
  )
}
