const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const PHONE_PATTERN = /^\+?[0-9][0-9\s-]{6,17}$/
const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i
const USERNAME_PATTERN = /^[a-zA-Z0-9_.-]{3,32}$/

export function isEmail(value: string) {
  return EMAIL_PATTERN.test(value.trim())
}

export function isPhone(value: string) {
  return PHONE_PATTERN.test(value.trim())
}

export function isUuid(value: string) {
  return UUID_PATTERN.test(value.trim())
}

export function isUsername(value: string) {
  return USERNAME_PATTERN.test(value.trim())
}

export function isHttpUrl(value: string) {
  try {
    const url = new URL(value.trim())
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export const PASSWORD_MIN_LENGTH = 8
