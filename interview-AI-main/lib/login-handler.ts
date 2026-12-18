import { NextResponse } from 'next/server'
import { connectToDatabase, isDatabaseError } from '@/lib/mongodb'
import {
  getDashboardPathForRole,
  setSessionCookie,
  verifyPassword,
} from '@/lib/auth'
import { normalizeRole, User, type UserRole } from '@/models/User'

export const dynamic = 'force-dynamic'

export async function handleRoleLogin(
  request: Request,
  expectedRole?: UserRole,
) {
  try {
    let body: { email?: unknown; password?: unknown; loginRole?: unknown }
    try {
      body = (await request.json()) as {
        email?: unknown
        password?: unknown
        loginRole?: unknown
      }
    } catch {
      return NextResponse.json(
        { error: 'Invalid request payload.' },
        { status: 400 },
      )
    }

    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''

    if (!email || !password) {
      return NextResponse.json(
        { error: 'Email and password are required.' },
        { status: 400 },
      )
    }

    await connectToDatabase()

    const user = await User.findOne({ email }).select('+passwordHash')
    if (!user || !user.passwordHash) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 },
      )
    }

    const isValid = await verifyPassword(password, user.passwordHash)
    if (!isValid) {
      return NextResponse.json(
        { error: 'Invalid email or password.' },
        { status: 401 },
      )
    }

    const resolvedRole = normalizeRole(user.role)
    const enforcedRole =
      expectedRole ||
      (typeof body.loginRole === 'string' &&
      (body.loginRole.toUpperCase() === 'ADMIN' ||
        body.loginRole.toUpperCase() === 'CANDIDATE')
        ? normalizeRole(body.loginRole)
        : undefined)

    if (enforcedRole && resolvedRole !== enforcedRole) {
      return NextResponse.json(
        {
          error:
            enforcedRole === 'ADMIN'
              ? 'Access denied: this account does not have Administrator privileges. Please use Candidate Login.'
              : 'Administrator accounts must sign in through Admin Login.',
        },
        { status: 403 },
      )
    }

    await setSessionCookie(user._id.toString(), resolvedRole)

    return NextResponse.json(
      {
        user: {
          id: user._id.toString(),
          name: user.name?.trim() || 'User',
          email: user.email,
          role: resolvedRole,
          plan: user.plan ?? 'free',
        },
        redirectTo: getDashboardPathForRole(resolvedRole),
      },
      { status: 200 },
    )
  } catch (error) {
    if (isDatabaseError(error)) {
      console.error(
        '[Auth Login DB Error]',
        error instanceof Error ? error.name : 'DatabaseError',
      )
      return NextResponse.json(
        { error: 'Unable to connect to the database. Please try again shortly.' },
        { status: 503 },
      )
    }

    console.error(
      '[Auth Login Error]',
      error instanceof Error ? error.name : 'UnknownError',
    )
    return NextResponse.json(
      { error: 'An unexpected server error occurred during sign-in.' },
      { status: 500 },
    )
  }
}
