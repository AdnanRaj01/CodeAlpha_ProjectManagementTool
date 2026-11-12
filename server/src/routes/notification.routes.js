import { Router } from 'express';
import { z } from 'zod';
import { getNotifications, markAsRead, markAllAsRead } from '../controllers/notification.controller.js';
import { protect } from '../middleware/auth.js';
import validate from '../middleware/validate.js';
import { idParam } from '../validators/common.js';

const router = Router();
router.use(protect);

router.get('/', getNotifications);
router.patch('/read-all', markAllAsRead); // must be before '/:id/read'
router.patch('/:id/read', validate(z.object({ params: idParam })), markAsRead);

export default router;