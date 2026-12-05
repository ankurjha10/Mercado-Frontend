const DEFAULT_API_BASE_URL = 'http://localhost:8080'

export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? DEFAULT_API_BASE_URL
).replace(/\/$/, '')

export const ALLOW_ADMIN_SIGNUP =
  process.env.NEXT_PUBLIC_ALLOW_ADMIN_SIGNUP === 'true'

export const LOW_STOCK_THRESHOLD = 10
