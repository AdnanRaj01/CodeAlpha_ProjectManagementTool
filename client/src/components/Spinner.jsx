import { useEffect, useState } from 'react';

export default function Spinner({ className = 'h-5 w-5' }) {
  return (
    <svg className={`animate-spin ${className}`} viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
    </svg>
  );
}

export function FullPageSpinner() {
  const [slow, setSlow] = useState(false);

  // If the server is slow to answer, explain the wait instead of showing an endless spinner.
  useEffect(() => {
    const timer = setTimeout(() => setSlow(true), 5000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 px-4 text-center" role="status" aria-label="Loading">
      <span className="text-indigo-600"><Spinner className="h-8 w-8" /></span>
      {slow && (
        <p className="max-w-xs text-sm text-slate-500 dark:text-slate-400">
          Still connecting to the server... If this keeps happening, make sure the backend is running.
        </p>
      )}
    </div>
  );
}


// Shown inside the app layout while a page chunk downloads (the navbar stays visible)
export function PageLoader() {
  return (
    <div className="flex h-full min-h-[40vh] items-center justify-center text-indigo-600" role="status" aria-label="Loading page">
      <Spinner className="h-7 w-7" />
    </div>
  );
}