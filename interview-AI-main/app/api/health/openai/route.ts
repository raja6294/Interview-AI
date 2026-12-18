import { NextResponse } from 'next/server'
import { getOpenAIClient, mapOpenAIError } from '@/lib/ai-engine'

export const dynamic = 'force-dynamic'

/**
 * GET /api/health/openai
 * Verifies OPENAI_API_KEY and live connectivity via a real OpenAI API request.
 */
export async function GET() {
  try {
    const client = getOpenAIClient()
    await client.models.list()

    return NextResponse.json(
      { success: true, message: 'OpenAI API connected successfully' },
      { status: 200 },
    )
  } catch (error) {
    const mapped = mapOpenAIError(error)
    console.error(`[OpenAI Health Check] Failed (${mapped.status})`)
    return NextResponse.json(
      { success: false, message: mapped.message },
      { status: mapped.status },
    )
  }
}
