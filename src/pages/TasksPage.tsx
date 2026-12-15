import { useMemo, useState } from 'react';
import { CheckSquare, ListFilter, Pencil, Plus, Search, Trash2 } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { PriorityBadge, StatusBadge } from '@/components/ui/Badge';
import { useTasks } from '@/hooks/useTasks';
import { useSettings } from '@/hooks/useSettings';
import { formatDate, isOverdue, todayISO } from '@/utils/dateHelpers';
import type { Priority, Task, TaskInput, TaskStatus } from '@/types';

const EMPTY_FORM: TaskInput = {
  title: '',
  description: '',
  priority: 'medium',
  due_date: null,
  category: 'General',
  status: 'pending',
};

type PriorityFilter = 'all' | Priority;
type StatusFilter = 'all' | TaskStatus;

export function TasksPage() {
  const { tasks, loading, error, add, edit, remove } = useTasks();
  const { settings } = useSettings();

  const [search, setSearch] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<PriorityFilter>('all');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');

  const [formOpen, setFormOpen] = useState(false);
  const [editingTask, setEditingTask] = useState<Task | null>(null);
  const [form, setForm] = useState<TaskInput>(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Task | null>(null);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const categories = useMemo(
    () => Array.from(new Set(tasks.map((t) => t.category).filter(Boolean))).sort(),
    [tasks]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tasks.filter((t) => {
      if (q && !(t.title.toLowerCase().includes(q) || t.description.toLowerCase().includes(q))) return false;
      if (priorityFilter !== 'all' && t.priority !== priorityFilter) return false;
      if (statusFilter !== 'all' && t.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && t.category !== categoryFilter) return false;
      return true;
    });
  }, [tasks, search, priorityFilter, statusFilter, categoryFilter]);

  const openCreate = () => {
    setEditingTask(null);
    setForm({ ...EMPTY_FORM, category: settings.defaultTaskCategory });
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (task: Task) => {
    setEditingTask(task);
    setForm({
      title: task.title,
      description: task.description,
      priority: task.priority,
      due_date: task.due_date,
      category: task.category,
      status: task.status,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const handleSubmit = async () => {
    if (!form.title.trim()) {
      setFormError('Please give the task a title.');
      return;
    }
    setSaving(true);
    setFormError(null);
    try {
      const payload: TaskInput = { ...form, title: form.title.trim() };
      if (editingTask) await edit(editingTask.id, payload);
      else await add(payload);
      setFormOpen(false);
    } catch (e) {
      setFormError(e instanceof Error ? e.message : 'Could not save the task. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const toggleStatus = async (task: Task) => {
    try {
      await edit(task.id, { status: task.status === 'completed' ? 'pending' : 'completed' });
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Could not update the task.');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await remove(deleteTarget.id);
      setDeleteTarget(null);
    } catch (e) {
      setDeleteError(e instanceof Error ? e.message : 'Could not delete the task.');
      setDeleteTarget(null);
    }
  };

  const today = todayISO();

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Tasks</h1>
          <p className="mt-1 text-sm text-slate-500">Plan, track and complete everything on your plate.</p>
        </div>
        <button
          onClick={openCreate}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:shadow-xl hover:shadow-indigo-300 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" /> New task
        </button>
      </header>

      <section className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search tasks..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50/50 py-2.5 pl-10 pr-4 text-sm text-slate-700 placeholder:text-slate-400 outline-none transition-all focus:border-indigo-300 focus:bg-white focus:ring-4 focus:ring-indigo-100"
            />
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <ListFilter className="h-4 w-4 text-slate-400" />
            <select value={priorityFilter} onChange={(e) => setPriorityFilter(e.target.value as PriorityFilter)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 outline-none transition-all focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100">
              <option value="all">All priorities</option>
              <option value="high">High</option>
              <option value="medium">Medium</option>
              <option value="low">Low</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as StatusFilter)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 outline-none transition-all focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100">
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="completed">Completed</option>
            </select>
            <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 outline-none transition-all focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100">
              <option value="all">All categories</option>
              {categories.map((c) => <option key={c} value={c}>{c}</option>)}
            </select>
          </div>
        </div>
      </section>

      {error && (
        <div className="rounded-2xl bg-rose-50 border border-rose-100 p-4 text-sm text-rose-700">{error}</div>
      )}
      {deleteError && (
        <div className="rounded-2xl bg-rose-50 border border-rose-100 p-4 text-sm text-rose-700">{deleteError}</div>
      )}

      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-20 animate-pulse rounded-2xl bg-white/60 ring-1 ring-slate-100" />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={CheckSquare}
          title={search || priorityFilter !== 'all' || statusFilter !== 'all' || categoryFilter !== 'all' ? 'No matching tasks' : 'No tasks yet'}
          message={search || priorityFilter !== 'all' || statusFilter !== 'all' || categoryFilter !== 'all' ? 'Try changing your search or filters.' : 'Create your first task with the button above, or ask the AI assistant.'}
        />
      ) : (
        <ul className="space-y-3">
          {filtered.map((task) => {
            const overdue = isOverdue(task.due_date, task.status);
            return (
              <li key={task.id} className="group rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100 transition-all hover:shadow-md">
                <div className="flex items-start gap-3">
                  <button
                    onClick={() => toggleStatus(task)}
                    aria-label={task.status === 'completed' ? 'Mark as pending' : 'Mark as completed'}
                    className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full border-2 transition-all ${
                      task.status === 'completed'
                        ? 'border-emerald-400 bg-emerald-400 text-white'
                        : 'border-slate-300 hover:border-indigo-400 hover:bg-indigo-50'
                    }`}
                  >
                    {task.status === 'completed' && (
                      <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none"><path d="M2.5 6.5L5 9l4.5-5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>
                    )}
                  </button>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className={`text-sm font-semibold ${task.status === 'completed' ? 'text-slate-400 line-through' : 'text-slate-800'}`}>
                        {task.title}
                      </h3>
                      <PriorityBadge priority={task.priority} />
                      <StatusBadge status={task.status} />
                      {overdue && <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-semibold text-rose-600">Overdue</span>}
                    </div>
                    {task.description && <p className="mt-1 line-clamp-2 text-sm text-slate-500">{task.description}</p>}
                    <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-400">
                      <span className={overdue ? 'font-semibold text-rose-500' : ''}>
                        Due {formatDate(task.due_date)}{task.due_date === today ? ' (today)' : ''}
                      </span>
                      {task.category && <span className="rounded-full bg-indigo-50 px-2 py-0.5 text-indigo-500">{task.category}</span>}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1">
                    <button onClick={() => openEdit(task)} className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-indigo-50 hover:text-indigo-600" aria-label="Edit task">
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button onClick={() => { setDeleteError(null); setDeleteTarget(task); }} className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-rose-50 hover:text-rose-600" aria-label="Delete task">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}

      {/* Create / edit modal */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editingTask ? 'Edit task' : 'New task'}>
        <form
          onSubmit={(e) => { e.preventDefault(); handleSubmit(); }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="task-title" className="mb-1 block text-sm font-medium text-slate-600">Title <span className="text-rose-400">*</span></label>
            <input
              id="task-title"
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="What needs to be done?"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition-all focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
              autoFocus
            />
          </div>
          <div>
            <label htmlFor="task-desc" className="mb-1 block text-sm font-medium text-slate-600">Description</label>
            <textarea
              id="task-desc"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              rows={3}
              placeholder="Add details (optional)"
              className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition-all focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="task-priority" className="mb-1 block text-sm font-medium text-slate-600">Priority</label>
              <select id="task-priority" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value as Priority })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100">
                <option value="high">High</option>
                <option value="medium">Medium</option>
                <option value="low">Low</option>
              </select>
            </div>
            <div>
              <label htmlFor="task-status" className="mb-1 block text-sm font-medium text-slate-600">Status</label>
              <select id="task-status" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as TaskStatus })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100">
                <option value="pending">Pending</option>
                <option value="completed">Completed</option>
              </select>
            </div>
            <div>
              <label htmlFor="task-due" className="mb-1 block text-sm font-medium text-slate-600">Due date</label>
              <input
                id="task-due"
                type="date"
                value={form.due_date ?? ''}
                onChange={(e) => setForm({ ...form, due_date: e.target.value || null })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
              />
            </div>
            <div>
              <label htmlFor="task-category" className="mb-1 block text-sm font-medium text-slate-600">Category</label>
              <input
                id="task-category"
                type="text"
                list="task-category-options"
                value={form.category}
                onChange={(e) => setForm({ ...form, category: e.target.value })}
                placeholder="e.g. Work"
                className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
              />
              <datalist id="task-category-options">
                {categories.map((c) => <option key={c} value={c} />)}
              </datalist>
            </div>
          </div>
          {formError && <p className="rounded-xl bg-rose-50 border border-rose-100 px-3 py-2 text-sm text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-3 pt-1">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 px-5 py-2 text-sm font-semibold text-white shadow-md transition-all hover:shadow-lg active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {saving ? 'Saving...' : editingTask ? 'Save changes' : 'Create task'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete confirmation */}
      <ConfirmDialog
        open={deleteTarget !== null}
        title="Delete task"
        message={`Are you sure you want to delete "${deleteTarget?.title ?? ''}"? This cannot be undone.`}
        confirmLabel="Delete"
        destructive
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
