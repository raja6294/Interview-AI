import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Question } from '@/models'

export const dynamic = 'force-dynamic'

export async function GET() {
  const auth = await requireApiRole('admin')
  if (auth.error) return auth.error

  await connectToDatabase()
  const questions = await Question.find({}).sort({ createdAt: -1 }).lean()
  return NextResponse.json({ questions })
}

export async function POST(request: Request) {
  const auth = await requireApiRole('admin')
  if (auth.error) return auth.error

  const body = (await request.json()) as {
    role?: string
    category?: 'Technical' | 'Behavioral' | 'Leadership'
    level?: string
    tag?: string
    prompt?: string
  }

  if (!body.role || !body.category || !body.prompt) {
    return NextResponse.json(
      { error: 'Role, category, and question prompt are required.' },
      { status: 400 },
    )
  }

  await connectToDatabase()
  const question = await Question.create({
    role: body.role.trim(),
    category: body.category,
    level: body.level?.trim() || 'Mid-level',
    tag: body.tag?.trim() || body.category,
    prompt: body.prompt.trim(),
    createdBy: auth.user.id,
  })

  return NextResponse.json({ question }, { status: 201 })
}

export async function DELETE(request: Request) {
  const auth = await requireApiRole('admin')
  if (auth.error) return auth.error

  const { searchParams } = new URL(request.url)
  const id = searchParams.get('id')
  if (!id) {
    return NextResponse.json({ error: 'Question ID required.' }, { status: 400 })
  }

  await connectToDatabase()
  await Question.findByIdAndDelete(id)
  return NextResponse.json({ success: true })
}
