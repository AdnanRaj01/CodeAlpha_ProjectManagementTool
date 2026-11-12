// Client-side validation = better user experience (instant feedback).
// Server-side validation = real security. The same rules exist on the server:
// server/src/config/authPolicy.js and server/src/validators/auth.validator.js

// Registration accepts only these email domains. Set to [] to accept any valid email.
export const ALLOWED_EMAIL_DOMAINS = ['gmail.com'];

const EMAIL_RE = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;

export const validateName = (value) => {
  const v = value.trim();
  if (!v) return 'Full name is required';
  if (v.length < 2) return 'Name must be at least 2 characters';
  if (v.length > 50) return 'Name must be 50 characters or less';
  return '';
};

// enforceDomain is true on Register only (old accounts must still be able to log in)
export const validateEmail = (value, { enforceDomain = false } = {}) => {
  const v = value.trim().toLowerCase();
  if (!v) return 'Email is required';
  if (!EMAIL_RE.test(v) || v.includes('..')) return 'Enter a valid email address';
  if (enforceDomain && ALLOWED_EMAIL_DOMAINS.length > 0) {
    const domain = v.split('@')[1];
    if (!ALLOWED_EMAIL_DOMAINS.includes(domain)) {
      return `Email must end with ${ALLOWED_EMAIL_DOMAINS.map((d) => `@${d}`).join(' or ')}`;
    }
  }
  return '';
};

export const PASSWORD_RULES = [
  { id: 'length', label: 'At least 8 characters', test: (p) => p.length >= 8 },
  { id: 'upper', label: 'One uppercase letter (A-Z)', test: (p) => /[A-Z]/.test(p) },
  { id: 'lower', label: 'One lowercase letter (a-z)', test: (p) => /[a-z]/.test(p) },
  { id: 'number', label: 'One number (0-9)', test: (p) => /\d/.test(p) },
  { id: 'special', label: 'One special character (! @ # $ ...)', test: (p) => /[^A-Za-z0-9\s]/.test(p) },
];

export const validatePassword = (password) => {
  if (!password) return 'Password is required';
  const failed = PASSWORD_RULES.find((rule) => !rule.test(password));
  if (failed) return `Password needs: ${failed.label.toLowerCase()}`;
  if (new TextEncoder().encode(password).length > 72) return 'Password is too long (maximum 72 bytes)';
  return '';
};

// score 0-4 drives the 4-segment strength bar
export const getPasswordStrength = (password) => {
  if (!password) return { score: 0, label: '', bar: '', text: '' };
  const passed = PASSWORD_RULES.filter((rule) => rule.test(password)).length;
  if (passed <= 2) return { score: 1, label: 'Weak', bar: 'bg-red-500', text: 'text-red-600 dark:text-red-400' };
  if (passed <= 4) return { score: 2, label: 'Fair', bar: 'bg-amber-500', text: 'text-amber-600 dark:text-amber-400' };
  if (password.length < 12) return { score: 3, label: 'Good', bar: 'bg-emerald-400', text: 'text-emerald-600 dark:text-emerald-400' };
  return { score: 4, label: 'Strong', bar: 'bg-emerald-600', text: 'text-emerald-700 dark:text-emerald-400' };
};