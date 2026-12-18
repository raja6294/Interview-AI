import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Interview, Report, User } from '@/models'

export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await requireApiRole('admin')
  if (auth.error) return auth.error

  await connectToDatabase()

  const [
    totalCandidates,
    totalInterviews,
    upcomingInterviews,
    completedInterviews,
    reports,
  ] = await Promise.all([
    User.countDocuments({ role: { $in: ['CANDIDATE', 'candidate'] } }),
    Interview.countDocuments({}),
    Interview.countDocuments({ status: { $in: ['scheduled', 'in_progress'] } }),
    Interview.countDocuments({ status: 'completed' }),
    Report.find({}).select('overallScore skillBreakdown').lean(),
  ])

  const reportedInterviewCount = reports.length
  const pendingEvaluations = Math.max(
    0,
    completedInterviews - reportedInterviewCount,
  )

  const avgScore =
    reports.length > 0
      ? Math.round(
          reports.reduce((sum, r) => sum + r.overallScore, 0) / reports.length,
        )
      : 0

  const avgTechnical =
    reports.length > 0
      ? Math.round(
          reports.reduce(
            (sum, r) => sum + (r.skillBreakdown?.technicalCorrectness ?? 0),
            0,
          ) / reports.length,
        )
      : 0

  const avgCommunication =
    reports.length > 0
      ? Math.round(
          reports.reduce(
            (sum, r) => sum + (r.skillBreakdown?.communicationClarity ?? 0),
            0,
          ) / reports.length,
        )
      : 0

  const completionRate =
    totalInterviews > 0
      ? Math.round((completedInterviews / totalInterviews) * 100)
      : 0

  return NextResponse.json({
    stats: {
      totalCandidates,
      totalInterviews,
      upcomingInterviews,
      completedInterviews,
      pendingEvaluations,
      avgScore,
      avgTechnical,
      avgCommunication,
      completionRate,
    },
  })
}
