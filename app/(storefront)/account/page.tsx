import type { Metadata } from 'next'
import { AccountPage } from '@/components/mercado/account-page'
import { RequireRole } from '@/components/mercado/require-role'
import { ROLE_OPTIONS } from '@/lib/types'

export const metadata: Metadata = {
  title: 'My account',
}

export default function Account() {
  return (
    <RequireRole allowed={ROLE_OPTIONS}>
      <AccountPage />
    </RequireRole>
  )
}
