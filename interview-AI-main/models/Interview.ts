import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'

export type InterviewType = 'Technical' | 'HR' | 'Behavioral' | 'General' | 'Mixed'
export type InterviewDifficulty = 'Easy' | 'Medium' | 'Hard'
export type InterviewStatus = 'scheduled' | 'in_progress' | 'completed' | 'cancelled'
export type InterviewMode = 'assigned' | 'practice'

export interface IInterview extends Document {
  userId: Types.ObjectId
  candidateId?: Types.ObjectId
  createdBy?: Types.ObjectId
  title: string
  role: string
  level: string
  difficulty: InterviewDifficulty
  type: InterviewType
  durationMinutes: number
  resumeName?: string
  questionIds: Types.ObjectId[]
  customQuestions: string[]
  mode: InterviewMode
  status: InterviewStatus
  score?: number
  interviewerNotes?: string
  scheduledAt?: Date
  startedAt: Date
  completedAt?: Date
  createdAt: Date
  updatedAt: Date
}

const InterviewSchema = new Schema<IInterview>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    candidateId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      index: true,
    },
    title: {
      type: String,
      trim: true,
      default: 'Interview Session',
    },
    role: {
      type: String,
      required: true,
      trim: true,
    },
    level: {
      type: String,
      required: true,
      trim: true,
      default: 'Mid-level',
    },
    difficulty: {
      type: String,
      enum: ['Easy', 'Medium', 'Hard'],
      default: 'Medium',
    },
    type: {
      type: String,
      enum: ['Technical', 'HR', 'Behavioral', 'General', 'Mixed'],
      required: true,
    },
    durationMinutes: {
      type: Number,
      required: true,
      min: 5,
      max: 120,
    },
    resumeName: {
      type: String,
      trim: true,
    },
    questionIds: {
      type: [{ type: Schema.Types.ObjectId, ref: 'Question' }],
      default: [],
    },
    customQuestions: {
      type: [String],
      default: [],
    },
    mode: {
      type: String,
      enum: ['assigned', 'practice'],
      default: 'assigned',
    },
    status: {
      type: String,
      enum: ['scheduled', 'in_progress', 'completed', 'cancelled'],
      default: 'scheduled',
      required: true,
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
    },
    interviewerNotes: {
      type: String,
      trim: true,
    },
    scheduledAt: {
      type: Date,
    },
    startedAt: {
      type: Date,
      default: Date.now,
      required: true,
    },
    completedAt: {
      type: Date,
    },
  },
  {
    timestamps: true,
    collection: 'interviews',
  },
)

export const Interview: Model<IInterview> =
  mongoose.models.Interview ||
  mongoose.model<IInterview>('Interview', InterviewSchema)

export default Interview
