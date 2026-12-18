import { NextResponse } from 'next/server'
import { requireApiRole } from '@/lib/auth'
import { connectToDatabase } from '@/lib/mongodb'
import { Notification } from '@/models'

export const dynamic = 'force-dynamic'

export async function PATCH() {
  const auth = await requireApiRole('candidate')
  if (auth.error) return auth.error

  await connectToDatabase()
  await Notification.updateMany(
    { userId: auth.user.id, read: false },
    { read: true },
  )

  return NextResponse.json({ success: true })
}
