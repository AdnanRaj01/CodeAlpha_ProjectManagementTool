import { z } from 'zod';
import { idParam, objectId } from './common.js';

const color = z.string().regex(/^#[0-9a-fA-F]{6}$/, 'Color must be like #6366f1');

export const createProjectSchema = z.object({
  body: z.object({
    name: z.string().trim().min(2, 'Project name must be at least 2 characters').max(80),
    description: z.string().trim().max(500).optional(),
    color: color.optional(),
  }),
});

export const updateProjectSchema = z.object({
  params: idParam,
  body: z.object({
    name: z.string().trim().min(2).max(80).optional(),
    description: z.string().trim().max(500).optional(),
    color: color.optional(),
  }),
});

export const addMemberSchema = z.object({
  params: idParam,
  body: z.object({
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    role: z.enum(['admin', 'member']).default('member'),
  }),
});

export const removeMemberSchema = z.object({
  params: z.object({ id: objectId, userId: objectId }),
});