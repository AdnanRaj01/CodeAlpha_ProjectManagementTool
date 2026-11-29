// Shade 700 keeps the white initials readable (contrast of at least 4.5:1)
const COLORS = [
  'bg-indigo-700', 'bg-emerald-700', 'bg-amber-700', 'bg-rose-700',
  'bg-sky-700', 'bg-violet-700', 'bg-teal-700', 'bg-orange-700',
];
const SIZES = {
  xs: 'h-5 w-5 text-[10px]',
  sm: 'h-7 w-7 text-xs',
  md: 'h-9 w-9 text-sm',
  lg: 'h-12 w-12 text-base',
};

export default function Avatar({ user, size = 'sm', className = '' }) {
  const name = user?.name || '?';
  const initials = name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((w) => w[0].toUpperCase())
    .join('');
  const color = COLORS[[...name].reduce((sum, c) => sum + c.charCodeAt(0), 0) % COLORS.length];
  const base = `${SIZES[size]} shrink-0 rounded-full ring-2 ring-white dark:ring-slate-900 ${className}`;

  if (user?.avatar) {
    return <img src={user.avatar} alt={name} title={name} className={`${base} object-cover`} />;
  }
  return (
    <div title={name} className={`${base} ${color} flex items-center justify-center font-semibold text-white`}>
      {initials}
    </div>
  );
}

export function AvatarStack({ users = [], max = 4, size = 'sm' }) {
  const shown = users.slice(0, max);
  const extra = users.length - shown.length;
  return (
    <div className="flex items-center -space-x-2">
      {shown.map((u) => (
        <Avatar key={u._id} user={u} size={size} />
      ))}
      {extra > 0 && (
        <div
          className={`${SIZES[size]} flex shrink-0 items-center justify-center rounded-full bg-slate-200 font-medium text-slate-600 ring-2 ring-white dark:bg-slate-700 dark:text-slate-200 dark:ring-slate-900`}
        >
          +{extra}
        </div>
      )}
    </div>
  );
}