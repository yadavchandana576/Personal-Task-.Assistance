import type { Priority, TaskStatus } from '@/types';

const priorityStyles: Record<Priority, string> = {
  high: 'bg-rose-50 text-rose-600 ring-rose-200',
  medium: 'bg-amber-50 text-amber-700 ring-amber-200',
  low: 'bg-emerald-50 text-emerald-600 ring-emerald-200',
};

const statusStyles: Record<TaskStatus, string> = {
  pending: 'bg-indigo-50 text-indigo-600 ring-indigo-200',
  completed: 'bg-emerald-50 text-emerald-600 ring-emerald-200',
};

export function PriorityBadge({ priority }: { priority: Priority }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${priorityStyles[priority]}`}>
      {priority.charAt(0).toUpperCase() + priority.slice(1)}
    </span>
  );
}

export function StatusBadge({ status }: { status: TaskStatus }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset ${statusStyles[status]}`}>
      {status.charAt(0).toUpperCase() + status.slice(1)}
    </span>
  );
}
