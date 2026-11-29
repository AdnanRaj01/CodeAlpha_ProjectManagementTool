import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth.js';
import { getErrorMessage } from '../api/axios.js';
import {
  ALLOWED_EMAIL_DOMAINS,
  validateEmail,
  validateName,
  validatePassword,
} from '../utils/validation.js';
import AuthShell from '../components/AuthShell.jsx';
import TextField from '../components/TextField.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import PasswordChecklist from '../components/PasswordChecklist.jsx';
import Spinner from '../components/Spinner.jsx';
import usePageMeta from '../hooks/usePageMeta.js';

const emailHint = ALLOWED_EMAIL_DOMAINS.length
  ? `Use your ${ALLOWED_EMAIL_DOMAINS.map((d) => `@${d}`).join(' or ')} address`
  : undefined;

export default function Register() {
  usePageMeta({ title: 'Create your account | TaskFlow', description: 'Create a free TaskFlow account and start organizing your team with Kanban boards.' });
  const { register } = useAuth();
  const [form, setForm] = useState({ name: '', email: '', password: '', confirm: '' });
  const [touched, setTouched] = useState({});
  const [apiErrors, setApiErrors] = useState({}); // errors that come from the server (e.g. email already used)
  const [serverError, setServerError] = useState('');
  const [loading, setLoading] = useState(false);

  const errors = {
    name: validateName(form.name),
    email: validateEmail(form.email, { enforceDomain: true }),
    password: validatePassword(form.password),
    confirm: !form.confirm
      ? 'Please confirm your password'
      : form.confirm !== form.password
        ? 'Passwords do not match'
        : '',
  };
  const visibleError = (field) => (touched[field] ? errors[field] : '') || apiErrors[field] || '';

  const onChange = (e) => {
    const { name, value } = e.target;
    setServerError('');
    setApiErrors((prev) => ({ ...prev, [name]: '' }));
    setForm({ ...form, [name]: value });
  };
  const onBlur = (e) => setTouched((t) => ({ ...t, [e.target.name]: true }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setTouched({ name: true, email: true, password: true, confirm: true });
    const firstInvalid = Object.keys(errors).find((field) => errors[field]);
    if (firstInvalid) {
      e.currentTarget.elements[firstInvalid]?.focus();
      return;
    }

    setServerError('');
    setLoading(true);
    try {
      await register(form.name.trim(), form.email.trim(), form.password);
      toast.success('Account created! Welcome to TaskFlow.');
    } catch (err) {
      const message = getErrorMessage(err);
      if (err.response?.status === 409) setApiErrors({ email: message });
      else setServerError(message);
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Start organizing your team's work"
      footer={
        <>
          Already have an account?{' '}
          <Link to="/login" className="inline-flex min-h-11 items-center font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Log in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} className="space-y-4" noValidate>
        {serverError && (
          <div role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
            {serverError}
          </div>
        )}

        <TextField id="name" name="name" type="text" label="Full name" autoComplete="name"
          placeholder="Ali Khan" value={form.name} onChange={onChange} onBlur={onBlur}
          error={visibleError('name')} />

        <TextField id="email" name="email" type="email" label="Email" autoComplete="email"
          placeholder="yourname@gmail.com" value={form.email} onChange={onChange} onBlur={onBlur}
          error={visibleError('email')} hint={emailHint} />

        <div>
          <PasswordInput id="password" name="password" label="Password" autoComplete="new-password"
            placeholder="Create a strong password" value={form.password} onChange={onChange} onBlur={onBlur}
            error={touched.password && form.password ? '' : visibleError('password')} />
          <PasswordChecklist password={form.password} />
        </div>

        <PasswordInput id="confirm" name="confirm" label="Confirm password" autoComplete="new-password"
          placeholder="Repeat your password" value={form.confirm} onChange={onChange} onBlur={onBlur}
          error={visibleError('confirm')} />

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading && <Spinner className="h-4 w-4" />}
          {loading ? 'Creating account...' : 'Create account'}
        </button>
      </form>
    </AuthShell>
  );
}