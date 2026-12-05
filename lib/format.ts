import { LOW_STOCK_THRESHOLD } from './config'

const priceFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
})

const dateFormatter = new Intl.DateTimeFormat('en-IN', { dateStyle: 'medium' })

const dateTimeFormatter = new Intl.DateTimeFormat('en-IN', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export function formatPrice(amount: number) {
  return priceFormatter.format(amount)
}

export function formatDate(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : dateFormatter.format(date)
}

export function formatDateTime(value: string) {
  const date = new Date(value)
  return Number.isNaN(date.getTime()) ? value : dateTimeFormatter.format(date)
}

export function shortOrderId(orderId: string) {
  return `#${orderId.replace(/-/g, '').slice(0, 8).toUpperCase()}`
}

export function formatAddress(address: string | Record<string, unknown> | null) {
  if (!address) return 'No shipping address on file'
  if (typeof address === 'string') return address
  return Object.values(address)
    .filter((part): part is string | number => typeof part === 'string' || typeof part === 'number')
    .join(', ')
}

export type StockStatus = 'In Stock' | 'Low Stock' | 'Out of Stock'

export function getStockStatus(stock: number): StockStatus {
  if (stock <= 0) return 'Out of Stock'
  if (stock <= LOW_STOCK_THRESHOLD) return 'Low Stock'
  return 'In Stock'
}
