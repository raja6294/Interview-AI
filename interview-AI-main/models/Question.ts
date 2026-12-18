import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'

export type QuestionCategory = 'Technical' | 'Behavioral' | 'Leadership'

export interface IQuestion extends Document {
  role: string
  category: QuestionCategory
  level: string
  tag: string
  prompt: string
  isActive: boolean
  createdBy?: Types.ObjectId
  createdAt: Date
  updatedAt: Date
}

const QuestionSchema = new Schema<IQuestion>(
  {
    role: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    category: {
      type: String,
      enum: ['Technical', 'Behavioral', 'Leadership'],
      required: true,
      index: true,
    },
    level: {
      type: String,
      required: true,
      trim: true,
    },
    tag: {
      type: String,
      required: true,
      trim: true,
    },
    prompt: {
      type: String,
      required: true,
      trim: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
    collection: 'questions',
  },
)

export const Question: Model<IQuestion> =
  mongoose.models.Question ||
  mongoose.model<IQuestion>('Question', QuestionSchema)

export default Question
