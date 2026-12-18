import mongoose from 'mongoose'
import { NextResponse } from 'next/server'
import { connectToDatabase } from '@/lib/mongodb'

export const dynamic = 'force-dynamic'

/**
 * GET /api/health/db
 * Verifies live connectivity to MongoDB Atlas without exposing credentials or internal details.
 */
export async function GET() {
  try {
    await connectToDatabase()

    if (mongoose.connection.readyState !== 1 || !mongoose.connection.db) {
      return NextResponse.json(
        { success: false, message: 'Database connection is not ready' },
        { status: 503 },
      )
    }

    await mongoose.connection.db.admin().ping()

    return NextResponse.json(
      { success: true, message: 'MongoDB connected successfully' },
      { status: 200 },
    )
  } catch (error) {
    const reason =
      error instanceof Error ? error.name : 'UnknownDatabaseError'
    console.error(`[DB Health Check] Connection failed (${reason})`)

    return NextResponse.json(
      { success: false, message: 'Failed to connect to MongoDB' },
      { status: 503 },
    )
  }
}
