import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'

export interface IResponse extends Document {
  interviewId: Types.ObjectId
  questionId?: Types.ObjectId
  userId: Types.ObjectId
  questionPrompt: string
  answerText: string
  transcript?: string
  difficulty?: string
  isFollowup: boolean
  audioDurationSeconds?: number
  speakingPaceWpm?: number
  fillerWordCount?: number
  pauseCount?: number
  score?: number
  feedback?: string
  correctlyExplainedConcepts: string[]
  missingConcepts: string[]
  incorrectExplanations: string[]
  tags: string[]
  durationSeconds?: number
  createdAt: Date
  updatedAt: Date
}

const ResponseSchema = new Schema<IResponse>(
  {
    interviewId: {
      type: Schema.Types.ObjectId,
      ref: 'Interview',
      required: true,
      index: true,
    },
    questionId: {
      type: Schema.Types.ObjectId,
      ref: 'Question',
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    questionPrompt: {
      type: String,
      required: true,
      trim: true,
    },
    answerText: {
      type: String,
      required: true,
      trim: true,
    },
    transcript: {
      type: String,
      trim: true,
    },
    difficulty: {
      type: String,
      trim: true,
    },
    isFollowup: {
      type: Boolean,
      default: false,
    },
    audioDurationSeconds: {
      type: Number,
      min: 0,
    },
    speakingPaceWpm: {
      type: Number,
      min: 0,
    },
    fillerWordCount: {
      type: Number,
      min: 0,
    },
    pauseCount: {
      type: Number,
      min: 0,
    },
    score: {
      type: Number,
      min: 0,
      max: 100,
    },
    feedback: {
      type: String,
      trim: true,
    },
    correctlyExplainedConcepts: {
      type: [String],
      default: [],
    },
    missingConcepts: {
      type: [String],
      default: [],
    },
    incorrectExplanations: {
      type: [String],
      default: [],
    },
    tags: {
      type: [String],
      default: [],
    },
    durationSeconds: {
      type: Number,
      min: 0,
    },
  },
  {
    timestamps: true,
    collection: 'responses',
  },
)

export const Response: Model<IResponse> =
  mongoose.models.Response ||
  mongoose.model<IResponse>('Response', ResponseSchema)

export default Response
