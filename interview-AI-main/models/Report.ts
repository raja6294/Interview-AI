import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'

export interface WeightedCategoryScore {
  score: number | null
  weight: number
  reason: string
}

export interface IReport extends Document {
  interviewId: Types.ObjectId
  userId: Types.ObjectId
  interviewerId?: Types.ObjectId
  overallScore: number
  skillBreakdown: {
    technicalCorrectness: number
    answerCompleteness: number
    communicationClarity: number
    exampleQuality: number
  }
  weightedBreakdown?: {
    technicalKnowledge: WeightedCategoryScore
    communication: WeightedCategoryScore
    answerRelevance: WeightedCategoryScore
    answerStructure: WeightedCategoryScore
    speakingDelivery: WeightedCategoryScore
    videoPresentation: WeightedCategoryScore
  }
  answerRelevance: number
  confidenceFeedback: string
  aiAssessment: string
  interviewerFeedback?: string
  strongestAreas: string[]
  weakestAreas: string[]
  correctlyExplainedConcepts: string[]
  missingTechnicalConcepts: string[]
  incorrectExplanations: string[]
  communicationFeedback?: string
  recommendedTopics: string[]
  transparencyNote?: string
  strengths: string[]
  improvements: string[]
  communicationMetrics: {
    speakingPaceWpm?: number
    fillerWords?: number
    pauses?: number
    answerStructure?: number
    cameraPresence?: number
  }
  summary: string
  createdAt: Date
  updatedAt: Date
}

const CategoryScoreSchema = new Schema(
  {
    score: { type: Number, default: null, min: 0, max: 100 },
    weight: { type: Number, required: true },
    reason: { type: String, required: true },
  },
  { _id: false },
)

const ReportSchema = new Schema<IReport>(
  {
    interviewId: {
      type: Schema.Types.ObjectId,
      ref: 'Interview',
      required: true,
      unique: true,
      index: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    interviewerId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
    },
    overallScore: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },
    skillBreakdown: {
      technicalCorrectness: { type: Number, required: true, min: 0, max: 100 },
      answerCompleteness: { type: Number, required: true, min: 0, max: 100 },
      communicationClarity: { type: Number, required: true, min: 0, max: 100 },
      exampleQuality: { type: Number, required: true, min: 0, max: 100 },
    },
    weightedBreakdown: {
      technicalKnowledge: CategoryScoreSchema,
      communication: CategoryScoreSchema,
      answerRelevance: CategoryScoreSchema,
      answerStructure: CategoryScoreSchema,
      speakingDelivery: CategoryScoreSchema,
      videoPresentation: CategoryScoreSchema,
    },
    answerRelevance: {
      type: Number,
      default: 80,
      min: 0,
      max: 100,
    },
    confidenceFeedback: {
      type: String,
      trim: true,
      default: 'Steady, thoughtful delivery with clear reasoning.',
    },
    aiAssessment: {
      type: String,
      trim: true,
      default: 'Candidate demonstrated solid problem-solving structure and relevant examples.',
    },
    interviewerFeedback: {
      type: String,
      trim: true,
    },
    strongestAreas: { type: [String], default: [] },
    weakestAreas: { type: [String], default: [] },
    correctlyExplainedConcepts: { type: [String], default: [] },
    missingTechnicalConcepts: { type: [String], default: [] },
    incorrectExplanations: { type: [String], default: [] },
    communicationFeedback: { type: String, trim: true },
    recommendedTopics: { type: [String], default: [] },
    transparencyNote: { type: String, trim: true },
    strengths: {
      type: [String],
      default: [],
    },
    improvements: {
      type: [String],
      default: [],
    },
    communicationMetrics: {
      speakingPaceWpm: { type: Number, min: 0 },
      fillerWords: { type: Number, min: 0 },
      pauses: { type: Number, min: 0 },
      answerStructure: { type: Number, min: 0, max: 100 },
      cameraPresence: { type: Number, min: 0, max: 100 },
    },
    summary: {
      type: String,
      required: true,
      trim: true,
    },
  },
  {
    timestamps: true,
    collection: 'reports',
  },
)

export const Report: Model<IReport> =
  mongoose.models.Report || mongoose.model<IReport>('Report', ReportSchema)

export default Report
