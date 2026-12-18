import { redirect } from 'next/navigation'
import InterviewApp from '@/components/interview-app'
import { getAuthenticatedUser, getDashboardPathForRole } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export default async function Page() {
  const user = await getAuthenticatedUser()
  if (user) {
    redirect(getDashboardPathForRole(user.role))
  }

  return <InterviewApp />
}
