import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Question } from '@/models'

export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  await connectToDatabase()
  const questions = await Question.find({ isActive: true })
    .sort({ createdAt: -1 })
    .lean()

  return NextResponse.json({ questions })
}
