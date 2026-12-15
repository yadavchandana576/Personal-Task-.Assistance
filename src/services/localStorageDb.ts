import type { Task, TaskInput, Event, EventInput } from '@/types';

const TASKS_KEY = 'ptm-local-tasks';
const EVENTS_KEY = 'ptm-local-events';

function iso(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function today(): string {
  return iso(new Date());
}

function addDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return iso(d);
}

function read<T>(key: string): T[] {
  try {
    const raw = localStorage.getItem(key);
    if (raw) return JSON.parse(raw) as T[];
  } catch {
    // corrupted or unavailable storage falls through to seeding
  }
  return [];
}

function write<T>(key: string, rows: T[]) {
  try {
    localStorage.setItem(key, JSON.stringify(rows));
  } catch {
    // storage full or blocked; changes stay in memory for this session
  }
}

function uuid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return 'id-' + Math.random().toString(36).slice(2) + Date.now().toString(36);
}

function delay<T>(value: T): Promise<T> {
  return new Promise((resolve) => resolve(value));
}

const SAMPLE_TASKS: Omit<Task, 'id' | 'created_at' | 'updated_at'>[] = [
  { title: 'Prepare Q1 budget report', description: 'Gather figures from accounting and draft the summary deck.', priority: 'high', due_date: today(), category: 'Work', status: 'pending' },
  { title: 'Book dentist appointment', description: 'Annual check-up, preferably an early morning slot.', priority: 'medium', due_date: addDays(2), category: 'Health', status: 'pending' },
  { title: 'Review project proposal', description: 'Leave comments on the agency\'s first draft.', priority: 'high', due_date: addDays(-2), category: 'Work', status: 'pending' },
  { title: 'Grocery run', description: 'Oat milk, spinach, salmon, coffee beans.', priority: 'low', due_date: addDays(1), category: 'Personal', status: 'pending' },
  { title: 'Morning workout', description: '45 minutes, legs and core.', priority: 'medium', due_date: today(), category: 'Health', status: 'completed' },
  { title: 'Pay electricity bill', description: 'Due before the 20th each month.', priority: 'high', due_date: addDays(4), category: 'Personal', status: 'pending' },
  { title: 'Read 20 pages', description: 'Currently on "Deep Work", chapter 4.', priority: 'low', due_date: addDays(-1), category: 'Personal', status: 'completed' },
  { title: 'Team sync agenda', description: 'Collect status updates and draft the agenda doc.', priority: 'medium', due_date: addDays(3), category: 'Work', status: 'pending' },
];

const SAMPLE_EVENTS: Omit<Event, 'id' | 'created_at'>[] = [
  { title: 'Team stand-up', description: 'Daily sync with the product team.', event_date: today(), start_time: '09:30:00', end_time: '10:00:00', location: 'Zoom' },
  { title: 'Client presentation', description: 'Present the roadmap draft to Acme Corp.', event_date: today(), start_time: '14:00:00', end_time: '15:30:00', location: 'Meeting room B' },
  { title: 'Lunch with Sarah', description: 'Catch up on the merger news.', event_date: addDays(1), start_time: '12:30:00', end_time: '13:30:00', location: 'Cafe Nero' },
  { title: 'Quarterly review', description: 'Leadership review of Q4 results.', event_date: addDays(2), start_time: '10:00:00', end_time: '12:00:00', location: 'Boardroom' },
  { title: 'Yoga class', description: 'Weekly vinyasa session.', event_date: addDays(3), start_time: '18:00:00', end_time: '19:00:00', location: 'Pure Fitness' },
  { title: 'Dentist appointment', description: 'Annual check-up.', event_date: addDays(5), start_time: '08:30:00', end_time: '09:15:00', location: 'Bright Smile Clinic' },
  { title: 'Sprint planning', description: 'Plan the next two-week sprint.', event_date: addDays(7), start_time: '11:00:00', end_time: '12:30:00', location: 'Zoom' },
  { title: 'Conference talk rehearsal', description: 'Dry run of the keynote slides.', event_date: addDays(9), start_time: '16:00:00', end_time: '17:30:00', location: 'Auditorium' },
];

function seedIfEmpty() {
  if (read<Task>(TASKS_KEY).length === 0) {
    const now = new Date().toISOString();
    const rows: Task[] = SAMPLE_TASKS.map((t) => ({ ...t, id: uuid(), created_at: now, updated_at: now }));
    write(TASKS_KEY, rows);
  }
  if (read<Event>(EVENTS_KEY).length === 0) {
    const now = new Date().toISOString();
    const rows: Event[] = SAMPLE_EVENTS.map((e) => ({ ...e, id: uuid(), created_at: now }));
    write(EVENTS_KEY, rows);
  }
}

export function localFetchTasks(): Promise<Task[]> {
  seedIfEmpty();
  return delay(read<Task>(TASKS_KEY).sort((a, b) => b.created_at.localeCompare(a.created_at)));
}

export function localCreateTask(input: TaskInput): Promise<Task> {
  const now = new Date().toISOString();
  const row: Task = { ...input, id: uuid(), created_at: now, updated_at: now };
  const rows = read<Task>(TASKS_KEY);
  rows.unshift(row);
  write(TASKS_KEY, rows);
  return delay(row);
}

export function localUpdateTask(id: string, input: Partial<TaskInput>): Promise<Task> {
  const rows = read<Task>(TASKS_KEY);
  const idx = rows.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error('Task not found');
  const updated: Task = { ...rows[idx], ...input, updated_at: new Date().toISOString() };
  rows[idx] = updated;
  write(TASKS_KEY, rows);
  return delay(updated);
}

export function localDeleteTask(id: string): Promise<void> {
  write(TASKS_KEY, read<Task>(TASKS_KEY).filter((r) => r.id !== id));
  return delay(undefined);
}

export function localFetchEvents(): Promise<Event[]> {
  seedIfEmpty();
  return delay(read<Event>(EVENTS_KEY).sort((a, b) => (a.event_date + a.start_time).localeCompare(b.event_date + b.start_time)));
}

export function localCreateEvent(input: EventInput): Promise<Event> {
  const row: Event = { ...input, id: uuid(), created_at: new Date().toISOString() };
  const rows = read<Event>(EVENTS_KEY);
  rows.push(row);
  write(EVENTS_KEY, rows);
  return delay(row);
}

export function localUpdateEvent(id: string, input: Partial<EventInput>): Promise<Event> {
  const rows = read<Event>(EVENTS_KEY);
  const idx = rows.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error('Event not found');
  const updated: Event = { ...rows[idx], ...input };
  rows[idx] = updated;
  write(EVENTS_KEY, rows);
  return delay(updated);
}

export function localDeleteEvent(id: string): Promise<void> {
  write(EVENTS_KEY, read<Event>(EVENTS_KEY).filter((r) => r.id !== id));
  return delay(undefined);
}
