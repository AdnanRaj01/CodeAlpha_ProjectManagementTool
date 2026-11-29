import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import useAuth from '../hooks/useAuth.js';
import { getErrorMessage } from '../api/axios.js';
import { validateEmail } from '../utils/validation.js';
import AuthShell from '../components/AuthShell.jsx';
import TextField from '../components/TextField.jsx';
import PasswordInput from '../components/PasswordInput.jsx';
import Spinner from '../components/Spinner.jsx';
import usePageMeta from '../hooks/usePageMeta.js';

export default function Login() {
  usePageMeta({ title: 'Log in | TaskFlow', description: 'Log in to TaskFlow to manage your projects, tasks and team.' });
  const { login } = useAuth();
  const [form, setForm] = useState({ email: '', password: '' });
  const [touched, setTouched] = useState({});
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState('');

  // Login only checks the format. The password policy applies to NEW passwords (Register),
  // otherwise older accounts with simpler passwords could never log in.
  const errors = {
    email: validateEmail(form.email),
    password: form.password ? '' : 'Password is required',
  };
  const visibleError = (field) => (touched[field] ? errors[field] : '');

  const onChange = (e) => {
    setServerError('');
    setForm({ ...form, [e.target.name]: e.target.value });
  };
  const onBlur = (e) => setTouched((t) => ({ ...t, [e.target.name]: true }));

  const onSubmit = async (e) => {
    e.preventDefault();
    setTouched({ email: true, password: true });
    const firstInvalid = Object.keys(errors).find((field) => errors[field]);
    if (firstInvalid) {
      e.currentTarget.elements[firstInvalid]?.focus();
      return;
    }

    setServerError('');
    setLoading(true);
    try {
      const user = await login(form.email.trim(), form.password);
      toast.success(`Welcome back, ${user.name.split(' ')[0]}!`);
      // GuestRoute redirects to the dashboard automatically after login
    } catch (err) {
      setServerError(getErrorMessage(err));
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Log in to manage your projects"
      footer={
        <>
          Don&apos;t have an account?{' '}
          <Link to="/register" className="inline-flex min-h-11 items-center font-medium text-indigo-600 hover:underline dark:text-indigo-400">
            Sign up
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

        <TextField id="email" name="email" type="email" label="Email" autoComplete="email"
          placeholder="you@example.com" value={form.email} onChange={onChange} onBlur={onBlur}
          error={visibleError('email')} />

        <PasswordInput id="password" name="password" label="Password" autoComplete="current-password"
          placeholder="Enter your password" value={form.password} onChange={onChange} onBlur={onBlur}
          error={visibleError('password')} />

        <button type="submit" disabled={loading} className="btn-primary w-full">
          {loading && <Spinner className="h-4 w-4" />}
          {loading ? 'Logging in...' : 'Log in'}
        </button>
      </form>
    </AuthShell>
  );
}