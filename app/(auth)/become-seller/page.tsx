import type { Metadata } from 'next'
import { CreateAccountForm } from '@/components/mercado/create-account-form'

export const metadata: Metadata = {
  title: 'Become a seller',
}

export default function BecomeSellerPage() {
  return <CreateAccountForm accountType="SELLER" />
}
