import { Link } from 'react-router-dom';
import { CheckSquare, LogOut, Moon, Sun } from 'lucide-react';
import useAuth from '../hooks/useAuth.js';
import useTheme from '../hooks/useTheme.js';
import Avatar from './Avatar.jsx';
import LiveIndicator from './LiveIndicator.jsx';
import NotificationBell from './NotificationBell.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const [dark, toggleTheme] = useTheme();

  return (
    <header className="z-40 border-b border-slate-200 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
      <div className="flex h-16 items-center justify-between px-4 sm:px-6">
        <Link to="/dashboard" className="flex min-h-11 items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white">
            <CheckSquare size={18} />
          </span>
          TaskFlow
        </Link>

        <div className="flex items-center gap-1 sm:gap-2">
          <LiveIndicator />
          <NotificationBell />
          <button type="button" onClick={toggleTheme} className="btn-ghost" aria-label="Toggle dark mode">
            {dark ? <Sun size={18} /> : <Moon size={18} />}
          </button>

          <div className="ml-1 flex items-center gap-2">
            <Avatar user={user} size="md" />
            <div className="hidden leading-tight sm:block">
              <p className="flex items-center gap-1.5 text-sm font-medium">
                {user?.name}
                {user?.role === 'admin' && (
                  <span className="rounded bg-indigo-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                    Admin
                  </span>
                )}
              </p>
              <p className="max-w-[12rem] truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
            </div>
          </div>

          <button type="button" onClick={logout} className="btn-ghost" aria-label="Log out" title="Log out">
            <LogOut size={18} />
          </button>
        </div>
      </div>
    </header>
  );
}