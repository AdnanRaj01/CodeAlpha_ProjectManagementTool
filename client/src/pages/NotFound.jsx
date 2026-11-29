import { Link } from 'react-router-dom';
import usePageMeta from '../hooks/usePageMeta.js';

export default function NotFound() {
  usePageMeta({ title: 'Page not found | TaskFlow', noindex: true });
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-4 text-center">
      <p className="text-6xl font-bold text-indigo-600">404</p>
      <h1 className="mt-4 text-2xl font-semibold">Page not found</h1>
      <p className="mt-2 text-slate-500 dark:text-slate-400">The page you are looking for does not exist.</p>
      <Link to="/dashboard" className="btn-primary mt-6">Back to dashboard</Link>
    </main>
  );
}
