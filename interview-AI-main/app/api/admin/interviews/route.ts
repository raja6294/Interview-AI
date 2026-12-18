import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Interview, Notification, User } from '@/models'

export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await requireApiRole('admin')
  if (auth.error) return auth.error

  await connectToDatabase()

  const interviews = await Interview.find({})
    .sort({ createdAt: -1 })
    .populate('candidateId', 'name email')
    .populate('userId', 'name email')
    .populate('createdBy', 'name email')
    .lean()

  return NextResponse.json({ interviews })
}

export async function POST(request: Request) {
  const auth = await requireApiRole('admin')
  if (auth.error) return auth.error

  try {
    const body = (await request.json()) as {
      candidateId?: string
      title?: string
      role?: string
      level?: string
      difficulty?: 'Easy' | 'Medium' | 'Hard'
      type?: 'Technical' | 'HR' | 'Behavioral' | 'Mixed'
      durationMinutes?: number
      scheduledAt?: string
      customQuestions?: string[]
      questionIds?: string[]
    }

    if (!body.candidateId || !body.role || !body.type) {
      return NextResponse.json(
        { error: 'Candidate, job role, and interview type are required.' },
        { status: 400 },
      )
    }

    await connectToDatabase()

    const candidate = await User.findOne({
      _id: body.candidateId,
      role: 'candidate',
    }).lean()

    if (!candidate) {
      return NextResponse.json(
        { error: 'Selected candidate was not found.' },
        { status: 404 },
      )
    }

    const scheduledDate = body.scheduledAt ? new Date(body.scheduledAt) : new Date()
    const customQuestions = Array.isArray(body.customQuestions)
      ? body.customQuestions.map((q) => q.trim()).filter(Boolean)
      : []

    const interview = await Interview.create({
      userId: candidate._id,
      candidateId: candidate._id,
      createdBy: auth.user.id,
      title: body.title?.trim() || `${body.role.trim()} — ${body.type}`,
      role: body.role.trim(),
      level: body.level?.trim() || 'Mid-level',
      difficulty: body.difficulty || 'Medium',
      type: body.type,
      durationMinutes: Number(body.durationMinutes) || 30,
      customQuestions,
      questionIds: Array.isArray(body.questionIds) ? body.questionIds : [],
      mode: 'assigned',
      status: 'scheduled',
      scheduledAt: scheduledDate,
      startedAt: scheduledDate,
    })

    await Notification.create({
      userId: candidate._id,
      interviewId: interview._id,
      title: 'New interview scheduled',
      message: `${auth.user.name} scheduled a ${interview.type} interview for ${interview.role} (${interview.durationMinutes} min).`,
      type: 'interview_assigned',
      read: false,
    })

    const populated = await Interview.findById(interview._id)
      .populate('candidateId', 'name email')
      .populate('userId', 'name email')
      .lean()

    return NextResponse.json({ interview: populated }, { status: 201 })
  } catch (error) {
    console.error(
      '[Admin Create Interview Error]',
      error instanceof Error ? error.name : 'UnknownError',
    )
    return NextResponse.json(
      { error: 'Unable to create interview.' },
      { status: 500 },
    )
  }
}
