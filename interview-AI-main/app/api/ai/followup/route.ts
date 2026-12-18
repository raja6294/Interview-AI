import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { generateAdaptiveFollowup, mapOpenAIError } from '@/lib/ai-engine'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  try {
    const body = (await request.json()) as {
      role?: string
      level?: string
      type?: string
      currentDifficulty?: 'Easy' | 'Medium' | 'Hard'
      previousQuestion?: string
      previousAnswer?: string
      language?: string
    }

    if (!body.previousQuestion || !body.previousAnswer) {
      return NextResponse.json(
        { error: 'Previous question and answer are required.' },
        { status: 400 },
      )
    }

    const result = await generateAdaptiveFollowup({
      role: body.role || 'Software Engineer',
      level: body.level || 'Mid-level',
      type: body.type || 'Technical',
      currentDifficulty: body.currentDifficulty || 'Medium',
      previousQuestion: body.previousQuestion,
      previousAnswer: body.previousAnswer,
      language: body.language || 'English',
    })

    return NextResponse.json(result)
  } catch (error) {
    const mapped = mapOpenAIError(error)
    console.error(`[AI Followup Error] (${mapped.status})`)
    return NextResponse.json({ error: mapped.message }, { status: mapped.status })
  }
}
