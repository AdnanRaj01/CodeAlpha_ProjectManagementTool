import Project from '../models/Project.js';
import ApiError from './ApiError.js';

const RANK = { member: 1, admin: 2, owner: 3 };

/**
 * Loads a project and checks that the user belongs to it with at least `minRole`.
 * A system-wide admin (user.role === 'admin') can access every project as project admin.
 */
export const getProjectAccess = async (projectId, user, minRole = 'member') => {
  const project = await Project.findById(projectId);
  if (!project) throw new ApiError(404, 'Project not found');

  const membership = project.members.find((m) => m.user.toString() === user._id.toString());
  let role = membership?.role;
  if (!role && user.role === 'admin') role = 'admin';
  if (!role) throw new ApiError(403, 'You are not a member of this project');
  if (RANK[role] < RANK[minRole]) throw new ApiError(403, `This action requires ${minRole} role`);

  return { project, role };
};

export const isMember = (project, userId) =>
  project.members.some((m) => m.user.toString() === userId.toString());