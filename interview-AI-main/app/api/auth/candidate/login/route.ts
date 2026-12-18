import { handleRoleLogin } from '@/lib/login-handler'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  return handleRoleLogin(request, 'CANDIDATE')
}
