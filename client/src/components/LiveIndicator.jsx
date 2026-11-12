import { useSyncExternalStore } from 'react';
import { socket } from '../lib/socket.js';

const subscribe = (callback) => {
  socket.on('connect', callback);
  socket.on('disconnect', callback);
  return () => {
    socket.off('connect', callback);
    socket.off('disconnect', callback);
  };
};
const getSnapshot = () => socket.connected;

// Small "Live" dot in the navbar
export default function LiveIndicator() {
  const connected = useSyncExternalStore(subscribe, getSnapshot);
  return (
    <span
      title={connected ? 'Live updates are on' : 'Connecting to live updates...'}
      className="hidden items-center gap-1.5 px-2 text-xs text-slate-500 dark:text-slate-400 sm:flex"
    >
      <span className={`h-2 w-2 rounded-full ${connected ? 'bg-emerald-500' : 'animate-pulse bg-amber-500'}`} />
      {connected ? 'Live' : 'Connecting'}
    </span>
  );
}