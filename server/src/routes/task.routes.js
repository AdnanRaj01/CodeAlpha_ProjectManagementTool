import { Router } from 'express';
import { z } from 'zod';
import { updateTask, moveTask, assignTask, deleteTask } from '../controllers/task.controller.js';
import { getComments, addComment } from '../controllers/comment.controller.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParam } from '../validators/common.js';
import { updateTaskSchema, moveTaskSchema, assignTaskSchema } from '../validators/task.validator.js';
import { addCommentSchema } from '../validators/comment.validator.js';

const router = Router();
router.use(protect);

router
  .route('/:id')
  .patch(validate(updateTaskSchema), updateTask)
  .delete(validate(z.object({ params: idParam })), deleteTask);
router.patch('/:id/move', validate(moveTaskSchema), moveTask);
router.patch('/:id/assign', validate(assignTaskSchema), assignTask);

// Comments of a task
router
  .route('/:id/comments')
  .get(validate(z.object({ params: idParam })), getComments)
  .post(validate(addCommentSchema), addComment);

export default router;