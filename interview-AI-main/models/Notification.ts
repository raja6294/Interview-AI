import mongoose, { Schema, type Document, type Model, type Types } from 'mongoose'

export type NotificationType = 'interview_assigned' | 'evaluation_ready' | 'system'

export interface INotification extends Document {
  userId: Types.ObjectId
  interviewId?: Types.ObjectId
  title: string
  message: string
  type: NotificationType
  read: boolean
  createdAt: Date
  updatedAt: Date
}

const NotificationSchema = new Schema<INotification>(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    interviewId: {
      type: Schema.Types.ObjectId,
      ref: 'Interview',
    },
    title: {
      type: String,
      required: true,
      trim: true,
    },
    message: {
      type: String,
      required: true,
      trim: true,
    },
    type: {
      type: String,
      enum: ['interview_assigned', 'evaluation_ready', 'system'],
      default: 'interview_assigned',
    },
    read: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
    collection: 'notifications',
  },
)

export const Notification: Model<INotification> =
  mongoose.models.Notification ||
  mongoose.model<INotification>('Notification', NotificationSchema)

export default Notification
