import { Suspense, useEffect } from 'react';
import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import { PageLoader } from './Spinner.jsx';

export default function AppLayout() {
  // Download the (large) board page while the user looks at the dashboard,
  // so opening a project feels instant.
  useEffect(() => {
    const prefetch = () => {
      import('../pages/ProjectBoard.jsx').catch(() => {});
    };
    if (typeof window.requestIdleCallback === 'function') {
      const id = window.requestIdleCallback(prefetch);
      return () => window.cancelIdleCallback(id);
    }
    const timer = setTimeout(prefetch, 2000);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="flex h-screen flex-col">
      <Navbar />
      <main className="min-h-0 flex-1 overflow-y-auto">
        {/* Suspense here (not around the whole app) keeps the navbar on screen while a page loads */}
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
    </div>
  );
}