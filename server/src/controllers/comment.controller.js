import Comment from '../models/Comment.js';
import Task from '../models/Task.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getProjectAccess } from '../utils/projectAccess.js';
import { notifyUsers } from '../utils/notify.js';
import { emitToProject } from '../sockets/socket.js';

export const getComments = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id).select('project');
  if (!task) throw new ApiError(404, 'Task not found');
  await getProjectAccess(task.project, req.user);

  const comments = await Comment.find({ task: task._id })
    .sort('createdAt')
    .populate('author', 'name email avatar')
    .lean();
  res.json({ success: true, count: comments.length, comments });
});

export const addComment = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  const { project } = await getProjectAccess(task.project, req.user);

  const comment = await Comment.create({ task: task._id, author: req.user._id, text: req.body.text });
  const populated = await comment.populate('author', 'name email avatar');

  emitToProject(project._id, 'comment:added', { comment: populated, taskId: task._id, by: req.user._id });

  // Notify assignees + task creator
  await notifyUsers([...task.assignees, task.createdBy], {
    type: 'comment_added',
    message: `${req.user.name} commented on "${task.title}"`,
    link: `/projects/${project._id}?task=${task._id}`,
    actor: req.user._id,
  });

  res.status(201).json({ success: true, comment: populated });
});

export const deleteComment = asyncHandler(async (req, res) => {
  const comment = await Comment.findById(req.params.id);
  if (!comment) throw new ApiError(404, 'Comment not found');
  const task = await Task.findById(comment.task).select('project');
  if (!task) throw new ApiError(404, 'Task not found');
  const { role } = await getProjectAccess(task.project, req.user);

  const isAuthor = comment.author.toString() === req.user._id.toString();
  if (!isAuthor && role === 'member') throw new ApiError(403, 'You can only delete your own comments');

  await comment.deleteOne();
  emitToProject(task.project, 'comment:deleted', { commentId: comment._id, taskId: task._id });
  res.json({ success: true, message: 'Comment deleted' });
});