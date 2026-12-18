import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Resume, User } from '@/models'
import { mapOpenAIError, parseResumeWithAI } from '@/lib/ai-engine'

export const dynamic = 'force-dynamic'

async function extractTextFromFile(file: File): Promise<string> {
  const name = file.name.toLowerCase()
  const buffer = Buffer.from(await file.arrayBuffer())

  if (name.endsWith('.txt') || name.endsWith('.md')) {
    return buffer.toString('utf8')
  }

  if (name.endsWith('.pdf')) {
    const { PDFParse } = await import('pdf-parse')
    const parser = new PDFParse({ data: buffer })
    const result = await parser.getText()
    return result.text || ''
  }

  if (name.endsWith('.docx')) {
    const mammoth = await import('mammoth')
    const result = await mammoth.extractRawText({ buffer })
    return result.value || ''
  }

  throw new Error('Unsupported file type. Upload PDF, DOCX, or TXT.')
}

export async function GET() {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  await connectToDatabase()
  const resume = await Resume.findOne({ userId: auth.user.id }).lean()
  return NextResponse.json({ resume })
}

export async function POST(request: Request) {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  try {
    const formData = await request.formData()
    const file = formData.get('resume')
    if (!(file instanceof File)) {
      return NextResponse.json(
        { error: 'Please select a resume file.' },
        { status: 400 },
      )
    }

    const extractedText = (await extractTextFromFile(file)).trim()
    if (!extractedText) {
      return NextResponse.json(
        { error: 'Could not extract readable text from the uploaded resume.' },
        { status: 400 },
      )
    }

    const structured = await parseResumeWithAI(extractedText)

    await connectToDatabase()
    const resume = await Resume.findOneAndUpdate(
      { userId: auth.user.id },
      {
        userId: auth.user.id,
        fileName: file.name,
        extractedText: extractedText.slice(0, 15000),
        skills: structured.skills,
        projects: structured.projects,
        experience: structured.experience,
        education: structured.education,
      },
      { upsert: true, new: true },
    )

    await User.findByIdAndUpdate(auth.user.id, {
      resumeName: file.name,
      skills: structured.skills,
    })

    return NextResponse.json({ resume })
  } catch (error) {
    const mapped = mapOpenAIError(error)
    console.error(`[Resume Parse Error] (${mapped.status})`)
    return NextResponse.json({ error: mapped.message }, { status: mapped.status })
  }
}

export async function DELETE() {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  await connectToDatabase()
  await Promise.all([
    Resume.deleteOne({ userId: auth.user.id }),
    User.findByIdAndUpdate(auth.user.id, { resumeName: '', skills: [] }),
  ])

  return NextResponse.json({ success: true })
}
