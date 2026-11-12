import { z } from 'zod';
import { idParam } from './common.js';

export const addCommentSchema = z.object({
  params: idParam, // task id
  body: z.object({ text: z.string().trim().min(1, 'Comment cannot be empty').max(1000) }),
});