import { Router } from 'express';
import { z } from 'zod';
import { deleteComment } from '../controllers/comment.controller.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParam } from '../validators/common.js';

const router = Router();
router.use(protect);

router.delete('/:id', validate(z.object({ params: idParam })), deleteComment);

export default router;