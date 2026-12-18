import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Interview, Report, Response } from '@/models'

export const dynamic = 'force-dynamic'

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  const { id } = await context.params
  await connectToDatabase()

  const interview = await Interview.findOne({
    _id: id,
    $or: [{ candidateId: auth.user.id }, { userId: auth.user.id }],
  })

  if (!interview) {
    return NextResponse.json(
      { error: 'Interview not found.' },
      { status: 404 },
    )
  }

  await Promise.all([
    Response.deleteMany({ interviewId: interview._id, userId: auth.user.id }),
    Report.deleteMany({ interviewId: interview._id, userId: auth.user.id }),
    Interview.deleteOne({ _id: interview._id }),
  ])

  return NextResponse.json({ success: true })
}
