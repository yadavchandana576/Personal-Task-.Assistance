import { useMemo } from 'react';
import {
  AlarmClock, BarChart3, CalendarClock, CheckCircle2, ChevronRight,
  ClipboardList, ListTodo, Sparkles,
} from 'lucide-react';
import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer,
  Tooltip, XAxis, YAxis,
} from 'recharts';
import type { PageId } from '@/components/layout/Layout';
import { StatCard } from '@/components/ui/StatCard';
import { EmptyState } from '@/components/ui/EmptyState';
import { PriorityBadge } from '@/components/ui/Badge';
import { useTasks } from '@/hooks/useTasks';
import { useEvents } from '@/hooks/useEvents';
import { useSettings } from '@/hooks/useSettings';
import { findConflicts, formatTime, isOverdue, relativeDayLabel, todayISO, toISODate, addDaysISO, parseISO } from '@/utils/dateHelpers';
import type { Task } from '@/types';

interface DashboardPageProps {
  onNavigate: (page: PageId) => void;
}

const CHART_TOOLTIP_STYLE = {
  borderRadius: '0.75rem',
  border: '1px solid #e0e7ff',
  boxShadow: '0 4px 12px rgba(79, 70, 229, 0.1)',
  fontSize: '0.8rem',
};

export function DashboardPage({ onNavigate }: DashboardPageProps) {
  const { tasks, loading: tasksLoading, error: tasksError } = useTasks();
  const { events, loading: eventsLoading, error: eventsError } = useEvents();
  const { settings } = useSettings();
  const today = todayISO();

  const stats = useMemo(() => {
    const total = tasks.length;
    const pending = tasks.filter((t) => t.status === 'pending').length;
    const completed = tasks.filter((t) => t.status === 'completed').length;
    const overdue = tasks.filter((t) => isOverdue(t.due_date, t.status)).length;
    const todayEvents = events
      .filter((e) => e.event_date === today)
      .sort((a, b) => a.start_time.localeCompare(b.start_time));
    const upcoming = events
      .filter((e) => e.event_date > today)
      .sort((a, b) => (a.event_date + a.start_time).localeCompare(b.event_date + b.start_time))
      .slice(0, 5);
    return { total, pending, completed, overdue, todayEvents, upcoming };
  }, [tasks, events, today]);

  const completionData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const iso = addDaysISO(today, i - 6);
      const due = tasks.filter((t) => t.due_date === iso);
      const done = tasks.filter((t) => t.status === 'completed' && t.due_date === iso);
      const label = parseISO(iso).toLocaleDateString('en-US', { weekday: 'short' });
      return { day: label, Completed: done.length, Pending: due.length - done.length };
    });
  }, [tasks, today]);

  const priorityData = useMemo(() => {
    const pending = tasks.filter((t) => t.status === 'pending');
    return [
      { name: 'High', value: pending.filter((t) => t.priority === 'high').length },
      { name: 'Medium', value: pending.filter((t) => t.priority === 'medium').length },
      { name: 'Low', value: pending.filter((t) => t.priority === 'low').length },
    ];
  }, [tasks]);

  const categoryData = useMemo(() => {
    const counts = new Map<string, number>();
    for (const t of tasks) counts.set(t.category, (counts.get(t.category) ?? 0) + 1);
    return Array.from(counts.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [tasks]);

  const conflicts = useMemo(() => findConflicts(events), [events]);
  const todayHasConflict = conflicts.has(today);

  const todaysTasks = useMemo(
    () => tasks.filter((t) => t.due_date === today).slice(0, 5),
    [tasks, today]
  );

  const loading = tasksLoading || eventsLoading;
  const error = tasksError ?? eventsError;

  if (error) {
    return (
      <div className="rounded-2xl bg-rose-50 border border-rose-100 p-6 text-sm text-rose-700">
        Something went wrong while loading your data: {error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-indigo-500">
            {new Date().toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' })}
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-800 sm:text-3xl">
            Welcome back, {settings.userName || 'friend'}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {stats.pending > 0
              ? `You have ${stats.pending} pending task${stats.pending === 1 ? '' : 's'} and ${stats.todayEvents.length} event${stats.todayEvents.length === 1 ? '' : 's'} today.`
              : 'Your task list is clear. Nice work.'}
          </p>
        </div>
        <button
          onClick={() => onNavigate('assistant')}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:shadow-xl hover:shadow-indigo-300 active:scale-[0.98]"
        >
          <Sparkles className="h-4 w-4" /> Ask the assistant
        </button>
      </header>

      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Total tasks" value={loading ? '-' : stats.total} icon={ListTodo} gradient="from-purple-500 to-purple-600" />
        <StatCard label="Pending" value={loading ? '-' : stats.pending} icon={ClipboardList} gradient="from-amber-400 to-orange-500" />
        <StatCard label="Completed" value={loading ? '-' : stats.completed} icon={CheckCircle2} gradient="from-emerald-400 to-teal-500" />
        <StatCard label="Overdue" value={loading ? '-' : stats.overdue} icon={AlarmClock} gradient="from-rose-400 to-rose-600" hint={stats.overdue > 0 ? 'Needs attention' : 'All caught up'} />
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-5">
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 lg:col-span-3">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <BarChart3 className="h-4 w-4 text-indigo-500" /> Weekly productivity
            </h2>
            <span className="text-xs text-slate-400">Tasks due per day</span>
          </div>
          <div className="h-56">
            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">Loading chart...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={completionData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <defs>
                    <linearGradient id="gradCompleted" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#8b5cf6" stopOpacity={0.35} />
                      <stop offset="100%" stopColor="#8b5cf6" stopOpacity={0.02} />
                    </linearGradient>
                    <linearGradient id="gradPending" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="0%" stopColor="#6366f1" stopOpacity={0.25} />
                      <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef2ff" />
                  <XAxis dataKey="day" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} />
                  <Area type="monotone" dataKey="Completed" stroke="#8b5cf6" strokeWidth={2.5} fill="url(#gradCompleted)" />
                  <Area type="monotone" dataKey="Pending" stroke="#6366f1" strokeWidth={2} fill="url(#gradPending)" />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>

        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100 lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-700">Pending by priority</h2>
            <span className="text-xs text-slate-400">Open tasks</span>
          </div>
          <div className="h-56">
            {loading ? (
              <div className="flex h-full items-center justify-center text-sm text-slate-400">Loading chart...</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={priorityData} margin={{ top: 4, right: 4, bottom: 0, left: -20 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#eef2ff" />
                  <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={CHART_TOOLTIP_STYLE} cursor={{ fill: 'rgba(139, 92, 246, 0.06)' }} />
                  <Bar dataKey="value" radius={[8, 8, 0, 0]}>
                    {priorityData.map((entry, i) => (
                      <Cell key={i} fill={['#f43f5e', '#f59e0b', '#10b981'][i % 3]} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Today's schedule */}
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <CalendarClock className="h-4 w-4 text-indigo-500" /> Today's schedule
            </h2>
            <button onClick={() => onNavigate('calendar')} className="inline-flex items-center text-xs font-medium text-indigo-500 hover:text-indigo-700">
              Open calendar <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {todayHasConflict && (
            <div className="mb-3 rounded-xl bg-amber-50 border border-amber-100 px-3 py-2 text-xs text-amber-700">
              Two or more events overlap today. Check the calendar for details.
            </div>
          )}
          {loading ? (
            <p className="py-6 text-center text-sm text-slate-400">Loading schedule...</p>
          ) : stats.todayEvents.length === 0 ? (
            <EmptyState icon={CalendarClock} title="Nothing scheduled today" message="Enjoy the open block, or schedule something from the calendar." />
          ) : (
            <ul className="space-y-2">
              {stats.todayEvents.map((ev) => (
                <li key={ev.id} className="flex items-center gap-3 rounded-xl border border-indigo-50 bg-indigo-50/40 px-3 py-2.5 transition-colors hover:bg-indigo-50">
                  <div className="w-20 shrink-0 text-xs font-semibold text-indigo-600">
                    {formatTime(ev.start_time)}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-700">{ev.title}</p>
                    {ev.location && <p className="truncate text-xs text-slate-400">{ev.location}</p>}
                  </div>
                </li>
              ))}
            </ul>
          )}
          {todaysTasks.length > 0 && (
            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">Tasks due today</p>
              <ul className="space-y-1.5">
                {todaysTasks.map((t: Task) => (
                  <li key={t.id} className="flex items-center justify-between gap-2 text-sm">
                    <span className={t.status === 'completed' ? 'truncate text-slate-400 line-through' : 'truncate text-slate-700'}>{t.title}</span>
                    <PriorityBadge priority={t.priority} />
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        {/* Upcoming events */}
        <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <CalendarClock className="h-4 w-4 text-indigo-500" /> Upcoming events
            </h2>
            <button onClick={() => onNavigate('calendar')} className="inline-flex items-center text-xs font-medium text-indigo-500 hover:text-indigo-700">
              View all <ChevronRight className="h-3.5 w-3.5" />
            </button>
          </div>
          {loading ? (
            <p className="py-6 text-center text-sm text-slate-400">Loading events...</p>
          ) : stats.upcoming.length === 0 ? (
            <EmptyState icon={CalendarClock} title="No upcoming events" message="Events you add to the calendar will appear here." />
          ) : (
            <ul className="space-y-2">
              {stats.upcoming.map((ev) => (
                <li key={ev.id} className="flex items-center gap-3 rounded-xl border border-purple-50 bg-purple-50/40 px-3 py-2.5 transition-colors hover:bg-purple-50">
                  <div className="flex h-9 w-9 shrink-0 flex-col items-center justify-center rounded-lg bg-white text-center shadow-sm ring-1 ring-purple-100">
                    <span className="text-[10px] font-semibold uppercase leading-none text-purple-400">
                      {parseISO(ev.event_date).toLocaleDateString('en-US', { month: 'short' })}
                    </span>
                    <span className="text-sm font-bold leading-tight text-slate-700">{parseISO(ev.event_date).getDate()}</span>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-700">{ev.title}</p>
                    <p className="text-xs text-slate-400">
                      {relativeDayLabel(ev.event_date)} at {formatTime(ev.start_time)}
                    </p>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </section>

      {categoryData.length > 0 && (
        <section className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
          <h2 className="mb-4 text-sm font-semibold text-slate-700">Tasks by category</h2>
          <div className="flex flex-wrap gap-2">
            {categoryData.map((c) => (
              <span key={c.name} className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-50 to-indigo-50 px-3.5 py-1.5 text-sm font-medium text-indigo-700 ring-1 ring-inset ring-indigo-100">
                {c.name}
                <span className="rounded-full bg-white px-2 py-0.5 text-xs font-bold text-indigo-500">{c.value}</span>
              </span>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
