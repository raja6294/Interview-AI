import OpenAI from 'openai'

export class AIConfigurationError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AIConfigurationError'
  }
}

declare global {
  var _openaiClient: { apiKey: string; client: OpenAI } | undefined
}

export function getOpenAIClient(): OpenAI {
  const apiKey = process.env.OPENAI_API_KEY?.trim()
  if (!apiKey) {
    throw new AIConfigurationError(
      'OPENAI_API_KEY is not configured in .env.local. Add a valid OpenAI API key to enable AI features.',
    )
  }

  if (globalThis._openaiClient && globalThis._openaiClient.apiKey === apiKey) {
    return globalThis._openaiClient.client
  }

  const client = new OpenAI({ apiKey })
  globalThis._openaiClient = { apiKey, client }
  return client
}

export function getModelName(): string {
  return process.env.OPENAI_MODEL?.trim() || 'gpt-4o-mini'
}

export function getTranscriptionModelName(): string {
  return process.env.OPENAI_TRANSCRIPTION_MODEL?.trim() || 'gpt-transcribe'
}

export function isQuotaOrBillingError(error: unknown): boolean {
  if (error instanceof AIConfigurationError) return true
  if (error instanceof OpenAI.APIError) {
    return (
      error.status === 429 &&
      (error.code === 'insufficient_quota' ||
        error.code === 'credit_balance_exhausted' ||
        error.type === 'insufficient_quota')
    )
  }
  return false
}

async function withRateLimitRetry<T>(fn: () => Promise<T>): Promise<T> {
  const delays = [500, 1500]
  let attempt = 0
  while (true) {
    try {
      return await fn()
    } catch (error) {
      const isTemporaryRateLimit =
        error instanceof OpenAI.APIError &&
        error.status === 429 &&
        !isQuotaOrBillingError(error)

      if (!isTemporaryRateLimit || attempt >= delays.length) {
        throw error
      }
      await new Promise((resolve) => setTimeout(resolve, delays[attempt]))
      attempt += 1
    }
  }
}

export function mapOpenAIError(error: unknown): { status: number; message: string; code?: string } {
  if (error instanceof AIConfigurationError) {
    return { status: 503, message: error.message, code: 'missing_api_key' }
  }

  if (error instanceof OpenAI.APIError) {
    if (error.status === 401) {
      return {
        status: 401,
        message: 'Invalid OpenAI API key. Please check OPENAI_API_KEY in .env.local.',
        code: 'invalid_api_key',
      }
    }
    if (error.status === 429) {
      if (isQuotaOrBillingError(error)) {
        return {
          status: 429,
          message:
            'OpenAI API quota/credits exhausted (insufficient_quota). Add billing credits or use Question Bank Mode.',
          code: 'insufficient_quota',
        }
      }
      return {
        status: 429,
        message: 'OpenAI temporary rate limit reached. Please wait a moment and try again.',
        code: 'rate_limit_exceeded',
      }
    }
    if (error.status === 400 || error.status === 404) {
      return {
        status: error.status,
        message: `OpenAI model or request error: ${error.message}`,
        code: 'invalid_request',
      }
    }
    return {
      status: error.status || 502,
      message: 'OpenAI API request failed. Please try again.',
      code: 'openai_api_error',
    }
  }

  return {
    status: 500,
    message: 'Unexpected AI service error. Please try again.',
    code: 'internal_error',
  }
}

export interface ResumeContext {
  skills: string[]
  projects: string[]
  experience: string[]
  education: string[]
}

export interface GeneratedQuestionItem {
  prompt: string
  topic: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  expectedConcepts: string[]
}

export async function generateInterviewQuestions(params: {
  role: string
  level: string
  type: string
  difficulty: 'Easy' | 'Medium' | 'Hard'
  count?: number
  language?: string
  resume?: ResumeContext | null
}): Promise<GeneratedQuestionItem[]> {
  const client = getOpenAIClient()
  const count = Math.min(8, Math.max(2, params.count ?? 5))
  const language = params.language?.trim() || 'English'

  const resumeSection = params.resume
    ? `Candidate Resume Context (ask project-specific and listed-technology verification questions WITHOUT assuming mastery):
- Skills: ${params.resume.skills.join(', ') || 'None'}
- Projects: ${params.resume.projects.join(' | ') || 'None'}
- Experience: ${params.resume.experience.join(' | ') || 'None'}
- Education: ${params.resume.education.join(' | ') || 'None'}`
    : 'No resume provided.'

  const response = await withRateLimitRetry(() =>
    client.responses.create({
      model: getModelName(),
      temperature: 0.6,
      text: { format: { type: 'json_object' } },
      input: [
        {
          role: 'system',
          content:
            'You are an expert technical and behavioral interviewer. Generate realistic, non-duplicate, role-appropriate interview questions in strict JSON.',
        },
        {
          role: 'user',
          content: `Generate ${count} ${params.type} interview questions in ${language} for a ${params.level} ${params.role} at ${params.difficulty} difficulty.
${resumeSection}

Return strict JSON:
{
  "questions": [
    {
      "prompt": "string",
      "topic": "string",
      "difficulty": "Easy" | "Medium" | "Hard",
      "expectedConcepts": ["concept1", "concept2"]
    }
  ]
}`,
        },
      ],
    }),
  )

  const raw = response.output_text || '{}'
  const parsed = JSON.parse(raw) as { questions?: GeneratedQuestionItem[] }
  if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    throw new Error('OpenAI Responses API returned an empty question list.')
  }
  return parsed.questions
}

export interface AdaptiveFollowupResult {
  answerQuality: 'strong' | 'partial' | 'weak'
  nextDifficulty: 'Easy' | 'Medium' | 'Hard'
  followupQuestion: string
  reason: string
}

export async function generateAdaptiveFollowup(params: {
  role: string
  level: string
  type: string
  currentDifficulty: 'Easy' | 'Medium' | 'Hard'
  previousQuestion: string
  previousAnswer: string
  language?: string
}): Promise<AdaptiveFollowupResult> {
  const client = getOpenAIClient()
  const language = params.language?.trim() || 'English'

  const response = await client.responses.create({
    model: getModelName(),
    temperature: 0.5,
    text: { format: { type: 'json_object' } },
    input: [
      {
        role: 'system',
        content: `You are an adaptive AI interviewer for a ${params.level} ${params.role} (${params.type}).
- Strong answer -> answerQuality="strong", increase difficulty.
- Partial answer -> answerQuality="partial", keep "${params.currentDifficulty}".
- Weak/incorrect answer -> answerQuality="weak", lower difficulty.`,
      },
      {
        role: 'user',
        content: `Language: ${language}
Current difficulty: ${params.currentDifficulty}
Question asked: ${params.previousQuestion}
Candidate answer: ${params.previousAnswer}

Return JSON:
{
  "answerQuality": "strong" | "partial" | "weak",
  "nextDifficulty": "Easy" | "Medium" | "Hard",
  "followupQuestion": "string",
  "reason": "short explanation"
}`,
      },
    ],
  })

  const raw = response.output_text || '{}'
  const parsed = JSON.parse(raw) as AdaptiveFollowupResult
  if (!parsed.followupQuestion) {
    throw new Error('OpenAI Responses API failed to generate adaptive follow-up.')
  }
  return parsed
}

export interface SingleAnswerEvaluation {
  score: number
  technicalCorrectness: number
  relevance: number
  conceptCoverage: number
  reasoning: string
  strengths: string[]
  missingConcepts: string[]
  incorrectClaims: string[]
  suggestions: string
}

export async function evaluateSingleAnswer(params: {
  question: string
  answer: string
  expectedConcepts?: string[]
  role: string
  level: string
  difficulty?: string
}): Promise<SingleAnswerEvaluation> {
  const client = getOpenAIClient()

  const response = await client.responses.create({
    model: getModelName(),
    temperature: 0.2,
    text: { format: { type: 'json_object' } },
    input: [
      {
        role: 'system',
        content: `You are an objective semantic interview evaluator for a ${params.level} ${params.role} (${params.difficulty || 'Medium'} difficulty).
Do NOT evaluate using keyword matching alone. Accept technically correct alternative explanations.
Return strict JSON with scores 0-100.`,
      },
      {
        role: 'user',
        content: `Question: ${params.question}
Expected concepts: ${(params.expectedConcepts || []).join(', ') || 'Role-appropriate fundamentals'}
Candidate answer/transcript: ${params.answer}

Return strict JSON:
{
  "score": 0,
  "technicalCorrectness": 0,
  "relevance": 0,
  "conceptCoverage": 0,
  "reasoning": "string",
  "strengths": ["..."],
  "missingConcepts": ["..."],
  "incorrectClaims": ["..."],
  "suggestions": "string"
}`,
      },
    ],
  })

  const raw = response.output_text || '{}'
  const parsed = JSON.parse(raw) as Partial<SingleAnswerEvaluation>
  const clamp = (n: unknown) =>
    Math.max(0, Math.min(100, Math.round(typeof n === 'number' ? n : 0)))

  return {
    score: clamp(parsed.score),
    technicalCorrectness: clamp(parsed.technicalCorrectness),
    relevance: clamp(parsed.relevance),
    conceptCoverage: clamp(parsed.conceptCoverage),
    reasoning: parsed.reasoning || 'Evaluated semantically by OpenAI.',
    strengths: Array.isArray(parsed.strengths) ? parsed.strengths : [],
    missingConcepts: Array.isArray(parsed.missingConcepts) ? parsed.missingConcepts : [],
    incorrectClaims: Array.isArray(parsed.incorrectClaims) ? parsed.incorrectClaims : [],
    suggestions: parsed.suggestions || '',
  }
}

export interface AnswerSubmissionInput {
  questionPrompt: string
  answerText: string
  audioDurationSeconds?: number
  speakingPaceWpm?: number
  fillerWordCount?: number
  pauseCount?: number
}

export interface SemanticEvaluationResult {
  overallScore: number
  weightedBreakdown: {
    technicalKnowledge: { score: number; weight: 40; reason: string }
    communication: { score: number; weight: 20; reason: string }
    answerRelevance: { score: number; weight: 15; reason: string }
    answerStructure: { score: number; weight: 10; reason: string }
    speakingDelivery: { score: number | null; weight: 10; reason: string }
    videoPresentation: { score: number | null; weight: 5; reason: string }
  }
  strongestAreas: string[]
  weakestAreas: string[]
  correctlyExplainedConcepts: string[]
  missingTechnicalConcepts: string[]
  incorrectExplanations: string[]
  communicationFeedback: string
  recommendedTopics: string[]
  aiAssessment: string
  perQuestionFeedback: {
    score: number
    feedback: string
    correctlyExplainedConcepts: string[]
    missingConcepts: string[]
    incorrectExplanations: string[]
  }[]
  transparencyNote: string
}

export function computeSpeechDeliveryScore(
  answers: AnswerSubmissionInput[],
): { score: number | null; reason: string; avgWpm?: number; totalFillers?: number; totalPauses?: number } {
  const withAudio = answers.filter(
    (a) => typeof a.audioDurationSeconds === 'number' && a.audioDurationSeconds > 0,
  )
  if (withAudio.length === 0) {
    return {
      score: null,
      reason: 'Unavailable — no audio recording telemetry was captured for this session.',
    }
  }

  const avgWpm = Math.round(
    withAudio.reduce((s, a) => s + (a.speakingPaceWpm ?? 130), 0) / withAudio.length,
  )
  const totalFillers = withAudio.reduce((s, a) => s + (a.fillerWordCount ?? 0), 0)
  const totalPauses = withAudio.reduce((s, a) => s + (a.pauseCount ?? 0), 0)

  let score = 88
  if (avgWpm < 95 || avgWpm > 175) score -= 10
  score -= Math.min(20, totalFillers * 2)
  score = Math.max(40, Math.min(100, score))

  return {
    score,
    reason: `Measured ${avgWpm} WPM average pace with ${totalFillers} filler word(s) across ${withAudio.length} recorded response(s).`,
    avgWpm,
    totalFillers,
    totalPauses,
  }
}

export async function evaluateInterviewAnswers(params: {
  role: string
  level: string
  type: string
  answers: AnswerSubmissionInput[]
}): Promise<SemanticEvaluationResult> {
  const client = getOpenAIClient()
  const speech = computeSpeechDeliveryScore(params.answers)

  const response = await client.responses.create({
    model: getModelName(),
    temperature: 0.25,
    text: { format: { type: 'json_object' } },
    input: [
      {
        role: 'system',
        content: `You are an objective, fair AI interview evaluator for a ${params.level} ${params.role} (${params.type} interview).
Evaluate semantically against expected concepts and acceptable alternative explanations—do NOT rely on keyword matching alone.
Never judge based on accent, appearance, gender, or personal traits. Return strict JSON.`,
      },
      {
        role: 'user',
        content: `Evaluate these Q&A responses:
${params.answers
  .map((a, idx) => `Q${idx + 1}: ${a.questionPrompt}\nA${idx + 1}: ${a.answerText}`)
  .join('\n\n')}

Return JSON:
{
  "technicalKnowledge": { "score": 0-100, "reason": "short explanation" },
  "communication": { "score": 0-100, "reason": "short explanation" },
  "answerRelevance": { "score": 0-100, "reason": "short explanation" },
  "answerStructure": { "score": 0-100, "reason": "short explanation" },
  "strongestAreas": ["..."],
  "weakestAreas": ["..."],
  "correctlyExplainedConcepts": ["..."],
  "missingTechnicalConcepts": ["..."],
  "incorrectExplanations": ["..."],
  "communicationFeedback": "string",
  "recommendedTopics": ["..."],
  "aiAssessment": "concise overall summary",
  "perQuestionFeedback": [
    {
      "score": 0-100,
      "feedback": "string",
      "correctlyExplainedConcepts": ["..."],
      "missingConcepts": ["..."],
      "incorrectExplanations": ["..."]
    }
  ]
}`,
      },
    ],
  })

  const raw = response.output_text || '{}'
  const parsed = JSON.parse(raw) as {
    technicalKnowledge: { score: number; reason: string }
    communication: { score: number; reason: string }
    answerRelevance: { score: number; reason: string }
    answerStructure: { score: number; reason: string }
    strongestAreas: string[]
    weakestAreas: string[]
    correctlyExplainedConcepts: string[]
    missingTechnicalConcepts: string[]
    incorrectExplanations: string[]
    communicationFeedback: string
    recommendedTopics: string[]
    aiAssessment: string
    perQuestionFeedback: {
      score: number
      feedback: string
      correctlyExplainedConcepts: string[]
      missingConcepts: string[]
      incorrectExplanations: string[]
    }[]
  }

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n || 0)))
  const tech = clamp(parsed.technicalKnowledge?.score)
  const comm = clamp(parsed.communication?.score)
  const rel = clamp(parsed.answerRelevance?.score)
  const struct = clamp(parsed.answerStructure?.score)

  let weightedSum = tech * 40 + comm * 20 + rel * 15 + struct * 10
  let totalWeight = 85

  if (speech.score !== null) {
    weightedSum += speech.score * 10
    totalWeight += 10
  }

  const overallScore = Math.round(weightedSum / totalWeight)

  return {
    overallScore,
    weightedBreakdown: {
      technicalKnowledge: {
        score: tech,
        weight: 40,
        reason: parsed.technicalKnowledge?.reason || 'Evaluated for technical accuracy and depth.',
      },
      communication: {
        score: comm,
        weight: 20,
        reason: parsed.communication?.reason || 'Evaluated for clarity, grammar, and fluency.',
      },
      answerRelevance: {
        score: rel,
        weight: 15,
        reason: parsed.answerRelevance?.reason || 'Evaluated for alignment with the question.',
      },
      answerStructure: {
        score: struct,
        weight: 10,
        reason: parsed.answerStructure?.reason || 'Evaluated for logical organization and examples.',
      },
      speakingDelivery: {
        score: speech.score,
        weight: 10,
        reason: speech.reason,
      },
      videoPresentation: {
        score: null,
        weight: 5,
        reason:
          'Unavailable — video presentation signals are optional and were not captured in this session.',
      },
    },
    strongestAreas: parsed.strongestAreas || [],
    weakestAreas: parsed.weakestAreas || [],
    correctlyExplainedConcepts: parsed.correctlyExplainedConcepts || [],
    missingTechnicalConcepts: parsed.missingTechnicalConcepts || [],
    incorrectExplanations: parsed.incorrectExplanations || [],
    communicationFeedback: parsed.communicationFeedback || '',
    recommendedTopics: parsed.recommendedTopics || [],
    aiAssessment: parsed.aiAssessment || '',
    perQuestionFeedback: parsed.perQuestionFeedback || [],
    transparencyNote:
      'Overall score uses weighted components: Technical Knowledge (40%), Communication (20%), Answer Relevance (15%), Answer Structure (10%), Speaking Delivery (10%), and Video Presentation (5%). Unavailable modalities are excluded from normalization rather than fabricated. InterviewAI is an assessment support tool, not an automated hiring authority.',
  }
}

export async function parseResumeWithAI(extractedText: string): Promise<ResumeContext> {
  const client = getOpenAIClient()

  const response = await client.responses.create({
    model: getModelName(),
    temperature: 0.2,
    text: { format: { type: 'json_object' } },
    input: [
      {
        role: 'system',
        content:
          'Extract structured resume entities (skills, projects, experience, education) from the resume text in strict JSON. Do not invent information not present in the text.',
      },
      {
        role: 'user',
        content: `Resume text:\n${extractedText.slice(0, 8000)}\n\nReturn JSON:\n{\n  "skills": ["..."],\n  "projects": ["..."],\n  "experience": ["..."],\n  "education": ["..."]\n}`,
      },
    ],
  })

  const raw = response.output_text || '{}'
  const parsed = JSON.parse(raw) as Partial<ResumeContext>
  return {
    skills: Array.isArray(parsed.skills) ? parsed.skills : [],
    projects: Array.isArray(parsed.projects) ? parsed.projects : [],
    experience: Array.isArray(parsed.experience) ? parsed.experience : [],
    education: Array.isArray(parsed.education) ? parsed.education : [],
  }
}

export async function transcribeAudioWithOpenAI(file: File): Promise<string> {
  const client = getOpenAIClient()
  const transcription = await client.audio.transcriptions.create({
    file,
    model: getTranscriptionModelName(),
  })
  return transcription.text?.trim() || ''
}
