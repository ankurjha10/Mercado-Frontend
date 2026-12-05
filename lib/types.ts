export type Role = 'CUSTOMER' | 'SELLER' | 'ADMIN'

export const ROLE_OPTIONS: Role[] = ['CUSTOMER', 'SELLER', 'ADMIN']

export interface Session {
  token: string
  userId: string
  role: Role
  username: string
}

export interface LoginResponse {
  token: string
  id: string
  role?: Role
}

export interface UserProfile {
  userId: string
  name: string
  username: string
  email: string
  phoneNumber: string
  role: Role
  createdAt?: string
  updatedAt?: string
  active?: boolean
}

export interface RegisterResponse {
  id: string
  name: string
  username: string
  email: string
  phoneNumber: string
  role: Role
}

export interface Category {
  categoryId: string
  categoryName: string
  categoryDescription: string
}

export interface ProductSummary {
  productId: string
  productName: string
  productPrice: number
  productImage: string | null
  productCategory: string
  productStock?: number
  sellerId?: string
  storeName?: string
  averageRating?: number
  reviewCount?: number
}

export interface ProductImageItem {
  id: string
  imageUrl: string
  displayOrder: number
  isPrimary: boolean
}

export interface ProductDetail {
  productId: string
  productName: string
  productDescription: string
  categoryId?: string
  categoryName: string
  productPrice: number
  productStock: number
  productImage: string | null
  images?: ProductImageItem[]
  sellerId?: string
  storeName?: string
  averageRating?: number
  reviewCount?: number
}

export interface CartItem {
  cartItemId: string
  product: ProductSummary
  quantity: number
}

export interface Cart {
  cartId: string
  userId: string
  cartItems: CartItem[]
}

export interface WishlistItem {
  wishlistItemId: string
  addedAt: string
  product: ProductSummary
}

export interface Review {
  reviewId: string
  productId: string
  userId: string
  reviewerName: string
  rating: number
  title: string
  comment: string
  createdAt: string
  updatedAt: string
}

export interface ProductReviewSummary {
  averageRating: number
  totalReviews: number
  reviews: {
    content: Review[]
    totalElements?: number
    totalPages?: number
  }
}

export interface Address {
  addressId: string
  fullName: string
  phoneNumber: string
  addressLine1: string
  addressLine2?: string | null
  city: string
  state: string
  postalCode: string
  country: string
  default: boolean
}

export interface AddressPayload {
  fullName: string
  phoneNumber: string
  addressLine1: string
  addressLine2?: string
  city: string
  state: string
  postalCode: string
  country: string
  default?: boolean
}

export const ORDER_STATUSES = [
  'PENDING',
  'PROCESSING',
  'SHIPPED',
  'DELIVERED',
  'CANCELLED',
  'RETURNED',
] as const

export type OrderStatus = (typeof ORDER_STATUSES)[number]

export const RETURN_STATUSES = [
  'PENDING',
  'APPROVED',
  'REJECTED',
  'REFUNDED',
] as const

export type ReturnStatus = (typeof RETURN_STATUSES)[number]

export interface ReturnRequest {
  returnId: string
  orderId: string
  customerId: string
  reason: string
  status: ReturnStatus
  decisionNote?: string | null
  requestedAt: string
  processedAt?: string | null
}

export interface OrderItem {
  productId: string
  productName: string
  productImage: string | null
  sellerId?: string
  orderStatus?: string
  priceAtPurchase: number
  quantity: number
  subtotal: number
}

export interface Order {
  orderId: string
  customerId?: string
  orderStatus: OrderStatus
  paymentStatus?: string
  shippingAddress: string | Record<string, unknown> | null
  placedAt: string
  totalAmount: number
  orderItems: OrderItem[]
}

export interface SellerProfile {
  sellerId: string
  storeName: string
  storeDescription: string
  storeLogoUrl: string | null
  phoneNumber: string
  gstNumber: string
  verified: boolean
}

export interface AdminSeller {
  sellerId: string
  storeName: string
  storeDescription: string
  storeLogoUrl: string | null
  gstNumber: string
  verified: boolean
  phoneNumber: string
  ownerName: string
  ownerEmail: string
}

export interface AdminUser {
  userId: string
  name: string
  username?: string
  email: string
  phoneNumber?: string
  role: Role
  createdAt: string
  active?: boolean
}
