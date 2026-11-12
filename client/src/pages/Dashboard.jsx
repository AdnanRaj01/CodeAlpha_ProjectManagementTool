import { useCallback, useEffect, useMemo, useState } from 'react';
import { FolderKanban, Plus, Search } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/axios.js';
import useAuth from '../hooks/useAuth.js';
import { getMyRole } from '../utils/format.js';
import ProjectCard from '../components/ProjectCard.jsx';
import ProjectFormModal from '../components/ProjectFormModal.jsx';
import { ProjectCardSkeleton } from '../components/Skeletons.jsx';
import { socket } from '../lib/socket.js';
import usePageMeta from '../hooks/usePageMeta.js';

export default function Dashboard() {
  const { user } = useAuth();
  const [projects, setProjects] = useState(null); // null = loading
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);

    usePageMeta({ title: 'Dashboard | TaskFlow', noindex: true });

  const loadProjects = useCallback(() => {
    api
      .get('/projects')
      .then((res) => setProjects(res.data.projects))
      .catch((err) => {
        setError(getErrorMessage(err));
        setProjects((prev) => prev ?? []);
      });
  }, []);

  useEffect(() => {
    loadProjects();
  }, [loadProjects]);

  // Live: added to / removed from / project deleted -> refresh the list. After a reconnect, resync too.
  useEffect(() => {
    let connectedBefore = socket.connected;
    const onNotification = (n) => {
      if (['added_to_project', 'removed_from_project', 'project_deleted'].includes(n.type)) loadProjects();
    };
    const onConnect = () => {
      if (connectedBefore) loadProjects();
      connectedBefore = true;
    };
    socket.on('notification:new', onNotification);
    socket.on('connect', onConnect);
    return () => {
      socket.off('notification:new', onNotification);
      socket.off('connect', onConnect);
    };
  }, [loadProjects]);

  const filtered = useMemo(() => {
    if (!projects) return [];
    const q = query.trim().toLowerCase();
    return q ? projects.filter((p) => p.name.toLowerCase().includes(q)) : projects;
  }, [projects, query]);

  const openCreate = () => { setEditing(null); setFormOpen(true); };
  const openEdit = useCallback((p) => { setEditing(p); setFormOpen(true); }, []);

  const handleSaved = (saved) => {
      setProjects((prev) => {
      const list = prev ?? [];
      const exists = list.some((p) => p._id === saved._id);
      if (exists) return list.map((p) => (p._id === saved._id ? { ...p, ...saved } : p)); // keeps taskStats
      return [{ ...saved, taskStats: { total: 0, done: 0 } }, ...list];
    });
  };

  const handleDelete = useCallback(async (p) => {
    if (!window.confirm(`Delete "${p.name}" and all its tasks? This cannot be undone.`)) return;
    try {
      await api.delete(`/projects/${p._id}`);
      setProjects((list) => list.filter((x) => x._id !== p._id));
      toast.success('Project deleted');
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  }, []);

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">
            Hi, {user.name.split(' ')[0]} 👋
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {projects ? `You have ${projects.length} project${projects.length === 1 ? '' : 's'}` : 'Loading your projects...'}
          </p>
        </div>
        <button type="button" onClick={openCreate} className="btn-primary">
          <Plus size={18} /> New project
        </button>
      </div>

      <div className="relative mt-6 max-w-sm">
        <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
        <input type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search projects..."
          aria-label="Search projects" className="input pl-9" />
      </div>

      {error && (
        <div role="alert" className="mt-6 rounded-lg bg-red-50 px-4 py-3 text-sm text-red-700 dark:bg-red-500/10 dark:text-red-300">
          {error}
        </div>
      )}

      <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {projects === null && Array.from({ length: 6 }).map((_, i) => <ProjectCardSkeleton key={i} />)}
        {filtered.map((p) => (
          <ProjectCard key={p._id} project={p} role={getMyRole(p, user)} onEdit={openEdit} onDelete={handleDelete} />
        ))}
      </div>

      {projects && !error && filtered.length === 0 && (
        <div className="mt-10 flex flex-col items-center rounded-xl border-2 border-dashed border-slate-300 px-6 py-14 text-center dark:border-slate-700">
          <FolderKanban size={40} className="text-slate-400" />
          <h2 className="mt-3 text-lg font-semibold">{query ? 'No matching projects' : 'No projects yet'}</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            {query ? 'Try a different search term.' : 'Create your first project to start adding tasks.'}
          </p>
          {!query && (
            <button type="button" onClick={openCreate} className="btn-primary mt-5">
              <Plus size={18} /> Create project
            </button>
          )}
        </div>
      )}

      {formOpen && (
        <ProjectFormModal project={editing} onClose={() => setFormOpen(false)} onSaved={handleSaved} />
      )}
    </div>
  );
}