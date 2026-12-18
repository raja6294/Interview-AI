import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Report } from '@/models'

export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await requireApiRole('admin')
  if (auth.error) return auth.error

  await connectToDatabase()

  const reports = await Report.find({})
    .sort({ createdAt: -1 })
    .populate('userId', 'name email')
    .populate('interviewId', 'title role type level difficulty durationMinutes status scheduledAt completedAt')
    .lean()

  return NextResponse.json({ reports })
}
