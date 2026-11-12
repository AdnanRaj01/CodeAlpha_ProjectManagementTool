import { Router } from 'express';
import { z } from 'zod';
import {
  getProjects, createProject, getProject, updateProject, deleteProject, addMember, removeMember,
} from '../controllers/project.controller.js';
import { getTasks, createTask } from '../controllers/task.controller.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParam } from '../validators/common.js';
import {
  createProjectSchema, updateProjectSchema, addMemberSchema, removeMemberSchema,
} from '../validators/project.validator.js';
import { createTaskSchema, getTasksSchema } from '../validators/task.validator.js';

const router = Router();
router.use(protect);

router.route('/').get(getProjects).post(validate(createProjectSchema), createProject);

router
  .route('/:id')
  .get(validate(z.object({ params: idParam })), getProject)
  .patch(validate(updateProjectSchema), updateProject)
  .delete(validate(z.object({ params: idParam })), deleteProject);

router.post('/:id/members', validate(addMemberSchema), addMember);
router.delete('/:id/members/:userId', validate(removeMemberSchema), removeMember);

// Tasks of a project
router.route('/:id/tasks').get(validate(getTasksSchema), getTasks).post(validate(createTaskSchema), createTask);

export default router;