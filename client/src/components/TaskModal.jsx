import { useEffect, useState } from 'react';
import { Send, Trash2 } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/axios.js';
import useAuth from '../hooks/useAuth.js';
import { PRIORITIES } from '../utils/constants.js';
import { timeAgo, toDateInput } from '../utils/format.js';
import Avatar from './Avatar.jsx';
import Modal from './Modal.jsx';
import Spinner from './Spinner.jsx';
import { socket } from '../lib/socket.js';

export default function TaskModal({ task, members, myRole, onClose, onUpdate, onDelete }) {
  const { user } = useAuth();
  const [title, setTitle] = useState(task.title);
  const [description, setDescription] = useState(task.description || '');
  const [comments, setComments] = useState(null);
  const [text, setText] = useState('');
  const [posting, setPosting] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const assigneeIds = task.assignees.map((a) => a._id);
  const canDelete = task.createdBy?._id === user.id || myRole !== 'member';

  useEffect(() => {
    let cancelled = false;
    api
      .get(`/tasks/${task._id}/comments`)
      .then((res) => !cancelled && setComments(res.data.comments))
      .catch((err) => {
        if (cancelled) return;
        setComments([]);
        toast.error(getErrorMessage(err));
      });
    return () => { cancelled = true; };
  }, [task._id]);

    // Live comments from other people
  useEffect(() => {
    const onAdded = ({ comment, taskId }) => {
      if (taskId !== task._id) return;
      setComments((list) => (list && !list.some((c) => c._id === comment._id) ? [...list, comment] : list));
    };
    const onDeleted = ({ commentId, taskId }) => {
      if (taskId !== task._id) return;
      setComments((list) => (list ? list.filter((c) => c._id !== commentId) : list));
    };
    socket.on('comment:added', onAdded);
    socket.on('comment:deleted', onDeleted);
    return () => {
      socket.off('comment:added', onAdded);
      socket.off('comment:deleted', onDeleted);
    };
  }, [task._id]);

  const save = async (patch) => {
    try {
      const { data } = await api.patch(`/tasks/${task._id}`, patch);
      onUpdate(data.task);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const saveTitle = () => {
    const value = title.trim();
    if (!value) return setTitle(task.title);
    if (value !== task.title) save({ title: value });
  };

  const saveDescription = () => {
    const value = description.trim();
    if (value !== (task.description || '')) save({ description: value });
  };

  // Title and description save on blur. Escape or a backdrop click closes the modal WITHOUT a blur,
  // so every way of closing goes through here and saves pending edits first.
  const handleClose = () => {
    saveTitle();
    saveDescription();
    onClose();
  };

  const toggleAssignee = async (userId) => {
    const next = assigneeIds.includes(userId)
      ? assigneeIds.filter((id) => id !== userId)
      : [...assigneeIds, userId];
    try {
      const { data } = await api.patch(`/tasks/${task._id}/assign`, { assignees: next });
      onUpdate(data.task);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const addComment = async (e) => {
    e.preventDefault();
    const value = text.trim();
    if (!value || posting) return;
    setPosting(true);
    try {
      const { data } = await api.post(`/tasks/${task._id}/comments`, { text: value });
      // the live event may arrive before this response, so avoid adding the same comment twice
      setComments((list) =>
        (list || []).some((c) => c._id === data.comment._id) ? list : [...(list || []), data.comment]
      );
      setText('');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setPosting(false);
    }
  };

  const removeComment = async (commentId) => {
    try {
      await api.delete(`/comments/${commentId}`);
      setComments((list) => list.filter((c) => c._id !== commentId));
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  const handleDelete = async () => {
    if (!window.confirm('Delete this task? Its comments will be deleted too.')) return;
    setDeleting(true);
    try {
      await api.delete(`/tasks/${task._id}`);
      onDelete(task._id);
      onClose();
      toast.success('Task deleted');
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
    }
  };

  return (
    <Modal title="Task details" onClose={handleClose} size="max-w-2xl">
      <div className="space-y-6">
        <div>
          <input
            value={title} onChange={(e) => setTitle(e.target.value)} onBlur={saveTitle} maxLength={150}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            aria-label="Task title"
            className="w-full rounded-lg border border-transparent bg-transparent px-2 py-2 -mx-2 text-xl font-semibold text-slate-900 hover:border-slate-300 focus:border-indigo-500 focus:outline-none dark:text-white dark:hover:border-slate-700"
          />
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Created by {task.createdBy?.name || 'Unknown'} · {timeAgo(task.createdAt)}
          </p>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="t-priority" className="label">Priority</label>
            <select id="t-priority" value={task.priority} onChange={(e) => save({ priority: e.target.value })} className="input">
              {Object.entries(PRIORITIES).map(([key, p]) => (
                <option key={key} value={key}>{p.label}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="t-due" className="label">Due date</label>
            <input id="t-due" type="date" value={toDateInput(task.dueDate)}
              onChange={(e) => save({ dueDate: e.target.value || null })} className="input" />
          </div>
        </div>

        <div>
          <span className="label">Assignees</span>
          <div className="flex flex-wrap gap-2">
            {members.map(({ user: m }) => {
              const active = assigneeIds.includes(m._id);
              return (
                <button
                  key={m._id} type="button" onClick={() => toggleAssignee(m._id)} aria-pressed={active}
                  className={`flex min-h-10 items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-sm transition ${
                    active
                      ? 'border-indigo-500 bg-indigo-50 text-indigo-700 dark:bg-indigo-500/15 dark:text-indigo-300'
                      : 'border-slate-300 text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <Avatar user={m} size="xs" /> {m.name}
                </button>
              );
            })}
          </div>
        </div>

        <div>
          <label htmlFor="t-desc" className="label">Description</label>
          <textarea id="t-desc" rows={4} value={description} maxLength={2000}
            onChange={(e) => setDescription(e.target.value)} onBlur={saveDescription}
            placeholder="Add more details about this task..." className="input resize-none" />
        </div>

        <div>
          <h3 className="mb-3 text-sm font-semibold">Comments {comments && `(${comments.length})`}</h3>

          {comments === null ? (
            <div className="flex justify-center py-4 text-indigo-600"><Spinner /></div>
          ) : (
            <ul className="space-y-4">
              {comments.length === 0 && (
                <li className="text-sm text-slate-500 dark:text-slate-400">No comments yet. Start the conversation.</li>
              )}
              {comments.map((c) => (
                <li key={c._id} className="flex gap-3">
                  <Avatar user={c.author} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium">{c.author?.name}</span>
                      <span className="text-xs text-slate-500 dark:text-slate-400">{timeAgo(c.createdAt)}</span>
                      {(c.author?._id === user.id || myRole !== 'member') && (
                        <button type="button" onClick={() => removeComment(c._id)}
                          className="-my-3 ml-auto inline-flex min-h-10 items-center px-2 text-xs text-slate-500 hover:text-red-600 dark:text-slate-400 dark:hover:text-red-400">Delete</button>
                      )}
                    </div>
                    <p className="mt-0.5 whitespace-pre-wrap break-words text-sm text-slate-700 dark:text-slate-300">{c.text}</p>
                  </div>
                </li>
              ))}
            </ul>
          )}

          <form onSubmit={addComment} className="mt-4 flex gap-2">
            <input value={text} onChange={(e) => setText(e.target.value)} maxLength={1000}
              placeholder="Write a comment..." aria-label="Write a comment" className="input" />
            <button type="submit" disabled={posting || !text.trim()} className="btn-primary" aria-label="Post comment">
              {posting ? <Spinner className="h-4 w-4" /> : <Send size={16} />}
            </button>
          </form>
        </div>

        {canDelete && (
          <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
            <button type="button" onClick={handleDelete} disabled={deleting} className="btn-danger">
              <Trash2 size={16} /> Delete task
            </button>
          </div>
        )}
      </div>
    </Modal>
  );
}