import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema(
  {
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    type: {
      type: String,
      enum: ['task_assigned', 'task_moved', 'comment_added', 'added_to_project', 'removed_from_project', 'project_deleted'],
      required: true,
    },
    message: { type: String, required: true },
    link: { type: String, default: '' },
    isRead: { type: Boolean, default: false },
  },
  { timestamps: true }
);

// Latest notifications of a user, newest first (no in-memory sort)
notificationSchema.index({ recipient: 1, createdAt: -1 });
// Unread badge count
notificationSchema.index({ recipient: 1, isRead: 1 });
// Old notifications are deleted automatically after 90 days, so the collection never grows forever
notificationSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 90 });

export default mongoose.model('Notification', notificationSchema);