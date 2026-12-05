'use client'

import { useCallback, useMemo } from 'react'
import { useRouter } from 'next/navigation'
import { useToast } from '@astryxdesign/core/Toast'
import { describeApiError } from './api'
import { useSession } from './session'
import { revalidateApi, useApiClient } from './swr'

function signInRedirectHref() {
  if (typeof window === 'undefined') return '/sign-in'
  const current = `${window.location.pathname}${window.location.search}`
  if (!current || current === '/sign-in' || current === '/create-account') return '/sign-in'
  return `/sign-in?next=${encodeURIComponent(current)}`
}

export function useCartActions() {
  const { session } = useSession()
  const { request } = useApiClient()
  const showToast = useToast()
  const router = useRouter()

  const requireSession = useCallback(() => {
    if (session) return session
    showToast({ body: 'Sign in to manage your cart.', type: 'info' })
    router.push(signInRedirectHref())
    return null
  }, [router, session, showToast])

  const addToCart = useCallback(
    async (productId: string, productName: string, quantity = 1) => {
      const active = requireSession()
      if (!active) return
      try {
        await request('/api/cart/add', {
          method: 'POST',
          body: { userId: active.userId, productId, quantity },
        })
        await revalidateApi('/api/cart')
        showToast({ body: `${productName} added to your cart.` })
      } catch (error) {
        showToast({ body: describeApiError(error), type: 'error' })
      }
    },
    [request, requireSession, showToast],
  )

  const removeFromCart = useCallback(
    async (cartItemId: string, productName: string) => {
      const active = requireSession()
      if (!active) return
      try {
        await request(
          `/api/cart/remove/${encodeURIComponent(active.userId)}/${encodeURIComponent(cartItemId)}`,
          { method: 'DELETE' },
        )
        await revalidateApi('/api/cart')
        showToast({ body: `${productName} removed from your cart.` })
      } catch (error) {
        showToast({ body: describeApiError(error), type: 'error' })
      }
    },
    [request, requireSession, showToast],
  )

  const updateCartQuantity = useCallback(
    async (
      cartItemId: string,
      productId: string,
      productName: string,
      currentQuantity: number,
      nextQuantity: number,
    ) => {
      const active = requireSession()
      if (!active) return
      if (nextQuantity <= 0) {
        await removeFromCart(cartItemId, productName)
        return
      }
      if (nextQuantity === currentQuantity) return
      try {
        if (nextQuantity > currentQuantity) {
          await request('/api/cart/add', {
            method: 'POST',
            body: {
              userId: active.userId,
              productId,
              quantity: nextQuantity - currentQuantity,
            },
          })
        } else {
          await request(
            `/api/cart/remove/${encodeURIComponent(active.userId)}/${encodeURIComponent(cartItemId)}`,
            { method: 'DELETE' },
          )
          await request('/api/cart/add', {
            method: 'POST',
            body: {
              userId: active.userId,
              productId,
              quantity: nextQuantity,
            },
          })
        }
        await revalidateApi('/api/cart')
      } catch (error) {
        await revalidateApi('/api/cart')
        showToast({ body: describeApiError(error), type: 'error' })
      }
    },
    [removeFromCart, request, requireSession, showToast],
  )

  const clearCart = useCallback(async () => {
    const active = requireSession()
    if (!active) return
    try {
      await request(`/api/cart/clear/${encodeURIComponent(active.userId)}`, {
        method: 'DELETE',
      })
      await revalidateApi('/api/cart')
      showToast({ body: 'Your cart was cleared.' })
    } catch (error) {
      showToast({ body: describeApiError(error), type: 'error' })
    }
  }, [request, requireSession, showToast])

  return useMemo(
    () => ({ addToCart, removeFromCart, updateCartQuantity, clearCart }),
    [addToCart, removeFromCart, updateCartQuantity, clearCart],
  )
}
