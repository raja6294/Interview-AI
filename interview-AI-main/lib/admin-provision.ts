import bcrypt from 'bcryptjs'
import { connectToDatabase } from '@/lib/mongodb'
import { User, type UserRole } from '@/models/User'

const BCRYPT_SALT_ROUNDS = 12

export interface ProvisionAdminResult {
  created: boolean
  email: string
  message: string
}

/**
 * Resolves the role for public user registration.
 * Public sign-up is strictly restricted to the candidate role.
 */
export function resolvePublicRegistrationRole(): UserRole {
  return 'CANDIDATE'
}

/**
 * Explicitly provisions the initial administrator account from server environment variables.
 * Must be invoked intentionally as a controlled server-side operation (never on every startup).
 */
export async function provisionInitialAdmin(): Promise<ProvisionAdminResult> {
  if (typeof window !== 'undefined') {
    throw new Error('provisionInitialAdmin must only be executed on the server.')
  }

  const adminName = process.env.ADMIN_NAME?.trim()
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const adminPassword = process.env.ADMIN_PASSWORD

  if (!adminName || !adminEmail || !adminPassword) {
    throw new Error(
      'ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be configured in environment variables.',
    )
  }

  if (adminPassword === '<placeholder_for_strong_password>') {
    throw new Error(
      'ADMIN_PASSWORD is still set to its placeholder value. Configure a strong password before provisioning.',
    )
  }

  if (adminPassword.length < 8) {
    throw new Error('ADMIN_PASSWORD must be at least 8 characters long.')
  }

  await connectToDatabase()

  const existingByRole = await User.findOne({
    role: { $in: ['ADMIN', 'admin'] },
  }).lean()
  if (existingByRole) {
    return {
      created: false,
      email: existingByRole.email,
      message: 'An administrator account already exists.',
    }
  }

  const existingByEmail = await User.findOne({ email: adminEmail }).lean()
  if (existingByEmail) {
    throw new Error(
      'A non-admin account already exists with the configured ADMIN_EMAIL.',
    )
  }

  const passwordHash = await bcrypt.hash(adminPassword, BCRYPT_SALT_ROUNDS)

  await User.create({
    name: adminName,
    email: adminEmail,
    passwordHash,
    role: 'ADMIN',
    plan: 'pro',
    status: 'active',
  })

  return {
    created: true,
    email: adminEmail,
    message: 'Initial administrator account provisioned successfully.',
  }
}
