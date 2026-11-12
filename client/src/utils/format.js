export const formatDate = (d) =>
  d ? new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric', timeZone: 'UTC' }) : '';

// ISO date -> "YYYY-MM-DD" for <input type="date">
export const toDateInput = (d) => (d ? new Date(d).toISOString().slice(0, 10) : '');

export const isOverdue = (d, status) => {
  if (!d || status === 'done') return false;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  return new Date(d) < today;
};

export const timeAgo = (d) => {
  const seconds = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (seconds < 60) return 'just now';
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(d).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
};

// Role of the current user inside a project (owner / admin / member)
export const getMyRole = (project, user) => {
  const m = project?.members?.find((x) => x.user?._id === user?.id);
  return m?.role || (user?.role === 'admin' ? 'admin' : 'member');
};