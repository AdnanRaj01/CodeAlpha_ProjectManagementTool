import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck } from 'lucide-react';
import toast from 'react-hot-toast';
import api from '../api/axios.js';
import { socket } from '../lib/socket.js';
import { timeAgo } from '../utils/format.js';
import Spinner from './Spinner.jsx';

export default function NotificationBell() {
  const navigate = useNavigate();
  const rootRef = useRef(null);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [open, setOpen] = useState(false);
  const [status, setStatus] = useState('loading'); // loading | ready | error

  const load = useCallback(() => {
    api
      .get('/notifications')
      .then((res) => {
        setItems(res.data.notifications);
        setUnread(res.data.unreadCount);
        setStatus('ready');
      })
      .catch(() => setStatus((current) => (current === 'ready' ? current : 'error')));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Live: new notification arrives -> badge + toast. After a reconnect, resync what was missed.
  useEffect(() => {
    let connectedBefore = socket.connected;
    const onNew = (n) => {
      setItems((prev) => (prev.some((x) => x._id === n._id) ? prev : [n, ...prev].slice(0, 30)));
      setUnread((count) => count + 1);
      toast(n.message, { icon: '🔔' });
    };
    const onConnect = () => {
      if (connectedBefore) load();
      connectedBefore = true;
    };
    socket.on('notification:new', onNew);
    socket.on('connect', onConnect);
    return () => {
      socket.off('notification:new', onNew);
      socket.off('connect', onConnect);
    };
  }, [load]);

  // Close on outside click or Escape
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => !rootRef.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('mousedown', onDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const openItem = (n) => {
    setOpen(false);
    if (!n.isRead) {
      setItems((prev) => prev.map((x) => (x._id === n._id ? { ...x, isRead: true } : x)));
      setUnread((count) => Math.max(0, count - 1));
      api.patch(`/notifications/${n._id}/read`).catch(() => {});
    }
    if (n.link) navigate(n.link);
  };

  const markAllRead = () => {
    setItems((prev) => prev.map((x) => ({ ...x, isRead: true })));
    setUnread(0);
    api.patch('/notifications/read-all').catch(() => {});
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="btn-ghost relative"
        aria-label={`Notifications, ${unread} unread`}
        aria-haspopup="true"
        aria-expanded={open}
      >
        <Bell size={18} />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? '9+' : unread}
          </span>
        )}
      </button>

      {open && (
        <div className="card fixed inset-x-3 top-16 z-50 overflow-hidden shadow-xl sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-96">
          <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
            <h2 className="text-sm font-semibold">Notifications</h2>
            {unread > 0 && (
              <button type="button" onClick={markAllRead} className="flex items-center gap-1 text-xs font-medium text-indigo-600 hover:underline dark:text-indigo-400">
                <CheckCheck size={14} /> Mark all as read
              </button>
            )}
          </div>

          <ul className="max-h-96 divide-y divide-slate-100 overflow-y-auto dark:divide-slate-800">
            {status === 'loading' && (
              <li className="flex justify-center px-4 py-8 text-indigo-600">
                <span role="status" aria-label="Loading notifications"><Spinner /></span>
              </li>
            )}
            {status === 'error' && (
              <li className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">
                Could not load notifications.{' '}
                <button type="button" onClick={() => { setStatus('loading'); load(); }} className="font-medium text-indigo-600 underline dark:text-indigo-400">
                  Try again
                </button>
              </li>
            )}
            {status === 'ready' && items.length === 0 && (
              <li className="px-4 py-8 text-center text-sm text-slate-500 dark:text-slate-400">You&apos;re all caught up.</li>
            )}
            {items.map((n) => (
              <li key={n._id}>
                <button
                  type="button"
                  onClick={() => openItem(n)}
                  className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-slate-50 dark:hover:bg-slate-800/60 ${n.isRead ? '' : 'bg-indigo-50/60 dark:bg-indigo-500/10'}`}
                >
                  <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? 'bg-transparent' : 'bg-indigo-600'}`} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-sm text-slate-800 dark:text-slate-200">{n.message}</span>
                    <span className="mt-0.5 block text-xs text-slate-600 dark:text-slate-400">{timeAgo(n.createdAt)}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}