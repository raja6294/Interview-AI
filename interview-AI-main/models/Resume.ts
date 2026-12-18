import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'

export interface IResume extends Document {
  userId: Types.ObjectId
  fileName: string
  extractedText: string
  skills: string[]
  projects: string[]
  experience: string[]
  education: string[]
  createdAt: Date
  updatedAt: Date
}

const ResumeSchema = new Schema<IResume>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
      index: true,
    },
    fileName: {
      type: String,
      required: true,
      trim: true,
    },
    extractedText: {
      type: String,
      required: true,
    },
    skills: {
      type: [String],
      default: [],
    },
    projects: {
      type: [String],
      default: [],
    },
    experience: {
      type: [String],
      default: [],
    },
    education: {
      type: [String],
      default: [],
    },
  },
  {
    timestamps: true,
    collection: 'resumes',
  },
)

export const Resume: Model<IResume> =
  mongoose.models.Resume || mongoose.model<IResume>('Resume', ResumeSchema)

export default Resume
