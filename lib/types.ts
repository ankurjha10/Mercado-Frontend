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
}

export interface ProductDetail {
  productId: string
  productName: string
  productDescription: string
  categoryName: string
  productPrice: number
  productStock: number
  productImage: string | null
}

export interface CartProduct {
  productId: string
  productName: string
  productPrice: number
  productImage: string | null
  productCategory: string
}

export interface CartItem {
  cartItemId: string
  product: CartProduct
  quantity: number
}

export interface Cart {
  cartId: string
  userId: string
  cartItems: CartItem[]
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

export interface OrderItem {
  productId: string
  productName: string
  productImage: string | null
  priceAtPurchase: number
  quantity: number
  subtotal: number
}

export interface Order {
  orderId: string
  orderStatus: OrderStatus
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
  isVerified: boolean
}

export interface AdminSeller {
  sellerId: string
  storeName: string
  storeDescription: string
  storeLogoUrl: string | null
  gstNumber: string
  isVerified: boolean
  phoneNumber: string
  ownerName: string
  ownerEmail: string
}

export interface AdminUser {
  userId: string
  name: string
  email: string
  role: Role
  createdAt: string
}

export interface UploadedImage {
  url: string
  publicId: string | null
}
