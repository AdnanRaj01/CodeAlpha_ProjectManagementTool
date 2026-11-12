import Project from '../models/Project.js';
import Task from '../models/Task.js';
import Comment from '../models/Comment.js';
import User from '../models/User.js';
import ApiError from '../utils/ApiError.js';
import asyncHandler from '../utils/asyncHandler.js';
import { getProjectAccess } from '../utils/projectAccess.js';
import { notifyUsers } from '../utils/notify.js';
import { emitToProject, emitToUser, removeUserFromProjectRoom } from '../sockets/socket.js';

const USER_FIELDS = 'name email avatar';

const populateProject = (query) =>
  query.populate('owner', USER_FIELDS).populate('members.user', USER_FIELDS);

export const getProjects = asyncHandler(async (req, res) => {
  const filter = req.user.role === 'admin' ? {} : { 'members.user': req.user._id };
  const projects = await populateProject(Project.find(filter).sort('-updatedAt')).lean();

  // Task statistics for the dashboard cards (one aggregation, not N queries)
  const stats = await Task.aggregate([
    { $match: { project: { $in: projects.map((p) => p._id) } } },
    { $group: { _id: { project: '$project', status: '$status' }, count: { $sum: 1 } } },
  ]);
  const map = {};
  stats.forEach(({ _id, count }) => {
    const key = _id.project.toString();
    map[key] = map[key] || { total: 0, done: 0 };
    map[key].total += count;
    if (_id.status === 'done') map[key].done += count;
  });
  projects.forEach((p) => (p.taskStats = map[p._id.toString()] || { total: 0, done: 0 }));

  res.json({ success: true, count: projects.length, projects });
});

export const createProject = asyncHandler(async (req, res) => {
  const { name, description, color } = req.body;
  const project = await Project.create({
    name,
    description,
    color,
    owner: req.user._id,
    members: [{ user: req.user._id, role: 'owner' }],
  });
  const populated = await populateProject(Project.findById(project._id));
  res.status(201).json({ success: true, project: populated });
});

export const getProject = asyncHandler(async (req, res) => {
  await getProjectAccess(req.params.id, req.user);
  const project = await populateProject(Project.findById(req.params.id));
  res.json({ success: true, project });
});

export const updateProject = asyncHandler(async (req, res) => {
  const { project } = await getProjectAccess(req.params.id, req.user, 'admin');
  project.set(req.body);
  await project.save();
  const populated = await populateProject(Project.findById(project._id));
  emitToProject(project._id, 'project:updated', populated);
  res.json({ success: true, project: populated });
});

export const deleteProject = asyncHandler(async (req, res) => {
  const { project } = await getProjectAccess(req.params.id, req.user, 'owner');
    await notifyUsers(
    project.members.map((m) => m.user),
    {
      type: 'project_deleted',
      message: `${req.user.name} deleted the project "${project.name}"`,
      link: '/dashboard',
      actor: req.user._id,
    }
  );
  const taskIds = await Task.find({ project: project._id }).distinct('_id');
  await Comment.deleteMany({ task: { $in: taskIds } });
  await Task.deleteMany({ project: project._id });
  await project.deleteOne();
  emitToProject(project._id, 'project:deleted', { projectId: project._id });
  res.json({ success: true, message: 'Project deleted' });
});

export const addMember = asyncHandler(async (req, res) => {
  const { email, role } = req.body;
  const { project, role: myRole } = await getProjectAccess(req.params.id, req.user, 'admin');
  if (role === 'admin' && myRole !== 'owner') {
    throw new ApiError(403, 'Only the project owner can add admins');
  }

  const user = await User.findOne({ email });
  if (!user) throw new ApiError(404, 'No registered user with this email');
  if (project.members.some((m) => m.user.toString() === user._id.toString())) {
    throw new ApiError(409, 'User is already a member of this project');
  }

  project.members.push({ user: user._id, role });
  await project.save();

  await notifyUsers([user._id], {
    type: 'added_to_project',
    message: `${req.user.name} added you to project "${project.name}"`,
    link: `/projects/${project._id}`,
    actor: req.user._id,
  });

  const populated = await populateProject(Project.findById(project._id));
  emitToProject(project._id, 'project:updated', populated);
  res.status(201).json({ success: true, project: populated });
});

export const removeMember = asyncHandler(async (req, res) => {
  const { id, userId } = req.params;
  const isSelf = userId === req.user._id.toString();
  const { project, role: myRole } = await getProjectAccess(id, req.user, isSelf ? 'member' : 'admin');

  const target = project.members.find((m) => m.user.toString() === userId);
  if (!target) throw new ApiError(404, 'User is not a member of this project');
  if (target.role === 'owner') throw new ApiError(400, 'The project owner cannot be removed');
  if (!isSelf && target.role === 'admin' && myRole !== 'owner') {
    throw new ApiError(403, 'Only the owner can remove an admin');
  }

  project.members = project.members.filter((m) => m.user.toString() !== userId);
  await project.save();
  await Task.updateMany({ project: project._id }, { $pull: { assignees: userId } });
  removeUserFromProjectRoom(userId, project._id);

    if (!isSelf) {
    emitToUser(userId, 'project:removed', { projectId: project._id, name: project.name });
    await notifyUsers([userId], {
      type: 'removed_from_project',
      message: `You were removed from project "${project.name}"`,
      link: '/dashboard',
      actor: req.user._id,
    });
  }

  const populated = await populateProject(Project.findById(project._id));
  emitToProject(project._id, 'project:updated', populated);
  res.json({ success: true, project: populated });
});