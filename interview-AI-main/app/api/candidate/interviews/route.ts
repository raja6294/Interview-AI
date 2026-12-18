import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Interview } from '@/models'

export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  await connectToDatabase()

  const interviews = await Interview.find({
    $or: [{ candidateId: auth.user.id }, { userId: auth.user.id }],
  })
    .sort({ createdAt: -1 })
    .populate('createdBy', 'name email')
    .lean()

  return NextResponse.json({ interviews })
}

export async function POST(request: Request) {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  const body = (await request.json()) as {
    role?: string
    level?: string
    difficulty?: 'Easy' | 'Medium' | 'Hard'
    type?: 'Technical' | 'HR' | 'Behavioral' | 'General' | 'Mixed'
    durationMinutes?: number
    resumeName?: string
    customQuestions?: string[]
  }

  await connectToDatabase()

  const interview = await Interview.create({
    userId: auth.user.id,
    candidateId: auth.user.id,
    title: `${body.role?.trim() || 'Frontend Engineer'} — AI Practice`,
    role: body.role?.trim() || 'Frontend Engineer',
    level: body.level?.trim() || 'Mid-level',
    difficulty: body.difficulty || 'Medium',
    type: body.type || 'Technical',
    durationMinutes: Number(body.durationMinutes) || 20,
    resumeName: body.resumeName?.trim() || '',
    customQuestions: Array.isArray(body.customQuestions)
      ? body.customQuestions
      : [],
    mode: 'practice',
    status: 'in_progress',
    startedAt: new Date(),
  })

  return NextResponse.json({ interview }, { status: 201 })
}
