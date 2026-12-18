import mongoose, { type Mongoose } from 'mongoose'

interface MongooseCache {
  conn: Mongoose | null
  promise: Promise<Mongoose> | null
}

declare global {
  var _mongooseCache: MongooseCache | undefined
}

const cached: MongooseCache = globalThis._mongooseCache ?? {
  conn: null,
  promise: null,
}

if (!globalThis._mongooseCache) {
  globalThis._mongooseCache = cached
}

export class DatabaseConnectionError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'DatabaseConnectionError'
  }
}

/**
 * Safely encodes unencoded special characters (e.g. '@', '#', ':') in the password
 * portion of a MongoDB connection string without double-encoding already encoded passwords.
 */
function normalizeMongoUri(rawUri: string): string {
  const trimmed = rawUri.trim()
  const schemeIdx = trimmed.indexOf('://')
  const lastAtIdx = trimmed.lastIndexOf('@')

  if (schemeIdx === -1 || lastAtIdx <= schemeIdx) {
    return trimmed
  }

  const credentials = trimmed.slice(schemeIdx + 3, lastAtIdx)
  const colonIdx = credentials.indexOf(':')
  if (colonIdx === -1) {
    return trimmed
  }

  const username = credentials.slice(0, colonIdx)
  const password = credentials.slice(colonIdx + 1)

  let encodedPassword = password
  try {
    if (decodeURIComponent(password) === password) {
      encodedPassword = encodeURIComponent(password)
    }
  } catch {
    encodedPassword = encodeURIComponent(password)
  }

  return `${trimmed.slice(0, schemeIdx + 3)}${username}:${encodedPassword}${trimmed.slice(lastAtIdx)}`
}

export function isDatabaseError(error: unknown): boolean {
  if (error instanceof DatabaseConnectionError) return true
  if (!(error instanceof Error)) return false
  return [
    'MongooseServerSelectionError',
    'MongoNetworkError',
    'MongoNetworkTimeoutError',
    'MongoParseError',
    'MongoServerSelectionError',
  ].includes(error.name)
}

/**
 * Establishes and caches a singleton Mongoose connection to MongoDB.
 * Safe for Next.js development hot-reloads and serverless/production environments.
 */
export async function connectToDatabase(): Promise<Mongoose> {
  if (typeof window !== 'undefined') {
    throw new DatabaseConnectionError(
      'connectToDatabase must only be called on the server.',
    )
  }

  const rawUri = process.env.MONGODB_URI

  if (!rawUri) {
    throw new DatabaseConnectionError(
      'MONGODB_URI environment variable is not defined.',
    )
  }

  if (rawUri.includes('<db_password>')) {
    throw new DatabaseConnectionError(
      'MONGODB_URI still contains the <db_password> placeholder.',
    )
  }

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn
  }

  const mongodbUri = normalizeMongoUri(rawUri)

  if (!cached.promise) {
    const opts: mongoose.ConnectOptions = {
      bufferCommands: false,
      maxPoolSize: 10,
      serverSelectionTimeoutMS: 5000,
    }

    cached.promise = mongoose.connect(mongodbUri, opts).then((mongooseInstance) => {
      return mongooseInstance
    })
  }

  try {
    cached.conn = await cached.promise
  } catch (error) {
    cached.promise = null
    cached.conn = null
    throw error
  }

  return cached.conn
}

export default connectToDatabase
