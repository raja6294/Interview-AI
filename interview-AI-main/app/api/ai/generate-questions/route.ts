import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Question, Resume } from '@/models'
import {
  generateInterviewQuestions,
  isQuotaOrBillingError,
  mapOpenAIError,
} from '@/lib/ai-engine'
import { getCuratedFallbackQuestions } from '@/lib/question-bank'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const auth = await requireApiRole('CANDIDATE')
  if (auth.error) return auth.error

  const body = (await request.json()) as {
    role?: string
    level?: string
    category?: string
    type?: string
    difficulty?: 'Easy' | 'Medium' | 'Hard'
    count?: number
    language?: string
    useResume?: boolean
  }

  const role = body.role?.trim() || 'Frontend Engineer'
  const level = body.level?.trim() || 'Mid-level'
  const category = body.category?.trim() || body.type?.trim() || 'Technical'
  const difficulty: 'Easy' | 'Medium' | 'Hard' = body.difficulty || 'Medium'
  const count = Math.max(5, body.count ?? 5)

  await connectToDatabase()

  try {
    const resumeDoc = body.useResume
      ? await Resume.findOne({ userId: auth.user.id }).lean()
      : null

    const generated = await generateInterviewQuestions({
      role,
      level,
      type: category,
      difficulty,
      count,
      language: body.language || 'English',
      resume: resumeDoc
        ? {
            skills: resumeDoc.skills,
            projects: resumeDoc.projects,
            experience: resumeDoc.experience,
            education: resumeDoc.education,
          }
        : null,
    })

    const questions = generated.map((q, idx) => ({
      id: `q${idx + 1}`,
      question: q.prompt,
      difficulty: q.difficulty || difficulty,
      category,
      expectedConcepts: Array.isArray(q.expectedConcepts)
        ? q.expectedConcepts
        : [],
    }))

    return NextResponse.json({
      success: true,
      mode: 'ai',
      questions,
    })
  } catch (error) {
    if (isQuotaOrBillingError(error)) {
      const dbQuestions = await Question.find({
        isActive: true,
        role: { $regex: role, $options: 'i' },
      })
        .limit(count)
        .lean()

      const questions = getCuratedFallbackQuestions({
        role,
        category,
        difficulty,
        count,
        dbQuestions,
      })

      return NextResponse.json({
        success: true,
        mode: 'question-bank',
        notice:
          'OpenAI API credits are unavailable (insufficient_quota). Switched to curated Question Bank Mode.',
        questions,
      })
    }

    const mapped = mapOpenAIError(error)
    console.error(`[AI Generate Questions Error] (${mapped.status}: ${mapped.code})`)
    return NextResponse.json(
      { success: false, error: mapped.message, code: mapped.code },
      { status: mapped.status },
    )
  }
}
