import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight, Bell, CheckSquare, GripVertical, LayoutDashboard, MessageSquare, Moon, ShieldCheck, Sun, Users, Zap,
} from 'lucide-react';
import api from '../api/axios.js';
import useTheme from '../hooks/useTheme.js';
import usePageMeta from '../hooks/usePageMeta.js';

const FEATURES = [
  { icon: LayoutDashboard, title: 'Kanban boards', text: 'Drag and drop tasks between To Do, In Progress, Review and Done. Positions are saved instantly.' },
  { icon: Zap, title: 'Live updates', text: 'When a teammate moves a card or comments, you see it right away. No refresh needed.' },
  { icon: Users, title: 'Teams and roles', text: 'Invite people by email. Owners, admins and members each get the right level of access.' },
  { icon: MessageSquare, title: 'Task conversations', text: 'Assign people, set priorities and due dates, and discuss work in comments on each task.' },
  { icon: Bell, title: 'Smart notifications', text: 'Get notified when you are assigned a task, a task moves, or someone comments.' },
  { icon: ShieldCheck, title: 'Secure by design', text: 'Hashed passwords, httpOnly cookie sessions, rate limiting and strict server-side validation.' },
];

const STEPS = [
  { n: '1', title: 'Create a project', text: 'Give it a name and a color. You are the owner.' },
  { n: '2', title: 'Invite your team', text: 'Add teammates by email and choose their role.' },
  { n: '3', title: 'Move work forward', text: 'Add tasks, assign them and drag cards across the board.' },
];

// Decorative mini board (pure HTML/CSS, no images, so the page stays fast)
const PREVIEW = [
  { name: 'To Do', dot: 'bg-slate-400', cards: [['Fix login bug', 'High', 'bg-red-100 text-red-700'], ['Set up analytics', 'Low', 'bg-emerald-100 text-emerald-700']] },
  { name: 'In Progress', dot: 'bg-blue-500', cards: [['Design homepage', 'High', 'bg-red-100 text-red-700']] },
  { name: 'Done', dot: 'bg-emerald-500', cards: [['Wireframes', 'Medium', 'bg-amber-100 text-amber-700'], ['Brand assets', 'Low', 'bg-emerald-100 text-emerald-700']] },
];

export default function Landing() {
  const [dark, toggleTheme] = useTheme();
  usePageMeta({
    title: 'TaskFlow | Kanban Project Management for Teams',
    description: 'TaskFlow is a Trello-style project management app. Plan work on Kanban boards, assign tasks, comment and get live updates with your team.',
  });

  // Free hosting sleeps when idle: wake the API up in the background while the visitor reads this page
  useEffect(() => {
    api.get('/health').catch(() => {});
  }, []);

  return (
    <div className="min-h-screen bg-white text-slate-800 dark:bg-slate-950 dark:text-slate-200">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/80 backdrop-blur dark:border-slate-800 dark:bg-slate-950/80">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6" aria-label="Main">
          <Link to="/" className="flex items-center gap-2 text-lg font-bold text-slate-900 dark:text-white">
            <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white"><CheckSquare size={18} /></span>
            TaskFlow
          </Link>
          <div className="flex items-center gap-1 sm:gap-2">
            <button type="button" onClick={toggleTheme} className="btn-ghost" aria-label="Toggle dark mode">
              {dark ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link to="/login" className="btn-ghost px-3 text-sm font-medium">Log in</Link>
            <Link to="/register" className="btn-primary">Get started</Link>
          </div>
        </nav>
      </header>

      <main>
        <section className="bg-gradient-to-b from-indigo-50 to-white dark:from-indigo-950/30 dark:to-slate-950">
          <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 py-16 sm:px-6 lg:grid-cols-2 lg:py-24">
            <div>
              <p className="inline-flex rounded-full bg-indigo-100 px-3 py-1 text-xs font-semibold text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300">
                Free · Real-time · Open source
              </p>
              <h1 className="mt-4 text-4xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-5xl">
                Plan, track and ship work together
              </h1>
              <p className="mt-4 max-w-xl text-lg text-slate-600 dark:text-slate-400">
                TaskFlow is a simple Kanban project manager for small teams. Organize tasks on boards, assign them,
                talk about them and watch progress update live.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link to="/register" className="btn-primary px-6 py-3 text-base">
                  Create free account <ArrowRight size={18} />
                </Link>
                <Link to="/login" className="btn-secondary px-6 py-3 text-base">Log in</Link>
              </div>
            </div>

            <div aria-hidden="true" className="card overflow-hidden p-4 shadow-xl">
              <div className="mb-3 flex items-center gap-2 text-sm font-semibold">
                <span className="h-3 w-3 rounded-full bg-indigo-500" /> Website Redesign
              </div>
              <div className="grid grid-cols-3 gap-3">
                {PREVIEW.map((col) => (
                  <div key={col.name} className="rounded-lg bg-slate-100 p-2 dark:bg-slate-800/60">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-semibold">
                      <span className={`h-2 w-2 rounded-full ${col.dot}`} /> {col.name}
                    </div>
                    <div className="space-y-2">
                      {col.cards.map(([title, level, cls]) => (
                        <div key={title} className="rounded-md border border-slate-200 bg-white p-2 text-xs shadow-sm dark:border-slate-700 dark:bg-slate-900">
                          <span className={`rounded px-1.5 py-0.5 text-[10px] font-medium ${cls}`}>{level}</span>
                          <p className="mt-1.5 flex items-start gap-1 font-medium"><GripVertical size={12} className="mt-0.5 shrink-0 text-slate-400" />{title}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6" aria-labelledby="features-title">
          <h2 id="features-title" className="text-center text-3xl font-bold text-slate-900 dark:text-white">Everything a small team needs</h2>
          <p className="mx-auto mt-3 max-w-2xl text-center text-slate-600 dark:text-slate-400">
            No clutter, no complicated setup. Just the features you use every day.
          </p>
          <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <article key={title} className="card p-6">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-indigo-100 text-indigo-600 dark:bg-indigo-500/20 dark:text-indigo-300">
                  <Icon size={20} />
                </span>
                <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">{title}</h3>
                <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-slate-50 dark:bg-slate-900/40" aria-labelledby="how-title">
          <div className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
            <h2 id="how-title" className="text-center text-3xl font-bold text-slate-900 dark:text-white">How it works</h2>
            <ol className="mt-10 grid gap-6 sm:grid-cols-3">
              {STEPS.map((step) => (
                <li key={step.n} className="text-center">
                  <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-indigo-600 text-lg font-bold text-white">{step.n}</span>
                  <h3 className="mt-4 text-lg font-semibold text-slate-900 dark:text-white">{step.title}</h3>
                  <p className="mt-1 text-sm text-slate-600 dark:text-slate-400">{step.text}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-4 py-16 text-center sm:px-6">
          <h2 className="text-3xl font-bold text-slate-900 dark:text-white">Ready to get organized?</h2>
          <p className="mt-3 text-slate-600 dark:text-slate-400">Create your free account in under a minute.</p>
          <Link to="/register" className="btn-primary mt-6 px-8 py-3 text-base">Get started free <ArrowRight size={18} /></Link>
        </section>
      </main>

      <footer className="border-t border-slate-200 py-8 text-center text-sm text-slate-500 dark:border-slate-800 dark:text-slate-400">
        <p>TaskFlow · Built with React, Node.js, Express, MongoDB and Socket.io</p>
        <p className="mt-1">Created for the CodeAlpha Full Stack Development internship.</p>
      </footer>
    </div>
  );
}