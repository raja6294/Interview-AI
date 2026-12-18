import { NextResponse } from 'next/server'
import { getAuthenticatedUser } from '@/lib/auth'
import { mapOpenAIError, transcribeAudioWithOpenAI } from '@/lib/ai-engine'

export const dynamic = 'force-dynamic'

const MAX_AUDIO_BYTES = 25 * 1024 * 1024 // 25 MB
const ALLOWED_AUDIO_EXTENSIONS = [
  '.webm',
  '.mp3',
  '.mp4',
  '.mpeg',
  '.mpga',
  '.m4a',
  '.wav',
  '.ogg',
]

export async function POST(request: Request) {
  const user = await getAuthenticatedUser()
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 })
  }

  try {
    const formData = await request.formData()
    const audio = formData.get('audio')
    if (!(audio instanceof File)) {
      return NextResponse.json(
        { error: 'Audio file is required.' },
        { status: 400 },
      )
    }

    if (audio.size === 0) {
      return NextResponse.json(
        { error: 'Recorded audio is empty. Please speak into your microphone and try again.' },
        { status: 400 },
      )
    }

    if (audio.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: 'Audio file exceeds the 25 MB upload limit.' },
        { status: 413 },
      )
    }

    const lowerName = audio.name.toLowerCase()
    const hasValidExt = ALLOWED_AUDIO_EXTENSIONS.some((ext) =>
      lowerName.endsWith(ext),
    )
    const hasValidMime =
      !audio.type ||
      audio.type.startsWith('audio/') ||
      audio.type === 'video/webm'

    if (!hasValidExt && !hasValidMime) {
      return NextResponse.json(
        { error: 'Unsupported audio format. Use webm, mp3, wav, m4a, or ogg.' },
        { status: 400 },
      )
    }

    const transcript = await transcribeAudioWithOpenAI(audio)
    if (!transcript) {
      return NextResponse.json(
        { error: 'No speech could be transcribed from the recording.' },
        { status: 422 },
      )
    }

    return NextResponse.json({ transcript })
  } catch (error) {
    const mapped = mapOpenAIError(error)
    console.error(`[OpenAI Transcribe Error] (${mapped.status})`)
    return NextResponse.json(
      { error: mapped.message },
      { status: mapped.status },
    )
  }
}
