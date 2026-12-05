'use client'

import { useApi, useApiList } from './swr'
import { useSession } from './session'
import type {
  Address,
  AdminSeller,
  AdminUser,
  Cart,
  Category,
  Order,
  ProductDetail,
  ProductReviewSummary,
  ProductSummary,
  ReturnRequest,
  SellerProfile,
  UserProfile,
  WishlistItem,
} from './types'

export function useProfile() {
  return useApi<UserProfile>('/api/profile', { requiresAuth: true })
}

export function useAddresses() {
  return useApiList<Address>('/api/address', { requiresAuth: true })
}

export function useCategories() {
  return useApiList<Category>('/api/categories/all-categories')
}

export function useProducts() {
  return useApiList<ProductSummary>('/api/products?size=100')
}

export function useSellerProducts() {
  return useApiList<ProductSummary>('/api/seller/products?size=100', { requiresAuth: true })
}

export function useProduct(productId: string | null) {
  return useApi<ProductDetail>(
    productId ? `/api/products/id/${encodeURIComponent(productId)}` : null,
  )
}

export function useProductReviews(productId: string | null) {
  return useApi<ProductReviewSummary>(
    productId ? `/api/reviews/product/${encodeURIComponent(productId)}?size=50` : null,
  )
}

export function useCart() {
  const { session } = useSession()
  return useApi<Cart>(session ? '/api/cart' : null, {
    requiresAuth: true,
  })
}

export function useWishlist() {
  const { session } = useSession()
  return useApiList<WishlistItem>(session ? '/api/wishlist?size=100' : null, {
    requiresAuth: true,
  })
}

export function useOrders() {
  return useApiList<Order>('/api/orders?size=100', { requiresAuth: true })
}

export function useOrder(orderId: string | null) {
  return useApi<Order>(
    orderId ? `/api/orders/${encodeURIComponent(orderId)}` : null,
    { requiresAuth: true },
  )
}

export function useOrderReturn(orderId: string | null) {
  return useApi<ReturnRequest>(
    orderId ? `/api/orders/${encodeURIComponent(orderId)}/return` : null,
    { requiresAuth: true },
  )
}

export function useSellerOrders(enabled = true) {
  return useApiList<Order>(enabled ? '/api/seller/orders?size=100' : null, { requiresAuth: true })
}

export function useSellerProfile() {
  return useApi<SellerProfile>('/api/seller/profile', { requiresAuth: true })
}

export function useAdminSellers() {
  return useApiList<AdminSeller>('/api/admin/sellers?size=100', { requiresAuth: true })
}

export function useAdminSeller(sellerId: string | null) {
  return useApi<AdminSeller>(
    sellerId ? `/api/admin/sellers/${encodeURIComponent(sellerId)}` : null,
    { requiresAuth: true },
  )
}

export function useAdminUsers() {
  return useApiList<AdminUser>('/api/admin/users?size=100', { requiresAuth: true })
}

export function useAdminOrders() {
  return useApiList<Order>('/api/admin/orders?size=100', { requiresAuth: true })
}

export function useAdminReturns() {
  return useApiList<ReturnRequest>('/api/admin/returns?size=100', { requiresAuth: true })
}
