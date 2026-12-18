import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Resume } from '@/models'
import { AIConfigurationError, generateInterviewQuestions } from '@/lib/ai-engine'

export const dynamic = 'force-dynamic'

export async function POST(request: Request) {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  try {
    const body = (await request.json()) as {
      role?: string
      level?: string
      type?: string
      difficulty?: 'Easy' | 'Medium' | 'Hard'
      count?: number
      language?: string
      useResume?: boolean
    }

    await connectToDatabase()
    const resumeDoc = body.useResume
      ? await Resume.findOne({ userId: auth.user.id }).lean()
      : null

    const questions = await generateInterviewQuestions({
      role: body.role?.trim() || 'Software Engineer',
      level: body.level?.trim() || 'Mid-level',
      type: body.type?.trim() || 'Technical',
      difficulty: body.difficulty || 'Medium',
      count: body.count ?? 4,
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

    return NextResponse.json({ questions })
  } catch (error) {
    if (error instanceof AIConfigurationError) {
      return NextResponse.json({ error: error.message }, { status: 503 })
    }
    console.error(
      '[AI Questions Error]',
      error instanceof Error ? error.name : 'UnknownError',
    )
    return NextResponse.json(
      { error: 'Failed to generate AI interview questions.' },
      { status: 500 },
    )
  }
}
