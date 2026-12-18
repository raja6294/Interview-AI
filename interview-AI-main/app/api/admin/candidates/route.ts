import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Interview, User } from '@/models'

export const dynamic = 'force-dynamic'

export async function GET(request: Request) {
  const auth = await requireApiRole('admin')
  if (auth.error) return auth.error

  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim().toLowerCase() || ''

  await connectToDatabase()

  const filter: Record<string, unknown> = {
    role: { $in: ['CANDIDATE', 'candidate'] },
  }
  if (q) {
    filter.$or = [
      { name: { $regex: q, $options: 'i' } },
      { email: { $regex: q, $options: 'i' } },
    ]
  }

  const [candidates, interviews] = await Promise.all([
    User.find(filter)
      .select('name email plan status resumeName skills createdAt')
      .sort({ createdAt: -1 })
      .lean(),
    Interview.find({})
      .select('userId candidateId role type status score scheduledAt completedAt')
      .sort({ createdAt: -1 })
      .lean(),
  ])

  const enriched = candidates.map((candidate) => {
    const cid = candidate._id.toString()
    const candidateInterviews = interviews.filter(
      (item) =>
        item.candidateId?.toString() === cid || item.userId?.toString() === cid,
    )
    const scored = candidateInterviews.filter(
      (item) => typeof item.score === 'number',
    )
    const averageScore =
      scored.length > 0
        ? Math.round(
            scored.reduce((sum, item) => sum + (item.score ?? 0), 0) /
              scored.length,
          )
        : null

    return {
      id: cid,
      name: candidate.name,
      email: candidate.email,
      plan: candidate.plan,
      status: candidate.status,
      resumeName: candidate.resumeName || '',
      skills: candidate.skills || [],
      createdAt: candidate.createdAt,
      totalInterviews: candidateInterviews.length,
      averageScore,
      history: candidateInterviews.slice(0, 5),
    }
  })

  return NextResponse.json({ candidates: enriched })
}
