import fs from 'node:fs'
import path from 'node:path'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectToDatabase } from '../lib/mongodb'
import { User } from '../models/User'

function loadEnvLocal() {
  const envPath = path.resolve(process.cwd(), '.env.local')
  if (!fs.existsSync(envPath)) {
    throw new Error(`.env.local not found at ${envPath}`)
  }
  const content = fs.readFileSync(envPath, 'utf8')
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eqIdx = trimmed.indexOf('=')
    if (eqIdx === -1) continue
    const key = trimmed.slice(0, eqIdx).trim()
    const val = trimmed.slice(eqIdx + 1).trim()
    if (!process.env[key]) {
      process.env[key] = val
    }
  }
}

async function main() {
  loadEnvLocal()

  const adminName = process.env.ADMIN_NAME?.trim()
  const adminEmail = process.env.ADMIN_EMAIL?.trim().toLowerCase()
  const adminPassword = process.env.ADMIN_PASSWORD
  const shouldReset = process.argv.includes('--reset')

  if (!adminName || !adminEmail || !adminPassword) {
    throw new Error(
      'ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be configured in .env.local.',
    )
  }

  if (adminPassword === '<placeholder_for_strong_password>' || adminPassword.length < 8) {
    throw new Error(
      'ADMIN_PASSWORD must be at least 8 characters and not a placeholder.',
    )
  }

  await connectToDatabase()

  const existingByEmail = await User.findOne({ email: adminEmail }).select('+passwordHash')
  const existingAdmin = await User.findOne({
    role: { $in: ['ADMIN', 'admin'] },
  }).select('+passwordHash')

  if (existingByEmail) {
    if (existingByEmail.role !== 'ADMIN' && existingByEmail.role !== 'admin') {
      throw new Error(
        `A non-admin user already exists with ${adminEmail}. Refusing to promote automatically.`,
      )
    }

    if (!shouldReset) {
      console.log(
        `Admin account already exists for ${adminEmail}. Password was NOT overwritten.`,
      )
      console.log(
        'If you need to reset the password from .env.local, run: npm run seed:admin -- --reset',
      )
      return
    }

    existingByEmail.name = adminName
    existingByEmail.role = 'ADMIN'
    existingByEmail.passwordHash = await bcrypt.hash(adminPassword, 12)
    await existingByEmail.save()
    console.log(`Admin credentials securely reset for ${adminEmail}.`)
    return
  }

  if (existingAdmin) {
    if (!shouldReset) {
      console.log(
        `An Admin account already exists under a different email (${existingAdmin.email}).`,
      )
      console.log(
        'Did not create a duplicate Admin or overwrite it. To update it to ADMIN_EMAIL/ADMIN_PASSWORD from .env.local, run: npm run seed:admin -- --reset',
      )
      return
    }

    existingAdmin.name = adminName
    existingAdmin.email = adminEmail
    existingAdmin.role = 'ADMIN'
    existingAdmin.passwordHash = await bcrypt.hash(adminPassword, 12)
    await existingAdmin.save()
    console.log(`Existing Admin updated and password reset for ${adminEmail}.`)
    return
  }

  const passwordHash = await bcrypt.hash(adminPassword, 12)
  await User.create({
    name: adminName,
    email: adminEmail,
    passwordHash,
    role: 'ADMIN',
    plan: 'pro',
    status: 'active',
  })

  console.log(`Initial Admin account created for ${adminEmail} with role ADMIN.`)
}

main()
  .catch((error) => {
    console.error('[seed:admin error]', error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
  .finally(async () => {
    await mongoose.disconnect().catch(() => {})
  })
