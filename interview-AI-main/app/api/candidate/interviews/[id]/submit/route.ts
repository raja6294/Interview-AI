import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Interview, Report, Response } from '@/models'
import {
  computeSpeechDeliveryScore,
  evaluateInterviewAnswers,
  mapOpenAIError,
  type AnswerSubmissionInput,
} from '@/lib/ai-engine'

export const dynamic = 'force-dynamic'

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  const { id } = await context.params
  const body = (await request.json()) as {
    answers?: (AnswerSubmissionInput & {
      transcript?: string
      difficulty?: string
      isFollowup?: boolean
    })[]
  }

  if (!Array.isArray(body.answers) || body.answers.length === 0) {
    return NextResponse.json(
      { error: 'Please submit at least one response.' },
      { status: 400 },
    )
  }

  await connectToDatabase()

  const interview = await Interview.findOne({
    _id: id,
    $or: [{ candidateId: auth.user.id }, { userId: auth.user.id }],
  })

  if (!interview) {
    return NextResponse.json(
      { error: 'Interview not found for your account.' },
      { status: 404 },
    )
  }

  try {
    const evaluation = await evaluateInterviewAnswers({
      role: interview.role,
      level: interview.level,
      type: interview.type,
      answers: body.answers,
    })

    const speech = computeSpeechDeliveryScore(body.answers)

    const savedResponses = await Promise.all(
      body.answers.map((entry, idx) => {
        const qEval = evaluation.perQuestionFeedback[idx]
        return Response.create({
          interviewId: interview._id,
          userId: auth.user.id,
          questionPrompt: entry.questionPrompt.trim(),
          answerText: entry.answerText.trim(),
          transcript: entry.transcript?.trim() || entry.answerText.trim(),
          difficulty: entry.difficulty || interview.difficulty,
          isFollowup: Boolean(entry.isFollowup),
          audioDurationSeconds: entry.audioDurationSeconds,
          speakingPaceWpm: entry.speakingPaceWpm,
          fillerWordCount: entry.fillerWordCount,
          pauseCount: entry.pauseCount,
          score: qEval?.score ?? evaluation.overallScore,
          feedback: qEval?.feedback || evaluation.aiAssessment,
          correctlyExplainedConcepts: qEval?.correctlyExplainedConcepts || [],
          missingConcepts: qEval?.missingConcepts || [],
          incorrectExplanations: qEval?.incorrectExplanations || [],
          tags: ['Semantic AI Evaluation'],
        })
      }),
    )

    interview.status = 'completed'
    interview.score = evaluation.overallScore
    interview.completedAt = new Date()
    await interview.save()

    const report = await Report.findOneAndUpdate(
      { interviewId: interview._id },
      {
        interviewId: interview._id,
        userId: auth.user.id,
        overallScore: evaluation.overallScore,
        skillBreakdown: {
          technicalCorrectness: evaluation.weightedBreakdown.technicalKnowledge.score ?? 0,
          answerCompleteness: evaluation.weightedBreakdown.answerStructure.score ?? 0,
          communicationClarity: evaluation.weightedBreakdown.communication.score ?? 0,
          exampleQuality: evaluation.weightedBreakdown.answerRelevance.score ?? 0,
        },
        weightedBreakdown: evaluation.weightedBreakdown,
        answerRelevance: evaluation.weightedBreakdown.answerRelevance.score ?? 0,
        confidenceFeedback:
          evaluation.weightedBreakdown.videoPresentation.reason,
        aiAssessment: evaluation.aiAssessment,
        strongestAreas: evaluation.strongestAreas,
        weakestAreas: evaluation.weakestAreas,
        correctlyExplainedConcepts: evaluation.correctlyExplainedConcepts,
        missingTechnicalConcepts: evaluation.missingTechnicalConcepts,
        incorrectExplanations: evaluation.incorrectExplanations,
        communicationFeedback: evaluation.communicationFeedback,
        recommendedTopics: evaluation.recommendedTopics,
        transparencyNote: evaluation.transparencyNote,
        strengths: evaluation.strongestAreas,
        improvements: evaluation.recommendedTopics,
        communicationMetrics: {
          speakingPaceWpm: speech.avgWpm,
          fillerWords: speech.totalFillers,
          pauses: speech.totalPauses,
          answerStructure: evaluation.weightedBreakdown.answerStructure.score ?? undefined,
        },
        summary: evaluation.aiAssessment,
      },
      { upsert: true, new: true },
    )

    return NextResponse.json({
      interview,
      report,
      responses: savedResponses,
    })
  } catch (error) {
    const mapped = mapOpenAIError(error)
    console.error(`[AI Evaluation Error] (${mapped.status})`)
    return NextResponse.json({ error: mapped.message }, { status: mapped.status })
  }
}
