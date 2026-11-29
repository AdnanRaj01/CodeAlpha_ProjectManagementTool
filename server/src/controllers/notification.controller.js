import Notification from '../models/Notification.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getNotifications = asyncHandler(async (req, res) => {
  const limit = Math.min(parseInt(req.query.limit, 10) || 30, 100);
  const [notifications, unreadCount] = await Promise.all([
    Notification.find({ recipient: req.user._id }).sort('-createdAt').limit(limit).lean(),
    // The badge only shows "9+", so counting beyond 100 would be wasted work
    Notification.countDocuments({ recipient: req.user._id, isRead: false }, { limit: 100 }),
  ]);
  res.json({ success: true, unreadCount, notifications });
});

export const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, recipient: req.user._id },
    { isRead: true },
    { new: true }
  );
  if (!notification) throw new ApiError(404, 'Notification not found');
  res.json({ success: true, notification });
});

export const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany({ recipient: req.user._id, isRead: false }, { isRead: true });
  res.json({ success: true, message: 'All notifications marked as read' });
});