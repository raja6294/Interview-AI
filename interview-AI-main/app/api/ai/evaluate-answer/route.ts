import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { evaluateSingleAnswer, mapOpenAIError } from '@/lib/ai-engine'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const auth = await requireApiRole('CANDIDATE')
  if (auth.error) return auth.error

  try {
    const body = (await request.json()) as {
      question?: string
      answer?: string
      expectedConcepts?: string[]
      role?: string
      level?: string
      difficulty?: string
    }

    if (!body.question?.trim() || !body.answer?.trim()) {
      return NextResponse.json(
        { error: 'Both interview question and candidate answer are required.' },
        { status: 400 },
      )
    }

    const evaluation = await evaluateSingleAnswer({
      question: body.question.trim(),
      answer: body.answer.trim(),
      expectedConcepts: Array.isArray(body.expectedConcepts)
        ? body.expectedConcepts
        : [],
      role: body.role?.trim() || 'Software Engineer',
      level: body.level?.trim() || 'Mid-level',
      difficulty: body.difficulty || 'Medium',
    })

    return NextResponse.json(evaluation, { status: 200 })
  } catch (error) {
    const mapped = mapOpenAIError(error)
    console.error(`[AI Evaluate Answer Error] (${mapped.status})`)
    return NextResponse.json(
      { error: mapped.message },
      { status: mapped.status },
    )
  }
}
