import { memo } from 'react';
import { Link } from 'react-router-dom';
import { Pencil, Trash2 } from 'lucide-react';
import { AvatarStack } from './Avatar.jsx';

function ProjectCard({ project, role, onEdit, onDelete }) {
  const { total = 0, done = 0 } = project.taskStats || {};
  const percent = total ? Math.round((done / total) * 100) : 0;
  const memberUsers = project.members.map((m) => m.user);

  return (
    <div className="card group relative overflow-hidden transition hover:-translate-y-0.5 hover:shadow-md">
      <div className="h-1.5" style={{ backgroundColor: project.color }} />

      <Link to={`/projects/${project._id}`} className="block p-5 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-500">
        <div className="flex items-start justify-between gap-2 pr-24 sm:pr-14">
          <h2 className="line-clamp-1 text-base font-semibold text-slate-900 dark:text-white">{project.name}</h2>
        </div>
        <p className="mt-1 line-clamp-2 min-h-[2.5rem] text-sm text-slate-500 dark:text-slate-400">
          {project.description || 'No description'}
        </p>

        <div className="mt-4">
          <div className="mb-1 flex justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{done}/{total} tasks done</span>
            <span>{percent}%</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div className="h-full rounded-full transition-all" style={{ width: `${percent}%`, backgroundColor: project.color }} />
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between">
          <AvatarStack users={memberUsers} max={4} />
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
            {role}
          </span>
        </div>
      </Link>

      {(role !== 'member') && (
        <div className="absolute right-3 top-4 flex gap-1 sm:opacity-0 sm:transition sm:group-hover:opacity-100 sm:focus-within:opacity-100">
          <button type="button" onClick={() => onEdit(project)} className="btn-ghost !p-1.5" aria-label="Edit project">
            <Pencil size={15} />
          </button>
          {role === 'owner' && (
            <button type="button" onClick={() => onDelete(project)} className="btn-ghost !p-1.5 hover:!text-red-600" aria-label="Delete project">
              <Trash2 size={15} />
            </button>
          )}
        </div>
      )}
    </div>
  );
}

export default memo(ProjectCard);