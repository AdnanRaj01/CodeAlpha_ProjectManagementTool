import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getProjectAccess, isMember } from '../utils/projectAccess.js';
import { notifyUsers } from '../utils/notify.js';
import { emitToProject } from '../sockets/socket.js';

const STATUS_LABEL = {
  todo: 'To Do',
  'in-progress': 'In Progress',
  review: 'Review',
  done: 'Done',
};

const populateTask = (query) =>
  query.populate('assignees', 'name email avatar').populate('createdBy', 'name email avatar');

const escapeRegex = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const assertAssigneesAreMembers = (project, assignees = []) => {
  const invalid = assignees.filter((id) => !isMember(project, id));
  if (invalid.length) throw new ApiError(400, 'All assignees must be members of the project');
};

export const getTasks = asyncHandler(async (req, res) => {
  const projectId = req.params.id;
  await getProjectAccess(projectId, req.user);

  const { priority, assignee, search } = req.query;
  const filter = { project: projectId };
  if (priority) filter.priority = priority;
  if (assignee) filter.assignees = assignee;
  if (search) filter.title = { $regex: escapeRegex(search), $options: 'i' };

  const tasks = await populateTask(Task.find(filter).sort({ status: 1, order: 1 })).lean();
  res.json({ success: true, count: tasks.length, tasks });
});

export const createTask = asyncHandler(async (req, res) => {
  const { project } = await getProjectAccess(req.params.id, req.user);
  const { title, description, status = 'todo', priority, dueDate, assignees = [] } = req.body;
  assertAssigneesAreMembers(project, assignees);

  // New task goes to the bottom of its column
  const last = await Task.findOne({ project: project._id, status }).sort('-order').select('order');
  const task = await Task.create({
    title,
    description,
    status,
    priority,
    dueDate,
    assignees,
    project: project._id,
    order: last ? last.order + 1 : 0,
    createdBy: req.user._id,
  });

  const populated = await populateTask(Task.findById(task._id));
  emitToProject(project._id, 'task:created', { task: populated, by: req.user._id });

  await notifyUsers(assignees, {
    type: 'task_assigned',
    message: `${req.user.name} assigned you "${title}"`,
    link: `/projects/${project._id}?task=${task._id}`,
    actor: req.user._id,
  });

  res.status(201).json({ success: true, task: populated });
});

export const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  await getProjectAccess(task.project, req.user);

  task.set(req.body);
  await task.save();

  const populated = await populateTask(Task.findById(task._id));
  emitToProject(task.project, 'task:updated', { task: populated, by: req.user._id });
  res.json({ success: true, task: populated });
});

/**
 * Drag & drop. The client sends the destination column (status) and the index (position).
 * We rebuild `order` (0..n) for the destination column, and for the source column if it changed.
 */
export const moveTask = asyncHandler(async (req, res) => {
  const { status, position } = req.body;
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  const { project } = await getProjectAccess(task.project, req.user);

  const oldStatus = task.status;

  const destination = await Task.find({ project: project._id, status, _id: { $ne: task._id } })
    .sort('order')
    .select('_id');
  const destIds = destination.map((t) => t._id);
  destIds.splice(Math.min(position, destIds.length), 0, task._id);

  const updates = destIds.map((id, index) => ({ _id: id, status, order: index }));

  if (oldStatus !== status) {
    const source = await Task.find({ project: project._id, status: oldStatus, _id: { $ne: task._id } })
      .sort('order')
      .select('_id');
    source.forEach((t, index) => updates.push({ _id: t._id, status: oldStatus, order: index }));
  }

  await Task.bulkWrite(
    updates.map((u) => ({
      updateOne: { filter: { _id: u._id }, update: { $set: { status: u.status, order: u.order } } },
    }))
  );

  const populated = await populateTask(Task.findById(task._id));
  emitToProject(project._id, 'task:moved', { task: populated, updates, by: req.user._id });

  if (oldStatus !== status) {
    await notifyUsers(
      populated.assignees.map((a) => a._id),
      {
        type: 'task_moved',
        message: `${req.user.name} moved "${task.title}" to ${STATUS_LABEL[status]}`,
        link: `/projects/${project._id}?task=${task._id}`,
        actor: req.user._id,
      }
    );
  }

  res.json({ success: true, task: populated, updates });
});

export const assignTask = asyncHandler(async (req, res) => {
  const { assignees } = req.body;
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  const { project } = await getProjectAccess(task.project, req.user);
  assertAssigneesAreMembers(project, assignees);

  const before = task.assignees.map(String);
  task.assignees = assignees;
  await task.save();

  const newlyAdded = assignees.filter((id) => !before.includes(String(id)));
  await notifyUsers(newlyAdded, {
    type: 'task_assigned',
    message: `${req.user.name} assigned you "${task.title}"`,
    link: `/projects/${project._id}?task=${task._id}`,
    actor: req.user._id,
  });

  const populated = await populateTask(Task.findById(task._id));
  emitToProject(project._id, 'task:updated', { task: populated, by: req.user._id });
  res.json({ success: true, task: populated });
});

export const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findById(req.params.id);
  if (!task) throw new ApiError(404, 'Task not found');
  const { role } = await getProjectAccess(task.project, req.user);

  // Creator, project admin or owner can delete
  const isCreator = task.createdBy.toString() === req.user._id.toString();
  if (!isCreator && role === 'member') {
    throw new ApiError(403, 'Only the task creator or a project admin can delete this task');
  }

  await Comment.deleteMany({ task: task._id });
  await task.deleteOne();
  emitToProject(task.project, 'task:deleted', { taskId: task._id, status: task.status, by: req.user._id });
  res.json({ success: true, message: 'Task deleted' });
});