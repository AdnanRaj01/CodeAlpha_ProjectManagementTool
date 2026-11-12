export const COLUMNS = [
  { key: 'todo', label: 'To Do', dot: 'bg-slate-400' },
  { key: 'in-progress', label: 'In Progress', dot: 'bg-blue-500' },
  { key: 'review', label: 'Review', dot: 'bg-amber-500' },
  { key: 'done', label: 'Done', dot: 'bg-emerald-500' },
];

export const PRIORITIES = {
  low: {
    label: 'Low',
    cls: 'bg-emerald-100 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300',
  },
  medium: {
    label: 'Medium',
    cls: 'bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-300',
  },
  high: {
    label: 'High',
    cls: 'bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300',
  },
};

export const PROJECT_COLORS = [
  '#6366f1', '#8b5cf6', '#ec4899', '#ef4444',
  '#f97316', '#eab308', '#22c55e', '#06b6d4',
];