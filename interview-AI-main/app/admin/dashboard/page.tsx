import AdminDashboard from '@/components/admin-dashboard'
import { requirePageRole } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function AdminDashboardPage() {
  const user = await requirePageRole('ADMIN')

  return (
    <AdminDashboard
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: 'ADMIN',
        plan: user.plan,
      }}
    />
  )
}
