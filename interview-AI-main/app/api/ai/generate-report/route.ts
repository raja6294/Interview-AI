import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Interview, Report, Response } from '@/models'
import {
  computeSpeechDeliveryScore,
  evaluateInterviewAnswers,
  isQuotaOrBillingError,
  mapOpenAIError,
  type AnswerSubmissionInput,
  type SemanticEvaluationResult,
} from '@/lib/ai-engine'

export const dynamic = 'force-dynamic'

function buildQuestionBankFallbackEvaluation(
  answers: AnswerSubmissionInput[],
  role: string,
): SemanticEvaluationResult {
  const speech = computeSpeechDeliveryScore(answers)
  const perQuestion = answers.map((a) => {
    const words = a.answerText.trim().split(/\s+/).filter(Boolean).length
    const score = words >= 35 ? 80 : words >= 18 ? 72 : words >= 8 ? 64 : 52
    return {
      score,
      feedback: `Question Bank Mode: Recorded ${words} words. Add OpenAI billing credits for full semantic LLM concept evaluation.`,
      correctlyExplainedConcepts: [],
      missingConcepts: ['Semantic LLM concept analysis unavailable (OpenAI credits exhausted)'],
      incorrectExplanations: [],
    }
  })

  const avgRespScore = Math.round(
    perQuestion.reduce((s, q) => s + q.score, 0) / perQuestion.length,
  )

  return {
    overallScore: avgRespScore,
    weightedBreakdown: {
      technicalKnowledge: {
        score: avgRespScore,
        weight: 40,
        reason: 'Question Bank Mode — estimated from response completeness (OpenAI LLM credits unavailable).',
      },
      communication: {
        score: avgRespScore,
        weight: 20,
        reason: 'Question Bank Mode — estimated from response length and clarity.',
      },
      answerRelevance: {
        score: avgRespScore,
        weight: 15,
        reason: 'Question Bank Mode — baseline relevance score.',
      },
      answerStructure: {
        score: avgRespScore,
        weight: 10,
        reason: 'Question Bank Mode — baseline structure score.',
      },
      speakingDelivery: {
        score: speech.score,
        weight: 10,
        reason: speech.reason,
      },
      videoPresentation: {
        score: null,
        weight: 5,
        reason: 'Unavailable — video presentation signals were not captured.',
      },
    },
    strongestAreas: ['Completed all interview questions in Question Bank Mode'],
    weakestAreas: ['Enable OpenAI API billing credits for deep semantic concept evaluation'],
    correctlyExplainedConcepts: [],
    missingTechnicalConcepts: [],
    incorrectExplanations: [],
    communicationFeedback: 'Response transcripts were saved in MongoDB.',
    recommendedTopics: [`Core ${role} fundamentals`, 'System architecture & trade-offs'],
    aiAssessment:
      `Question Bank Mode Assessment for ${role}: ${answers.length} response(s) saved. (Semantic LLM evaluation requires OpenAI API credits.)`,
    perQuestionFeedback: perQuestion,
    transparencyNote:
      'Evaluated in Question Bank Mode because OpenAI API credits were unavailable (insufficient_quota). Transcripts and responses are saved in MongoDB.',
  }
}

export async function POST(request: Request) {
  const auth = await requireApiRole('CANDIDATE')
  if (auth.error) return auth.error

  try {
    const body = (await request.json()) as {
      interviewId?: string
      answers?: (AnswerSubmissionInput & {
        transcript?: string
        difficulty?: string
        isFollowup?: boolean
      })[]
    }

    if (!body.interviewId) {
      return NextResponse.json(
        { error: 'interviewId is required.' },
        { status: 400 },
      )
    }

    await connectToDatabase()

    const interview = await Interview.findOne({
      _id: body.interviewId,
      $or: [{ candidateId: auth.user.id }, { userId: auth.user.id }],
    })

    if (!interview) {
      return NextResponse.json(
        { error: 'Interview not found for your account.' },
        { status: 404 },
      )
    }

    let answersToEvaluate = body.answers
    if (!Array.isArray(answersToEvaluate) || answersToEvaluate.length === 0) {
      const existingResponses = await Response.find({
        interviewId: interview._id,
        userId: auth.user.id,
      })
        .sort({ createdAt: 1 })
        .lean()

      answersToEvaluate = existingResponses.map((r) => ({
        questionPrompt: r.questionPrompt,
        answerText: r.transcript || r.answerText,
        transcript: r.transcript || r.answerText,
        difficulty: r.difficulty,
        isFollowup: r.isFollowup,
        audioDurationSeconds: r.audioDurationSeconds,
        speakingPaceWpm: r.speakingPaceWpm,
        fillerWordCount: r.fillerWordCount,
        pauseCount: r.pauseCount,
      }))
    }

    if (!answersToEvaluate || answersToEvaluate.length === 0) {
      return NextResponse.json(
        { error: 'No responses found to generate a report.' },
        { status: 400 },
      )
    }

    let evaluation: SemanticEvaluationResult
    let evaluationMode: 'ai' | 'question-bank' = 'ai'

    try {
      evaluation = await evaluateInterviewAnswers({
        role: interview.role,
        level: interview.level,
        type: interview.type,
        answers: answersToEvaluate,
      })
    } catch (evalError) {
      if (!isQuotaOrBillingError(evalError)) {
        throw evalError
      }
      evaluationMode = 'question-bank'
      evaluation = buildQuestionBankFallbackEvaluation(
        answersToEvaluate,
        interview.role,
      )
    }

    const speech = computeSpeechDeliveryScore(answersToEvaluate)

    if (Array.isArray(body.answers) && body.answers.length > 0) {
      await Response.deleteMany({
        interviewId: interview._id,
        userId: auth.user.id,
      })
      await Promise.all(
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
            tags: [
              evaluationMode === 'ai'
                ? 'OpenAI Semantic Evaluation'
                : 'Question Bank Mode',
            ],
          })
        }),
      )
    }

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
          technicalCorrectness:
            evaluation.weightedBreakdown.technicalKnowledge.score ?? 0,
          answerCompleteness:
            evaluation.weightedBreakdown.answerStructure.score ?? 0,
          communicationClarity:
            evaluation.weightedBreakdown.communication.score ?? 0,
          exampleQuality:
            evaluation.weightedBreakdown.answerRelevance.score ?? 0,
        },
        weightedBreakdown: evaluation.weightedBreakdown,
        answerRelevance:
          evaluation.weightedBreakdown.answerRelevance.score ?? 0,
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
          answerStructure:
            evaluation.weightedBreakdown.answerStructure.score ?? undefined,
        },
        summary: evaluation.aiAssessment,
      },
      { upsert: true, new: true },
    )

    return NextResponse.json({
      success: true,
      mode: evaluationMode,
      interview,
      report,
    })
  } catch (error) {
    const mapped = mapOpenAIError(error)
    console.error(`[AI Generate Report Error] (${mapped.status})`)
    return NextResponse.json(
      { error: mapped.message },
      { status: mapped.status },
    )
  }
}
