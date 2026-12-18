import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Interview, Notification, Report, Response, Resume, User } from '@/models'

export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  await connectToDatabase()

  const userFilter = {
    $or: [{ candidateId: auth.user.id }, { userId: auth.user.id }],
  }

  const [profile, resume, interviews, reports, responses, notifications] =
    await Promise.all([
      User.findById(auth.user.id)
        .select('name email role plan resumeName skills createdAt')
        .lean(),
      Resume.findOne({ userId: auth.user.id }).lean(),
      Interview.find(userFilter)
        .sort({ createdAt: -1 })
        .populate('createdBy', 'name email')
        .lean(),
      Report.find({ userId: auth.user.id })
        .sort({ createdAt: -1 })
        .populate('interviewId', 'title role type level difficulty durationMinutes completedAt')
        .lean(),
      Response.find({ userId: auth.user.id })
        .sort({ createdAt: 1 })
        .lean(),
      Notification.find({ userId: auth.user.id })
        .sort({ createdAt: -1 })
        .limit(20)
        .lean(),
    ])

  const completed = interviews.filter((i) => i.status === 'completed')
  const assignedUpcoming = interviews.filter(
    (i) =>
      i.mode === 'assigned' &&
      (i.status === 'scheduled' || i.status === 'in_progress'),
  )
  const avgScore =
    reports.length > 0
      ? Math.round(
          reports.reduce((sum, r) => sum + r.overallScore, 0) / reports.length,
        )
      : 0

  return NextResponse.json({
    profile: profile
      ? {
          id: profile._id.toString(),
          name: profile.name,
          email: profile.email,
          plan: profile.plan,
          resumeName: profile.resumeName || '',
          skills: profile.skills || [],
        }
      : auth.user,
    resume,
    stats: {
      totalSessions: completed.length,
      upcomingAssigned: assignedUpcoming.length,
      avgScore,
      unreadNotifications: notifications.filter((n) => !n.read).length,
    },
    interviews,
    reports,
    responses,
    notifications,
  })
}
