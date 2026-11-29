import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { DragDropContext } from '@hello-pangea/dnd';
import { ArrowLeft, Search, Users, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/axios.js';
import useAuth from '../hooks/useAuth.js';
import { COLUMNS } from '../utils/constants.js';
import { getMyRole } from '../utils/format.js';
import Column from '../components/Column.jsx';
import TaskModal from '../components/TaskModal.jsx';
import MembersModal from '../components/MembersModal.jsx';
import { AvatarStack } from '../components/Avatar.jsx';
import { BoardSkeleton } from '../components/Skeletons.jsx';
import { socket } from '../lib/socket.js';
import usePageMeta from '../hooks/usePageMeta.js';

// key={id}: when the project changes React rebuilds the board with fresh state,
// so we never need to reset state manually inside an effect.
export default function ProjectBoardPage() {
  const { id } = useParams();
  return <ProjectBoard key={id} id={id} />;
}

function ProjectBoard({ id }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [membersOpen, setMembersOpen] = useState(false);

  // Filters (client side)
  const [search, setSearch] = useState('');
  const [priority, setPriority] = useState('');
  const [mineOnly, setMineOnly] = useState(false);
  const filtersActive = Boolean(search.trim() || priority || mineOnly);

  const load = useCallback(
    () =>
      Promise.all([api.get(`/projects/${id}`), api.get(`/projects/${id}/tasks`)]).then(([p, t]) => {
        setProject(p.data.project);
        setTasks(t.data.tasks);
      }),
    [id]
  );

  useEffect(() => {
    let cancelled = false;
    load()
      .catch((err) => !cancelled && setError(getErrorMessage(err)))
      .finally(() => !cancelled && setLoading(false));
    return () => { cancelled = true; };
  }, [load]);

  const upsertTask = useCallback((task) => {
    setTasks((prev) =>
      prev.some((t) => t._id === task._id) ? prev.map((t) => (t._id === task._id ? task : t)) : [...prev, task]
    );
  }, []);
  const removeTask = useCallback((taskId) => setTasks((prev) => prev.filter((t) => t._id !== taskId)), []);

  const myRole = useMemo(() => getMyRole(project, user), [project, user]);
  usePageMeta({ title: project ? `${project.name} | TaskFlow` : 'Project | TaskFlow', noindex: true });

  // Open task from URL (?task=ID) so notification links can deep-link
  const selectedId = searchParams.get('task');
  const selectedTask = tasks.find((t) => t._id === selectedId);
  const openTask = useCallback((taskId) => setSearchParams({ task: taskId }), [setSearchParams]);
  const closeTask = useCallback(() => setSearchParams({}), [setSearchParams]);

  // ---- Live updates: other people's changes appear without refreshing ----
  useEffect(() => {
    // Join the project room. After every (re)connect, also reload so nothing missed while offline is lost.
    const onConnect = () => socket.emit('join-project', id, () => load().catch(() => {}));
    if (socket.connected) socket.emit('join-project', id);
    socket.on('connect', onConnect);

    const onCreated = ({ task }) => upsertTask(task);
    const onUpdated = ({ task }) => upsertTask(task);
    const onMoved = ({ task, updates, by }) => {
      if (by === user.id) return; // my own drag: already shown instantly
      const changes = new Map(updates.map((u) => [String(u._id), u]));
      setTasks((prev) => {
        const base = prev.some((t) => t._id === task._id)
          ? prev.map((t) => (t._id === task._id ? task : t))
          : [...prev, task];
        return base.map((t) => (changes.has(t._id) ? { ...t, status: changes.get(t._id).status, order: changes.get(t._id).order } : t));
      });
    };
    const onDeleted = ({ taskId }) => {
      removeTask(taskId);
      setSearchParams((prev) => (prev.get('task') === taskId ? new URLSearchParams() : prev));
    };
    const onProjectUpdated = (updated) => setProject(updated);
    const onProjectDeleted = () => {
      toast.error('This project was deleted');
      navigate('/dashboard');
    };
    const onRemoved = ({ projectId }) => {
      if (projectId !== id) return;
      toast.error('You were removed from this project');
      navigate('/dashboard');
    };

    socket.on('task:created', onCreated);
    socket.on('task:updated', onUpdated);
    socket.on('task:moved', onMoved);
    socket.on('task:deleted', onDeleted);
    socket.on('project:updated', onProjectUpdated);
    socket.on('project:deleted', onProjectDeleted);
    socket.on('project:removed', onRemoved);

    return () => {
      socket.emit('leave-project', id);
      socket.off('connect', onConnect);
      socket.off('task:created', onCreated);
      socket.off('task:updated', onUpdated);
      socket.off('task:moved', onMoved);
      socket.off('task:deleted', onDeleted);
      socket.off('project:updated', onProjectUpdated);
      socket.off('project:deleted', onProjectDeleted);
      socket.off('project:removed', onRemoved);
    };
  }, [id, load, upsertTask, removeTask, user.id, navigate, setSearchParams]);

  const handleCreate = useCallback(
    async (status, title) => {
      const { data } = await api.post(`/projects/${id}/tasks`, { title, status });
      upsertTask(data.task);
    },
    [id, upsertTask]
  );

  // Tasks per column (filtered + sorted by order)
  const grouped = useMemo(() => {
    const q = search.trim().toLowerCase();
    const result = Object.fromEntries(COLUMNS.map((c) => [c.key, []]));
    tasks.forEach((t) => {
      if (q && !t.title.toLowerCase().includes(q)) return;
      if (priority && t.priority !== priority) return;
      if (mineOnly && !t.assignees.some((a) => a._id === user.id)) return;
      result[t.status]?.push(t);
    });
    Object.values(result).forEach((list) => list.sort((a, b) => a.order - b.order));
    return result;
  }, [tasks, search, priority, mineOnly, user.id]);

  // Drag & drop: update UI instantly (optimistic), then save; roll back on failure
  const onDragEnd = async ({ source, destination, draggableId }) => {
    if (!destination) return;
    if (destination.droppableId === source.droppableId && destination.index === source.index) return;

    const previous = tasks;
    const moving = tasks.find((t) => t._id === draggableId);
    const newStatus = destination.droppableId;

    const lists = {};
    COLUMNS.forEach((c) => { lists[c.key] = grouped[c.key].filter((t) => t._id !== draggableId); });
    lists[newStatus].splice(destination.index, 0, { ...moving, status: newStatus });
    setTasks(COLUMNS.flatMap((c) => lists[c.key].map((t, index) => ({ ...t, order: index }))));

    try {
      await api.patch(`/tasks/${draggableId}/move`, { status: newStatus, position: destination.index });
    } catch (err) {
      setTasks(previous);
      toast.error(getErrorMessage(err));
    }
  };

  const clearFilters = () => { setSearch(''); setPriority(''); setMineOnly(false); };

  if (loading) {
    return (
      <div className="flex h-full flex-col">
        <div className="px-4 py-5 sm:px-6"><div className="h-7 w-48 animate-pulse rounded bg-slate-200 dark:bg-slate-800" /></div>
        <BoardSkeleton />
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-md px-4 py-20 text-center">
        <h1 className="text-xl font-semibold">Could not open project</h1>
        <p className="mt-2 text-slate-500 dark:text-slate-400">{error}</p>
        <Link to="/dashboard" className="btn-primary mt-6">Back to dashboard</Link>
      </div>
    );
  }

  return (
    <div className="flex h-full flex-col">
      <div className="space-y-4 px-4 pb-4 pt-5 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <Link to="/dashboard" className="inline-flex min-h-11 items-center gap-1 text-sm text-slate-500 hover:text-indigo-600 dark:text-slate-400">
              <ArrowLeft size={14} /> All projects
            </Link>
            <div className="mt-1 flex items-center gap-3">
              <span className="h-3 w-3 shrink-0 rounded-full" style={{ backgroundColor: project.color }} />
              <h1 className="truncate text-2xl font-bold text-slate-900 dark:text-white">{project.name}</h1>
              <span
                title="Your role in this project"
                className="shrink-0 rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-medium capitalize text-indigo-700 dark:bg-indigo-500/20 dark:text-indigo-300"
              >
                {myRole}
              </span>
            </div>
            {project.description && (
              <p className="mt-1 line-clamp-1 text-sm text-slate-500 dark:text-slate-400">{project.description}</p>
            )}
          </div>
          <button type="button" onClick={() => setMembersOpen(true)} className="btn-secondary">
            <span aria-hidden="true">
              <AvatarStack users={project.members.map((m) => m.user)} max={4} size="xs" />
            </span>
            <Users size={16} aria-hidden="true" /> Members
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative w-full sm:w-64">
            <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input type="search" value={search} onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..." aria-label="Search tasks" className="input pl-9" />
          </div>
          <select value={priority} onChange={(e) => setPriority(e.target.value)} aria-label="Filter by priority" className="input w-auto">
            <option value="">All priorities</option>
            <option value="high">High</option>
            <option value="medium">Medium</option>
            <option value="low">Low</option>
          </select>
          <button type="button" onClick={() => setMineOnly((v) => !v)} aria-pressed={mineOnly}
            className={mineOnly ? 'btn-primary' : 'btn-secondary'}>
            My tasks
          </button>
          {filtersActive && (
            <>
              <button type="button" onClick={clearFilters} className="btn-ghost gap-1 text-sm">
                <X size={14} /> Clear
              </button>
              <span className="text-xs text-slate-500 dark:text-slate-400">Drag &amp; drop is paused while filters are active</span>
            </>
          )}
        </div>
      </div>

      <DragDropContext onDragEnd={onDragEnd}>
        <div className="flex min-h-0 flex-1 gap-4 overflow-x-auto px-4 pb-4 sm:px-6">
          {COLUMNS.map((column) => (
            <Column key={column.key} column={column} tasks={grouped[column.key]}
              onOpenTask={openTask} onCreate={handleCreate} dragDisabled={filtersActive} />
          ))}
        </div>
      </DragDropContext>

      {selectedTask && (
        <TaskModal key={selectedTask._id} task={selectedTask} members={project.members} myRole={myRole}
          onClose={closeTask} onUpdate={upsertTask} onDelete={removeTask} />
      )}

      {membersOpen && (
        <MembersModal project={project} myRole={myRole} onChange={setProject}
          onLeft={() => { toast.success('You left the project'); navigate('/dashboard'); }}
          onClose={() => setMembersOpen(false)} />
      )}
    </div>
  );
}