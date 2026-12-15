import { useMemo, useState } from 'react';
import { CalendarDays, ChevronLeft, ChevronRight, Clock, MapPin, Plus } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog, EventPreviewCard } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useEvents } from '@/hooks/useEvents';
import {
  DAY_NAMES, MONTH_NAMES, addDaysISO, findConflicts, formatDate, formatTime,
  parseISO, todayISO, toISODate,
} from '@/utils/dateHelpers';
import type { Event, EventInput } from '@/types';

type ViewMode = 'month' | 'week' | 'day';

function startOfWeekISO(iso: string): string {
  const d = parseISO(iso);
  return toISODate(new Date(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay()));
}

const EMPTY_EVENT: EventInput = {
  title: '',
  description: '',
  event_date: '',
  start_time: '09:00',
  end_time: '10:00',
  location: '',
};

export function CalendarPage() {
  const { events, loading, error, add, edit, remove } = useEvents();

  const [view, setView] = useState<ViewMode>('month');
  const [cursor, setCursor] = useState(() => todayISO());
  const [selectedDate, setSelectedDate] = useState(() => todayISO());

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<Event | null>(null);
  const [form, setForm] = useState<EventInput>(EMPTY_EVENT);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Confirmation flow state - no event change happens without it
  const [pendingSave, setPendingSave] = useState<EventInput & { id?: string } | null>(null);
  const [pendingDelete, setPendingDelete] = useState<Event | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const today = todayISO();

  const conflicts = useMemo(() => findConflicts(events), [events]);

  const monthGrid = useMemo(() => {
    const d = parseISO(cursor);
    const first = new Date(d.getFullYear(), d.getMonth(), 1);
    const start = startOfWeekISO(toISODate(first));
    return Array.from({ length: 42 }, (_, i) => addDaysISO(start, i));
  }, [cursor]);

  const weekDays = useMemo(() => {
    const start = startOfWeekISO(cursor);
    return Array.from({ length: 7 }, (_, i) => addDaysISO(start, i));
  }, [cursor]);

  const eventsOn = (iso: string) =>
    events.filter((e) => e.event_date === iso).sort((a, b) => a.start_time.localeCompare(b.start_time));

  const upcoming = useMemo(
    () => events.filter((e) => e.event_date >= today).slice(0, 6),
    [events, today]
  );

  const openCreate = (iso: string) => {
    setEditing(null);
    setForm({ ...EMPTY_EVENT, event_date: iso });
    setFormError(null);
    setFormOpen(true);
  };

  const openEdit = (ev: Event) => {
    setEditing(ev);
    setForm({
      title: ev.title,
      description: ev.description,
      event_date: ev.event_date,
      start_time: ev.start_time.slice(0, 5),
      end_time: ev.end_time.slice(0, 5),
      location: ev.location,
    });
    setFormError(null);
    setFormOpen(true);
  };

  const submitForm = () => {
    if (!form.title.trim()) { setFormError('Please give the event a title.'); return; }
    if (!form.event_date) { setFormError('Please choose a date.'); return; }
    if (form.end_time <= form.start_time) { setFormError('End time must be after the start time.'); return; }
    setFormError(null);
    // Show preview and wait for explicit confirmation
    setPendingSave({
      title: form.title.trim(),
      description: form.description.trim(),
      event_date: form.event_date,
      start_time: form.start_time,
      end_time: form.end_time,
      location: form.location.trim(),
      id: editing?.id,
    });
  };

  const executeSave = async () => {
    if (!pendingSave) return;
    const { id, ...payload } = pendingSave;
    try {
      if (id) await edit(id, payload);
      else await add(payload);
      setFormOpen(false);
      setPendingSave(null);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not save the event.');
      setPendingSave(null);
    }
  };

  const executeDelete = async () => {
    if (!pendingDelete) return;
    try {
      await remove(pendingDelete.id);
      setPendingDelete(null);
    } catch (e) {
      setActionError(e instanceof Error ? e.message : 'Could not delete the event.');
      setPendingDelete(null);
    }
  };

  const moveCursor = (dir: 1 | -1) => {
    if (view === 'month') {
      const d = parseISO(cursor);
      setCursor(toISODate(new Date(d.getFullYear(), d.getMonth() + dir, 1)));
    } else if (view === 'week') {
      setCursor(addDaysISO(cursor, dir * 7));
    } else {
      setCursor(addDaysISO(cursor, dir));
    }
  };

  const headerLabel =
    view === 'month'
      ? `${MONTH_NAMES[parseISO(cursor).getMonth()]} ${parseISO(cursor).getFullYear()}`
      : view === 'week'
        ? `${formatDate(weekDays[0])} - ${formatDate(weekDays[6])}`
        : formatDate(cursor);

  const selectedConflicts = conflicts.get(selectedDate);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-800">Calendar</h1>
          <p className="mt-1 text-sm text-slate-500">Plan your schedule. Events are only changed after you confirm.</p>
        </div>
        <button
          onClick={() => openCreate(selectedDate)}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-200 transition-all hover:shadow-xl hover:shadow-indigo-300 active:scale-[0.98]"
        >
          <Plus className="h-4 w-4" /> New event
        </button>
      </header>

      {error && <div className="rounded-2xl bg-rose-50 border border-rose-100 p-4 text-sm text-rose-700">{error}</div>}
      {actionError && <div className="rounded-2xl bg-rose-50 border border-rose-100 p-4 text-sm text-rose-700">{actionError}</div>}

      <section className="grid grid-cols-1 gap-4 xl:grid-cols-3">
        <div className="rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-100 sm:p-5 xl:col-span-2">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <button onClick={() => moveCursor(-1)} className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-indigo-50" aria-label="Previous">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <h2 className="min-w-[180px] text-center text-sm font-semibold text-slate-700 sm:text-base">{headerLabel}</h2>
              <button onClick={() => moveCursor(1)} className="rounded-lg p-2 text-slate-500 transition-colors hover:bg-indigo-50" aria-label="Next">
                <ChevronRight className="h-4 w-4" />
              </button>
              <button onClick={() => { setCursor(today); setSelectedDate(today); }} className="ml-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs font-medium text-slate-500 hover:bg-slate-50">
                Today
              </button>
            </div>
            <div className="flex rounded-xl bg-indigo-50 p-1">
              {(['month', 'week', 'day'] as ViewMode[]).map((v) => (
                <button
                  key={v}
                  onClick={() => setView(v)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition-all ${
                    view === v ? 'bg-white text-indigo-600 shadow-sm' : 'text-slate-500 hover:text-indigo-500'
                  }`}
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="flex h-80 items-center justify-center text-sm text-slate-400">Loading calendar...</div>
          ) : view === 'month' ? (
            <div>
              <div className="mb-1 grid grid-cols-7 gap-1">
                {DAY_NAMES.map((d) => (
                  <div key={d} className="py-1 text-center text-xs font-semibold uppercase tracking-wide text-slate-400">{d}</div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-1">
                {monthGrid.map((iso) => {
                  const inMonth = parseISO(iso).getMonth() === parseISO(cursor).getMonth();
                  const dayEvents = eventsOn(iso);
                  const hasConflict = conflicts.has(iso);
                  return (
                    <button
                      key={iso}
                      onClick={() => setSelectedDate(iso)}
                      onDoubleClick={() => openCreate(iso)}
                      className={`min-h-[72px] rounded-xl border p-1.5 text-left transition-all sm:min-h-[88px] ${
                        selectedDate === iso
                          ? 'border-indigo-400 bg-indigo-50/70 ring-2 ring-indigo-200'
                          : 'border-slate-100 hover:border-indigo-200 hover:bg-indigo-50/40'
                      } ${inMonth ? '' : 'opacity-40'}`}
                    >
                      <span className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                        iso === today ? 'bg-gradient-to-br from-purple-500 to-indigo-500 text-white' : 'text-slate-600'
                      }`}>
                        {parseISO(iso).getDate()}
                      </span>
                      <div className="mt-1 space-y-0.5">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <div key={ev.id} className={`truncate rounded px-1 py-0.5 text-[10px] font-medium ${
                            hasConflict ? 'bg-amber-100 text-amber-700' : 'bg-purple-100 text-purple-700'
                          }`}>
                            {ev.title}
                          </div>
                        ))}
                        {dayEvents.length > 2 && (
                          <div className="px-1 text-[10px] text-slate-400">+{dayEvents.length - 2} more</div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          ) : view === 'week' ? (
            <div className="space-y-2">
              {weekDays.map((iso) => {
                const dayEvents = eventsOn(iso);
                const hasConflict = conflicts.has(iso);
                return (
                  <div key={iso} className={`rounded-xl border p-3 transition-colors ${
                    iso === today ? 'border-indigo-300 bg-indigo-50/50' : 'border-slate-100'
                  }`}>
                    <div className="mb-2 flex items-center justify-between">
                      <button onClick={() => setSelectedDate(iso)} className="text-sm font-semibold text-slate-700 hover:text-indigo-600">
                        {DAY_NAMES[parseISO(iso).getDay()]}, {formatDate(iso)}
                      </button>
                      {hasConflict && <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-700">Overlapping events</span>}
                    </div>
                    {dayEvents.length === 0 ? (
                      <p className="text-xs text-slate-400">No events</p>
                    ) : (
                      <div className="flex flex-wrap gap-1.5">
                        {dayEvents.map((ev) => (
                          <button key={ev.id} onClick={() => openEdit(ev)} className="rounded-lg bg-purple-50 px-2.5 py-1 text-xs font-medium text-purple-700 ring-1 ring-inset ring-purple-100 hover:bg-purple-100">
                            {formatTime(ev.start_time)} {ev.title}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div>
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-semibold text-slate-700">{formatDate(cursor)}</h3>
                <button onClick={() => openCreate(cursor)} className="text-xs font-medium text-indigo-500 hover:text-indigo-700">+ Add for this day</button>
              </div>
              {eventsOn(cursor).length === 0 ? (
                <EmptyState icon={CalendarDays} title="Nothing scheduled" message="This day is free. Add an event with the button above." />
              ) : (
                <ul className="space-y-2">
                  {eventsOn(cursor).map((ev) => (
                    <li key={ev.id} className="flex items-center gap-3 rounded-xl border border-indigo-50 bg-indigo-50/40 px-3 py-2.5">
                      <div className="w-24 shrink-0 text-xs font-semibold text-indigo-600">
                        {formatTime(ev.start_time.slice(0, 5))} - {formatTime(ev.end_time.slice(0, 5))}
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-slate-700">{ev.title}</p>
                        {ev.location && <p className="flex items-center gap-1 truncate text-xs text-slate-400"><MapPin className="h-3 w-3" /> {ev.location}</p>}
                      </div>
                      <button onClick={() => openEdit(ev)} className="rounded-lg px-2.5 py-1 text-xs font-medium text-indigo-500 hover:bg-white">Edit</button>
                      <button onClick={() => setPendingDelete(ev)} className="rounded-lg px-2.5 py-1 text-xs font-medium text-rose-500 hover:bg-white">Delete</button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Side panel */}
        <div className="space-y-4">
          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">{formatDate(selectedDate)}</h2>
            {selectedConflicts && selectedConflicts.length > 0 && (
              <div className="mb-3 rounded-xl bg-amber-50 border border-amber-100 px-3 py-2 text-xs text-amber-700">
                Scheduling conflict: {selectedConflicts.join(' and ')} overlap on this day.
              </div>
            )}
            {eventsOn(selectedDate).length === 0 ? (
              <p className="text-sm text-slate-400">No events on this day.</p>
            ) : (
              <ul className="space-y-2">
                {eventsOn(selectedDate).map((ev) => (
                  <li key={ev.id}>
                    <button onClick={() => openEdit(ev)} className="w-full rounded-xl border border-slate-100 p-3 text-left transition-all hover:border-indigo-200 hover:bg-indigo-50/40">
                      <p className="text-sm font-medium text-slate-700">{ev.title}</p>
                      <p className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-400">
                        <Clock className="h-3 w-3" /> {formatTime(ev.start_time.slice(0, 5))} - {formatTime(ev.end_time.slice(0, 5))}
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <button
              onClick={() => openCreate(selectedDate)}
              className="mt-3 w-full rounded-xl border-2 border-dashed border-indigo-200 py-2 text-xs font-medium text-indigo-500 transition-colors hover:bg-indigo-50"
            >
              + Add event on this day
            </button>
          </div>

          <div className="rounded-2xl bg-white p-5 shadow-sm ring-1 ring-slate-100">
            <h2 className="mb-3 text-sm font-semibold text-slate-700">Upcoming events</h2>
            {upcoming.length === 0 ? (
              <p className="text-sm text-slate-400">Nothing coming up.</p>
            ) : (
              <ul className="space-y-2">
                {upcoming.map((ev) => (
                  <li key={ev.id} className="flex items-center gap-2 text-sm">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${conflicts.has(ev.event_date) ? 'bg-amber-400' : 'bg-indigo-400'}`} />
                    <span className="min-w-0 flex-1 truncate text-slate-600">{ev.title}</span>
                    <span className="shrink-0 text-xs text-slate-400">{formatDate(ev.event_date).replace(/, \d{4}/, '')}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </section>

      {/* Create / edit form */}
      <Modal open={formOpen} onClose={() => setFormOpen(false)} title={editing ? 'Edit event' : 'New event'}>
        <form onSubmit={(e) => { e.preventDefault(); submitForm(); }} className="space-y-4">
          <div>
            <label htmlFor="ev-title" className="mb-1 block text-sm font-medium text-slate-600">Title <span className="text-rose-400">*</span></label>
            <input
              id="ev-title"
              type="text"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="e.g. Team meeting"
              className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none transition-all focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100"
              autoFocus
            />
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label htmlFor="ev-date" className="mb-1 block text-sm font-medium text-slate-600">Date</label>
              <input id="ev-date" type="date" value={form.event_date} onChange={(e) => setForm({ ...form, event_date: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100" />
            </div>
            <div>
              <label htmlFor="ev-start" className="mb-1 block text-sm font-medium text-slate-600">Start</label>
              <input id="ev-start" type="time" value={form.start_time} onChange={(e) => setForm({ ...form, start_time: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100" />
            </div>
            <div>
              <label htmlFor="ev-end" className="mb-1 block text-sm font-medium text-slate-600">End</label>
              <input id="ev-end" type="time" value={form.end_time} onChange={(e) => setForm({ ...form, end_time: e.target.value })} className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100" />
            </div>
          </div>
          <div>
            <label htmlFor="ev-location" className="mb-1 block text-sm font-medium text-slate-600">Location</label>
            <input id="ev-location" type="text" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="e.g. Meeting room B (optional)" className="w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100" />
          </div>
          <div>
            <label htmlFor="ev-desc" className="mb-1 block text-sm font-medium text-slate-600">Notes</label>
            <textarea id="ev-desc" rows={2} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Optional details" className="w-full resize-none rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm text-slate-700 outline-none focus:border-indigo-300 focus:ring-4 focus:ring-indigo-100" />
          </div>
          {conflicts.has(form.event_date) && (
            <p className="rounded-xl bg-amber-50 border border-amber-100 px-3 py-2 text-xs text-amber-700">
              There are already events at overlapping times on this date. Saving will ask for confirmation first.
            </p>
          )}
          {formError && <p className="rounded-xl bg-rose-50 border border-rose-100 px-3 py-2 text-sm text-rose-600">{formError}</p>}
          <div className="flex justify-end gap-3 pt-1">
            <button type="button" onClick={() => setFormOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 transition-colors">
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-gradient-to-r from-purple-500 to-indigo-500 px-5 py-2 text-sm font-semibold text-white shadow-md transition-all hover:shadow-lg active:scale-[0.98]"
            >
              Review changes
            </button>
          </div>
        </form>
      </Modal>

      {/* MANDATORY confirmation before creating/updating an event */}
      <ConfirmDialog
        open={pendingSave !== null}
        title={pendingSave?.id ? 'Confirm event update' : 'Confirm event creation'}
        message={pendingSave?.id ? 'Do you want to save these changes to the event?' : 'Do you want to add this event to your calendar?'}
        confirmLabel={pendingSave?.id ? 'Yes, save changes' : 'Yes, create event'}
        onConfirm={executeSave}
        onCancel={() => setPendingSave(null)}
      >
        {pendingSave && <EventPreviewCard event={pendingSave} />}
      </ConfirmDialog>

      {/* MANDATORY confirmation before deleting an event */}
      <ConfirmDialog
        open={pendingDelete !== null}
        title="Confirm event deletion"
        message="This event will be permanently removed from your calendar."
        confirmLabel="Yes, delete event"
        destructive
        onConfirm={executeDelete}
        onCancel={() => setPendingDelete(null)}
      >
        {pendingDelete && (
          <EventPreviewCard
            event={{
              title: pendingDelete.title,
              description: pendingDelete.description,
              event_date: pendingDelete.event_date,
              start_time: pendingDelete.start_time.slice(0, 5),
              end_time: pendingDelete.end_time.slice(0, 5),
              location: pendingDelete.location,
            }}
          />
        )}
      </ConfirmDialog>
    </div>
  );
}
