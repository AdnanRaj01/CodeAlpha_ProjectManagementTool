import { memo } from 'react';
import { Draggable } from '@hello-pangea/dnd';
import { AlignLeft, Calendar } from 'lucide-react';
import { PRIORITIES } from '../utils/constants.js';
import { formatDate, isOverdue } from '../utils/format.js';
import { AvatarStack } from './Avatar.jsx';

function TaskCard({ task, index, onOpen, dragDisabled }) {
  const priority = PRIORITIES[task.priority];
  const overdue = isOverdue(task.dueDate, task.status);

  return (
    <Draggable draggableId={task._id} index={index} isDragDisabled={dragDisabled}>
      {(provided, snapshot) => (
        <div
          ref={provided.innerRef}
          {...provided.draggableProps}
          {...provided.dragHandleProps}
          onClick={() => onOpen(task._id)}
          onKeyDown={(e) => e.key === 'Enter' && onOpen(task._id)}
          className={`card cursor-pointer select-none p-3 transition-shadow ${
            snapshot.isDragging
              ? 'shadow-xl ring-2 ring-indigo-500'
              : 'hover:border-indigo-300 hover:shadow-md dark:hover:border-indigo-500/50'
          }`}
        >
          <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${priority.cls}`}>
            {priority.label}
          </span>
          <h4 className="mt-2 line-clamp-2 text-sm font-medium text-slate-900 dark:text-slate-100">{task.title}</h4>

          <div className="mt-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
              {task.dueDate && (
                <span className={`inline-flex items-center gap-1 rounded px-1.5 py-0.5 ${overdue ? 'bg-red-100 font-medium text-red-700 dark:bg-red-500/15 dark:text-red-300' : ''}`}>
                  <Calendar size={12} /> {formatDate(task.dueDate)}
                </span>
              )}
              {task.description && <AlignLeft size={14} aria-label="Has description" />}
            </div>
            {task.assignees.length > 0 && <AvatarStack users={task.assignees} max={3} size="xs" />}
          </div>
        </div>
      )}
    </Draggable>
  );
}

export default memo(TaskCard);