import { useState } from 'react';
import { UserPlus, X } from 'lucide-react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/axios.js';
import useAuth from '../hooks/useAuth.js';
import Avatar from './Avatar.jsx';
import Modal from './Modal.jsx';
import Spinner from './Spinner.jsx';

export default function MembersModal({ project, myRole, onChange, onLeft, onClose }) {
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [role, setRole] = useState('member');
  const [adding, setAdding] = useState(false);
  const canManage = myRole !== 'member';

  const addMember = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setAdding(true);
    try {
      const { data } = await api.post(`/projects/${project._id}/members`, { email: email.trim(), role });
      onChange(data.project);
      setEmail('');
      toast.success('Member added');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  const canRemove = (m) => {
    if (m.role === 'owner') return false;
    if (m.user._id === user.id) return true; // leave project
    return canManage && (m.role !== 'admin' || myRole === 'owner');
  };

  const removeMember = async (m) => {
    const isSelf = m.user._id === user.id;
    if (!window.confirm(isSelf ? 'Leave this project?' : `Remove ${m.user.name} from this project?`)) return;
    try {
      const { data } = await api.delete(`/projects/${project._id}/members/${m.user._id}`);
      if (isSelf) onLeft();
      else onChange(data.project);
    } catch (err) {
      toast.error(getErrorMessage(err));
    }
  };

  return (
    <Modal title="Project members" onClose={onClose}>
      {canManage && (
        <form onSubmit={addMember} className="mb-5 flex flex-col gap-2 sm:flex-row">
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)}
            placeholder="Member's email" aria-label="Member's email" className="input" />
          {myRole === 'owner' && (
            <select value={role} onChange={(e) => setRole(e.target.value)} aria-label="Role" className="input sm:w-32">
              <option value="member">Member</option>
              <option value="admin">Admin</option>
            </select>
          )}
          <button type="submit" disabled={adding || !email.trim()} className="btn-primary shrink-0">
            {adding ? <Spinner className="h-4 w-4" /> : <UserPlus size={16} />} Add
          </button>
        </form>
      )}

      <ul className="divide-y divide-slate-200 dark:divide-slate-800">
        {project.members.map((m) => (
          <li key={m.user._id} className="flex items-center gap-3 py-3">
            <Avatar user={m.user} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium">
                {m.user.name} {m.user._id === user.id && <span className="text-slate-500 dark:text-slate-400">(you)</span>}
              </p>
              <p className="truncate text-xs text-slate-500 dark:text-slate-400">{m.user.email}</p>
            </div>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-xs font-medium capitalize text-slate-600 dark:bg-slate-800 dark:text-slate-300">
              {m.role}
            </span>
            {canRemove(m) && (
              <button type="button" onClick={() => removeMember(m)} className="btn-ghost !p-1.5 hover:!text-red-600"
                aria-label={m.user._id === user.id ? 'Leave project' : `Remove ${m.user.name}`}>
                <X size={16} />
              </button>
            )}
          </li>
        ))}
      </ul>
      {!canManage && (
        <p className="mt-4 text-xs text-slate-500 dark:text-slate-400">Only project admins and the owner can add or remove members.</p>
      )}
    </Modal>
  );
}