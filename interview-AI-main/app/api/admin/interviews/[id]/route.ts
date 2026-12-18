import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Interview, Notification, Report, Response } from '@/models'

export const dynamic = 'force-dynamic'

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole('admin')
  if (auth.error) return auth.error

  const { id } = await context.params
  await connectToDatabase()

  const interview = await Interview.findById(id)
    .populate('candidateId', 'name email resumeName skills')
    .populate('userId', 'name email resumeName skills')
    .lean()

  if (!interview) {
    return NextResponse.json({ error: 'Interview not found.' }, { status: 404 })
  }

  const [responses, report] = await Promise.all([
    Response.find({ interviewId: id }).sort({ createdAt: 1 }).lean(),
    Report.findOne({ interviewId: id }).lean(),
  ])

  return NextResponse.json({ interview, responses, report })
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole('admin')
  if (auth.error) return auth.error

  const { id } = await context.params
  const body = (await request.json()) as {
    status?: 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
    scheduledAt?: string
    interviewerNotes?: string
    recordQuestionPrompt?: string
    recordAnswerText?: string
    evaluation?: {
      overallScore: number
      technicalScore: number
      communicationScore: number
      answerRelevance: number
      confidenceFeedback: string
      aiAssessment: string
      interviewerFeedback: string
    }
  }

  await connectToDatabase()

  const interview = await Interview.findById(id)
  if (!interview) {
    return NextResponse.json({ error: 'Interview not found.' }, { status: 404 })
  }

  if (body.status) interview.status = body.status
  if (body.scheduledAt) interview.scheduledAt = new Date(body.scheduledAt)
  if (typeof body.interviewerNotes === 'string') {
    interview.interviewerNotes = body.interviewerNotes.trim()
  }

  if (body.recordQuestionPrompt && body.recordAnswerText) {
    await Response.create({
      interviewId: interview._id,
      userId: interview.candidateId || interview.userId,
      questionPrompt: body.recordQuestionPrompt.trim(),
      answerText: body.recordAnswerText.trim(),
      isFollowup: false,
    })
  }

  if (body.evaluation) {
    const overallScore = Math.min(100, Math.max(0, Number(body.evaluation.overallScore) || 0))
    const technicalScore = Math.min(100, Math.max(0, Number(body.evaluation.technicalScore) || overallScore))
    const communicationScore = Math.min(100, Math.max(0, Number(body.evaluation.communicationScore) || overallScore))
    const answerRelevance = Math.min(100, Math.max(0, Number(body.evaluation.answerRelevance) || overallScore))

    interview.score = overallScore
    interview.status = 'completed'
    interview.completedAt = new Date()

    await Report.findOneAndUpdate(
      { interviewId: interview._id },
      {
        interviewId: interview._id,
        userId: interview.candidateId || interview.userId,
        interviewerId: auth.user.id,
        overallScore,
        skillBreakdown: {
          technicalCorrectness: technicalScore,
          answerCompleteness: overallScore,
          communicationClarity: communicationScore,
          exampleQuality: answerRelevance,
        },
        answerRelevance,
        confidenceFeedback:
          body.evaluation.confidenceFeedback?.trim() ||
          'Confident and clear delivery.',
        aiAssessment:
          body.evaluation.aiAssessment?.trim() ||
          'AI assessment generated from candidate responses.',
        interviewerFeedback:
          body.evaluation.interviewerFeedback?.trim() ||
          interview.interviewerNotes ||
          'Evaluated by interviewer.',
        strengths: ['Clear problem breakdown', 'Relevant technical reasoning'],
        improvements: ['Lead with measurable impact earlier in responses'],
        summary:
          body.evaluation.interviewerFeedback?.trim() ||
          'Completed interviewer-led evaluation.',
      },
      { upsert: true, new: true },
    )

    await Notification.create({
      userId: interview.candidateId || interview.userId,
      interviewId: interview._id,
      title: 'Interview evaluation ready',
      message: `Your ${interview.role} interview report is ready (Score: ${overallScore}/100).`,
      type: 'evaluation_ready',
      read: false,
    })
  }

  await interview.save()

  return NextResponse.json({ interview })
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole('admin')
  if (auth.error) return auth.error

  const { id } = await context.params
  await connectToDatabase()

  const interview = await Interview.findByIdAndUpdate(
    id,
    { status: 'cancelled' },
    { new: true },
  )

  if (!interview) {
    return NextResponse.json({ error: 'Interview not found.' }, { status: 404 })
  }

  return NextResponse.json({ interview })
}
