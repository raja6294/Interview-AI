import CandidateDashboard from '@/components/candidate-dashboard'
import { requirePageRole } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function CandidateDashboardPage() {
  const user = await requirePageRole('CANDIDATE')

  return (
    <CandidateDashboard
      user={{
        id: user.id,
        name: user.name,
        email: user.email,
        role: 'CANDIDATE',
        plan: user.plan,
      }}
    />
  )
}
