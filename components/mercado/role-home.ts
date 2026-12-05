import type { Role } from '@/lib/types'

export function roleHome(role: Role) {
  if (role === 'ADMIN') return '/admin'
  if (role === 'SELLER') return '/seller'
  return '/'
}
