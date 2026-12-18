import { NextResponse } from 'next/server'
import { connectToDatabase, isDatabaseError } from '@/lib/mongodb'
import {
  getDashboardPathForRole,
  hashPassword,
  setSessionCookie,
} from '@/lib/auth'
import { resolvePublicRegistrationRole } from '@/lib/admin-provision'
import { User } from '@/models/User'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  try {
    let body: {
      name?: unknown
      email?: unknown
      password?: unknown
      confirmPassword?: unknown
      role?: unknown
    }
    try {
      body = (await request.json()) as {
        name?: unknown
        email?: unknown
        password?: unknown
        confirmPassword?: unknown
        role?: unknown
      }
    } catch {
      return NextResponse.json(
        { error: 'Invalid request payload.' },
        { status: 400 },
      )
    }

    // Reject any attempt to register as ADMIN through the public signup API
    if (
      typeof body.role === 'string' &&
      body.role.trim().toUpperCase() !== 'CANDIDATE' &&
      body.role.trim() !== ''
    ) {
      return NextResponse.json(
        { error: 'Public registration as an Administrator is not permitted.' },
        { status: 403 },
      )
    }

    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const email =
      typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
    const password = typeof body.password === 'string' ? body.password : ''
    const confirmPassword =
      typeof body.confirmPassword === 'string' ? body.confirmPassword : undefined

    if (!name || name.length > 120) {
      return NextResponse.json(
        { error: 'Please enter a valid full name (1–120 characters).' },
        { status: 400 },
      )
    }

    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json(
        { error: 'Please enter a valid email address.' },
        { status: 400 },
      )
    }

    if (password.length < 8) {
      return NextResponse.json(
        { error: 'Password must be at least 8 characters long.' },
        { status: 400 },
      )
    }

    if (confirmPassword !== undefined && confirmPassword !== password) {
      return NextResponse.json(
        { error: 'Passwords do not match.' },
        { status: 400 },
      )
    }

    await connectToDatabase()

    const existingUser = await User.findOne({ email }).lean()
    if (existingUser) {
      return NextResponse.json(
        { error: 'An account with this email is already registered.' },
        { status: 409 },
      )
    }

    const passwordHash = await hashPassword(password)
    const role = resolvePublicRegistrationRole()

    const createdUser = await User.create({
      name,
      email,
      passwordHash,
      role,
      plan: 'free',
      status: 'active',
    })

    await setSessionCookie(createdUser._id.toString(), role)

    return NextResponse.json(
      {
        user: {
          id: createdUser._id.toString(),
          name: createdUser.name,
          email: createdUser.email,
          role,
          plan: createdUser.plan,
        },
        redirectTo: getDashboardPathForRole(role),
      },
      { status: 201 },
    )
  } catch (error) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      (error as { code?: number }).code === 11000
    ) {
      return NextResponse.json(
        { error: 'An account with this email is already registered.' },
        { status: 409 },
      )
    }

    if (isDatabaseError(error)) {
      console.error(
        '[Auth Signup DB Error]',
        error instanceof Error ? error.name : 'DatabaseError',
      )
      return NextResponse.json(
        { error: 'Unable to connect to the database. Please try again shortly.' },
        { status: 503 },
      )
    }

    console.error(
      '[Auth Signup Error]',
      error instanceof Error ? error.name : 'UnknownError',
    )
    return NextResponse.json(
      { error: 'An unexpected server error occurred during registration.' },
      { status: 500 },
    )
  }
}
