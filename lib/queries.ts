'use client'

import { ApiError, apiRequest } from './api'
import { unwrapList, useApi, useApiList, useApiQuery, type PageResponse } from './swr'
import { useSession } from './session'
import type {
  AdminSeller,
  AdminUser,
  Cart,
  Category,
  Order,
  ProductDetail,
  ProductSummary,
  SellerProfile,
  UserProfile,
} from './types'

export function useProfile() {
  return useApi<UserProfile>('/api/profile', { requiresAuth: true })
}

export function useCategories() {
  return useApiList<Category>('/api/categories/all-categories')
}

export function useProducts() {
  return useApiList<ProductSummary>('/api/products?size=100')
}

export interface SellerProductsResult {
  products: ProductSummary[]
  isCatalogFallback: boolean
}

export function useSellerProducts() {
  return useApiQuery<SellerProductsResult>(
    '/api/seller/products?size=100',
    async (requestPath, requestToken) => {
      try {
        const payload = await apiRequest<ProductSummary[] | PageResponse<ProductSummary>>(
          requestPath,
          { token: requestToken },
        )
        return { products: unwrapList(payload), isCatalogFallback: false }
      } catch (error) {
        if (
          error instanceof ApiError &&
          (error.status === 404 || error.status === 405 || error.status === 501)
        ) {
          const fallback = await apiRequest<ProductSummary[] | PageResponse<ProductSummary>>(
            '/api/products?size=100',
            { token: requestToken },
          )
          return { products: unwrapList(fallback), isCatalogFallback: true }
        }
        throw error
      }
    },
    { requiresAuth: true },
  )
}

export function useProduct(productId: string | null) {
  return useApi<ProductDetail>(
    productId ? `/api/products/id/${encodeURIComponent(productId)}` : null,
  )
}

export function useCart() {
  const { session } = useSession()
  return useApi<Cart>(session ? `/api/cart/${encodeURIComponent(session.userId)}` : null, {
    requiresAuth: true,
  })
}

export function useOrders() {
  return useApiList<Order>('/api/orders', { requiresAuth: true })
}

export function useOrder(orderId: string | null) {
  return useApi<Order>(
    orderId ? `/api/orders/${encodeURIComponent(orderId)}` : null,
    { requiresAuth: true },
  )
}

export function useSellerOrders(enabled = true) {
  return useApiList<Order>(enabled ? '/api/seller/orders' : null, { requiresAuth: true })
}

export function useSellerProfile() {
  return useApi<SellerProfile>('/api/seller/profile', { requiresAuth: true })
}

export function useAdminSellers() {
  return useApiList<AdminSeller>('/api/admin/sellers', { requiresAuth: true })
}

export function useAdminSeller(sellerId: string | null) {
  return useApi<AdminSeller>(
    sellerId ? `/api/admin/sellers/${encodeURIComponent(sellerId)}` : null,
    { requiresAuth: true },
  )
}

export function useAdminUsers() {
  return useApiList<AdminUser>('/api/admin/users', { requiresAuth: true })
}
