import crypto from 'crypto'
import bcrypt from 'bcryptjs'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'
import { normalizeRole, User, type UserRole } from '@/models/User'

export const SESSION_COOKIE_NAME = 'interviewai_session'
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000 // 7 days
const BCRYPT_SALT_ROUNDS = 12

export interface SessionPayload {
  userId: string
  role: UserRole
  exp: number
}

export interface AuthenticatedUser {
  id: string
  name: string
  email: string
  role: UserRole
  plan: 'free' | 'pro'
}

function getSessionSecret(): string {
  const secret = process.env.SESSION_SECRET
  if (!secret || secret.length < 32) {
    throw new Error('SESSION_SECRET environment variable is missing or too short.')
  }
  return secret
}

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_SALT_ROUNDS)
}

export async function verifyPassword(
  password: string,
  passwordHash: string,
): Promise<boolean> {
  return bcrypt.compare(password, passwordHash)
}

export function createSessionToken(userId: string, role: UserRole): string {
  const payload: SessionPayload = {
    userId,
    role,
    exp: Date.now() + SESSION_TTL_MS,
  }
  const encodedPayload = Buffer.from(JSON.stringify(payload), 'utf8').toString(
    'base64url',
  )
  const signature = crypto
    .createHmac('sha256', getSessionSecret())
    .update(encodedPayload)
    .digest('base64url')

  return `${encodedPayload}.${signature}`
}

export function verifySessionToken(token: string): SessionPayload | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 2) return null

    const [encodedPayload, providedSignature] = parts
    if (!encodedPayload || !providedSignature) return null

    const expectedSignature = crypto
      .createHmac('sha256', getSessionSecret())
      .update(encodedPayload)
      .digest('base64url')

    const providedBuf = Buffer.from(providedSignature, 'utf8')
    const expectedBuf = Buffer.from(expectedSignature, 'utf8')

    if (
      providedBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(providedBuf, expectedBuf)
    ) {
      return null
    }

    const decoded = JSON.parse(
      Buffer.from(encodedPayload, 'base64url').toString('utf8'),
    ) as SessionPayload

    if (!decoded.userId || !decoded.role || !decoded.exp) return null
    if (decoded.exp <= Date.now()) return null

    return decoded
  } catch {
    return null
  }
}

export async function setSessionCookie(
  userId: string,
  role: UserRole,
): Promise<void> {
  const token = createSessionToken(userId, role)
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: Math.floor(SESSION_TTL_MS / 1000),
  })
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies()
  cookieStore.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  })
}

export async function getAuthenticatedUser(): Promise<AuthenticatedUser | null> {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value
  if (!token) return null

  const session = verifySessionToken(token)
  if (!session) return null

  await connectToDatabase()

  const user = await User.findById(session.userId)
    .select('name email role plan')
    .lean()

  if (!user) return null

  return {
    id: user._id.toString(),
    name: user.name?.trim() || 'User',
    email: user.email,
    role: normalizeRole(user.role),
    plan: user.plan ?? 'free',
  }
}

export function getDashboardPathForRole(role: UserRole): string {
  if (role === 'ADMIN') return '/admin/dashboard'
  if (role === 'CANDIDATE') return '/candidate/dashboard'
  throw new Error('Invalid user role')
}

export async function requireApiRole(
  requiredRole: UserRole | 'admin' | 'candidate',
): Promise<
  | { user: AuthenticatedUser; error?: never }
  | { user?: never; error: NextResponse }
> {
  const user = await getAuthenticatedUser()
  if (!user) {
    return {
      error: NextResponse.json(
        { error: 'Authentication required.' },
        { status: 401 },
      ),
    }
  }
  if (normalizeRole(user.role) !== normalizeRole(requiredRole)) {
    return {
      error: NextResponse.json(
        { error: 'Forbidden: insufficient permissions for this resource.' },
        { status: 403 },
      ),
    }
  }
  return { user }
}

export async function requirePageRole(
  requiredRole: UserRole | 'admin' | 'candidate',
): Promise<AuthenticatedUser> {
  const user = await getAuthenticatedUser()
  if (!user) {
    redirect('/')
  }
  if (normalizeRole(user.role) !== normalizeRole(requiredRole)) {
    redirect(getDashboardPathForRole(user.role))
  }
  return user
}
