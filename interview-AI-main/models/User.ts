import mongoose, { Schema, type Document, type Model } from 'mongoose'

export type UserRole = 'CANDIDATE' | 'ADMIN'
export type UserStatus = 'active' | 'invited'

export function normalizeRole(raw?: string | null): UserRole {
  if (typeof raw === 'string' && raw.toUpperCase() === 'ADMIN') {
    return 'ADMIN'
  }
  return 'CANDIDATE'
}

export interface IUser extends Document {
  name: string
  email: string
  passwordHash: string
  role: UserRole | 'candidate' | 'admin'
  plan: 'free' | 'pro'
  status: UserStatus
  resumeName?: string
  resumeSummary?: string
  skills?: string[]
  createdAt: Date
  updatedAt: Date
}

const UserSchema = new Schema<IUser>(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    role: {
      type: String,
      enum: ['CANDIDATE', 'ADMIN', 'candidate', 'admin'],
      default: 'CANDIDATE',
      required: true,
    },
    plan: {
      type: String,
      enum: ['free', 'pro'],
      default: 'free',
    },
    status: {
      type: String,
      enum: ['active', 'invited'],
      default: 'active',
    },
    resumeName: {
      type: String,
      trim: true,
    },
    resumeSummary: {
      type: String,
      trim: true,
    },
    skills: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: 'users',
  },
)

export const User: Model<IUser> =
  mongoose.models.User || mongoose.model<IUser>('User', UserSchema)

export default User
