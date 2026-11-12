import { z } from 'zod';
import { idParam, objectId } from './common.js';

const status = z.enum(['todo', 'in-progress', 'review', 'done']);
const priority = z.enum(['low', 'medium', 'high']);
// ISO date string or null (to clear the due date)
const dueDate = z.union([z.null(), z.coerce.date()]);

export const createTaskSchema = z.object({
  params: idParam, // project id
  body: z.object({
    title: z.string().trim().min(1, 'Title is required').max(150),
    description: z.string().trim().max(2000).optional(),
    status: status.optional(),
    priority: priority.optional(),
    dueDate: dueDate.optional(),
    assignees: z.array(objectId).max(20).optional(),
  }),
});

export const updateTaskSchema = z.object({
  params: idParam,
  body: z.object({
    title: z.string().trim().min(1).max(150).optional(),
    description: z.string().trim().max(2000).optional(),
    priority: priority.optional(),
    dueDate: dueDate.optional(),
  }),
});

export const moveTaskSchema = z.object({
  params: idParam,
  body: z.object({
    status,
    position: z.number().int().min(0), // index inside the destination column
  }),
});

export const assignTaskSchema = z.object({
  params: idParam,
  body: z.object({ assignees: z.array(objectId).max(20) }),
});

export const getTasksSchema = z.object({
  params: idParam,
  query: z.object({
    priority: priority.optional(),
    assignee: objectId.optional(),
    search: z.string().trim().max(100).optional(),
  }),
});