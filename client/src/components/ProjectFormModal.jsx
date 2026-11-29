import { useState } from 'react';
import toast from 'react-hot-toast';
import api, { getErrorMessage } from '../api/axios.js';
import { PROJECT_COLORS } from '../utils/constants.js';
import Modal from './Modal.jsx';
import Spinner from './Spinner.jsx';

// Used for both "create project" (project = null) and "edit project"
export default function ProjectFormModal({ project, onClose, onSaved }) {
  const isEdit = Boolean(project);
  const [name, setName] = useState(project?.name || '');
  const [description, setDescription] = useState(project?.description || '');
  const [color, setColor] = useState(project?.color || PROJECT_COLORS[0]);
  const [saving, setSaving] = useState(false);

  const onSubmit = async (e) => {
    e.preventDefault();
    if (name.trim().length < 2) return toast.error('Project name must be at least 2 characters');
    setSaving(true);
    try {
      const payload = { name: name.trim(), description: description.trim(), color };
      const { data } = isEdit
        ? await api.patch(`/projects/${project._id}`, payload)
        : await api.post('/projects', payload);
      toast.success(isEdit ? 'Project updated' : 'Project created');
      onSaved(data.project);
      onClose();
    } catch (err) {
      toast.error(getErrorMessage(err));
      setSaving(false);
    }
  };

  return (
    <Modal title={isEdit ? 'Edit project' : 'New project'} onClose={onClose}>
      <form onSubmit={onSubmit} className="space-y-4">
        <div>
          <label htmlFor="p-name" className="label">Project name</label>
          <input id="p-name" autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={80}
            placeholder="e.g. Website Redesign" className="input" />
        </div>
        <div>
          <label htmlFor="p-desc" className="label">Description <span className="text-slate-500 dark:text-slate-400">(optional)</span></label>
          <textarea id="p-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} maxLength={500}
            placeholder="What is this project about?" className="input resize-none" />
        </div>
        <div>
          <span className="label">Color</span>
          <div className="flex flex-wrap gap-2">
            {PROJECT_COLORS.map((c) => (
              <button key={c} type="button" onClick={() => setColor(c)} aria-label={`Color ${c}`} aria-pressed={color === c}
                style={{ backgroundColor: c }}
                className={`h-8 w-8 rounded-full transition ${color === c ? 'ring-2 ring-offset-2 ring-slate-900 dark:ring-white dark:ring-offset-slate-900' : 'hover:scale-110'}`} />
            ))}
          </div>
        </div>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" onClick={onClose} className="btn-secondary">Cancel</button>
          <button type="submit" disabled={saving} className="btn-primary">
            {saving && <Spinner className="h-4 w-4" />}
            {isEdit ? 'Save changes' : 'Create project'}
          </button>
        </div>
      </form>
    </Modal>
  );
}