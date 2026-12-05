import type { Metadata } from 'next'
import { AdminCategories } from '@/components/mercado/admin/admin-categories'

export const metadata: Metadata = {
  title: 'Categories',
}

export default function AdminCategoriesPage() {
  return <AdminCategories />
}
