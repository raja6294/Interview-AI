import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/auth'

export const dynamic = 'force-dynamic'

export async function GET() {
  try {
    const user = await getAuthenticatedUser()
    if (!user) {
      return NextResponse.json({ user: null }, { status: 401 })
    }

    return NextResponse.json({ user }, { status: 200 })
  } catch (error) {
    console.error(
      '[Auth Me Error]',
      error instanceof Error ? error.name : 'UnknownError',
    )
    return NextResponse.json(
      { user: null, error: 'Unable to verify session.' },
      { status: 500 },
    )
  }
}
