import { useState } from 'react';
import { Droppable } from '@hello-pangea/dnd';
import { Plus } from 'lucide-react';
import toast from 'react-hot-toast';
import { getErrorMessage } from '../api/axios.js';
import TaskCard from './TaskCard.jsx';
import Spinner from './Spinner.jsx';

export default function Column({ column, tasks, onOpenTask, onCreate, dragDisabled }) {
  const [adding, setAdding] = useState(false);
  const [title, setTitle] = useState('');
  const [saving, setSaving] = useState(false);

  const cancel = () => { setAdding(false); setTitle(''); };

  const submit = async (e) => {
    e.preventDefault();
    const value = title.trim();
    if (!value || saving) return;
    setSaving(true);
    try {
      await onCreate(column.key, value);
      setTitle(''); // keep the form open to add more quickly
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <section
      aria-label={column.label}
      className="flex max-h-full w-72 shrink-0 flex-col rounded-xl bg-slate-100 dark:bg-slate-900/60 sm:w-80"
    >
      <header className="flex items-center gap-2 px-3 py-3">
        <span className={`h-2.5 w-2.5 rounded-full ${column.dot}`} />
        <h2 className="text-sm font-semibold">{column.label}</h2>
        <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-600 dark:bg-slate-800 dark:text-slate-300">
          {tasks.length}
        </span>
      </header>

      <Droppable droppableId={column.key}>
        {(provided, snapshot) => (
          <div
            ref={provided.innerRef}
            {...provided.droppableProps}
            className={`min-h-[3rem] flex-1 space-y-2 overflow-y-auto px-2 pb-2 transition-colors ${
              snapshot.isDraggingOver ? 'bg-indigo-50 dark:bg-indigo-500/10' : ''
            }`}
          >
            {tasks.map((task, index) => (
              <TaskCard key={task._id} task={task} index={index} onOpen={onOpenTask} dragDisabled={dragDisabled} />
            ))}
            {provided.placeholder}
          </div>
        )}
      </Droppable>

      <div className="p-2">
        {adding ? (
          <form onSubmit={submit} className="space-y-2">
            <textarea
              autoFocus rows={2} value={title} maxLength={150}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submit(e); }
                if (e.key === 'Escape') cancel();
              }}
              placeholder="Task title... (Enter to add)"
              className="input resize-none"
            />
            <div className="flex items-center gap-2">
              <button type="submit" disabled={saving || !title.trim()} className="btn-primary !px-3 !py-1.5">
                {saving && <Spinner className="h-3.5 w-3.5" />} Add task
              </button>
              <button type="button" onClick={cancel} className="btn-ghost !px-3 !py-1.5 text-sm">Cancel</button>
            </div>
          </form>
        ) : (
          <button
            type="button" onClick={() => setAdding(true)}
            className="flex min-h-11 w-full items-center gap-2 rounded-lg px-2 py-2 text-sm text-slate-600 transition hover:bg-slate-200 hover:text-slate-900 dark:text-slate-400 dark:hover:bg-slate-800 dark:hover:text-slate-100"
          >
            <Plus size={16} /> Add task
          </button>
        )}
      </div>
    </section>
  );
}