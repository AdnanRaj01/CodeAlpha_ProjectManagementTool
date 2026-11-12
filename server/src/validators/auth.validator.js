import { z } from 'zod';
import { ALLOWED_EMAIL_DOMAINS } from '../config/authPolicy.js';

const email = z
  .string({ required_error: 'Email is required' })
  .trim()
  .toLowerCase()
  .email('Enter a valid email address');

// Domain rule applies to registration only, so existing accounts can still log in
const registerEmail = email.refine(
  (value) => ALLOWED_EMAIL_DOMAINS.length === 0 || ALLOWED_EMAIL_DOMAINS.includes(value.split('@')[1]),
  { message: `Email must end with ${ALLOWED_EMAIL_DOMAINS.map((d) => `@${d}`).join(' or ')}` }
);

// Strong password policy (bcrypt only reads the first 72 bytes, so we cap the length)
const strongPassword = z
  .string({ required_error: 'Password is required' })
  .min(8, 'Password must be at least 8 characters')
  .regex(/[A-Z]/, 'Password must contain at least one uppercase letter')
  .regex(/[a-z]/, 'Password must contain at least one lowercase letter')
  .regex(/\d/, 'Password must contain at least one number')
  .regex(/[^A-Za-z0-9\s]/, 'Password must contain at least one special character')
  .refine((v) => Buffer.byteLength(v, 'utf8') <= 72, 'Password is too long (maximum 72 bytes)');

export const registerSchema = z.object({
  body: z.object({
    name: z
      .string({ required_error: 'Name is required' })
      .trim()
      .min(2, 'Name must be at least 2 characters')
      .max(50, 'Name must be 50 characters or less'),
    email: registerEmail,
    password: strongPassword,
  }),
});

// Login does NOT enforce the password policy: older accounts must still be able to log in
export const loginSchema = z.object({
  body: z.object({
    email,
    password: z.string({ required_error: 'Password is required' }).min(1, 'Password is required'),
  }),
});