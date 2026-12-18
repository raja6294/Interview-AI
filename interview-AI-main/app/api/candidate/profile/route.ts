import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { User } from '@/models'

export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  await connectToDatabase()
  const user = await User.findById(auth.user.id)
    .select('name email role plan resumeName skills createdAt')
    .lean()

  return NextResponse.json({ profile: user })
}

export async function PATCH(request: Request) {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  const body = (await request.json()) as {
    name?: string
    resumeName?: string
    skills?: string[]
  }

  await connectToDatabase()

  const updates: Record<string, unknown> = {}
  if (typeof body.name === 'string' && body.name.trim()) {
    updates.name = body.name.trim().slice(0, 120)
  }
  if (typeof body.resumeName === 'string') {
    updates.resumeName = body.resumeName.trim()
  }
  if (Array.isArray(body.skills)) {
    updates.skills = body.skills.map((s) => s.trim()).filter(Boolean)
  }

  const updated = await User.findByIdAndUpdate(auth.user.id, updates, {
    new: true,
  })
    .select('name email role plan resumeName skills')
    .lean()

  return NextResponse.json({ profile: updated })
}
