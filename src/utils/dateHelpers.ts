export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export function toISODate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function todayISO(): string {
  return toISODate(new Date());
}

export function addDaysISO(iso: string, days: number): string {
  const d = new Date(iso + 'T00:00:00');
  d.setDate(d.getDate() + days);
  return toISODate(d);
}

export function parseISO(iso: string): Date {
  return new Date(iso + 'T00:00:00');
}

export function formatDate(iso: string | null): string {
  if (!iso) return 'No date';
  return parseISO(iso).toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric', year: 'numeric',
  });
}

export function formatDateShort(iso: string | null): string {
  if (!iso) return 'No date';
  return parseISO(iso).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function isOverdue(iso: string | null, status: string): boolean {
  if (!iso || status === 'completed') return false;
  return iso < todayISO();
}

export function relativeDayLabel(iso: string): string {
  const t = todayISO();
  if (iso === t) return 'Today';
  if (iso === addDaysISO(t, 1)) return 'Tomorrow';
  if (iso === addDaysISO(t, -1)) return 'Yesterday';
  return formatDate(iso);
}

export function formatTime(t: string): string {
  const [hStr, m] = t.split(':');
  const h = parseInt(hStr, 10);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${m} ${suffix}`;
}

export function toMinutes(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + m;
}

export function minutesToTime(mins: number): string {
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export interface ConflictGroup {
  dates: Map<string, { start: number; end: number; title: string; id: string }[]>;
}

export function findConflicts(events: { id: string; event_date: string; start_time: string; end_time: string; title: string }[]) {
  const byDate = new Map<string, { start: number; end: number; title: string; id: string }[]>();
  for (const e of events) {
    const list = byDate.get(e.event_date) ?? [];
    list.push({ start: toMinutes(e.start_time), end: toMinutes(e.end_time), title: e.title, id: e.id });
    byDate.set(e.event_date, list);
  }
  const conflicts = new Map<string, string[]>();
  for (const [date, list] of byDate) {
    list.sort((a, b) => a.start - b.start);
    for (let i = 0; i < list.length; i++) {
      for (let j = i + 1; j < list.length; j++) {
        if (list[j].start < list[i].end) {
          if (!conflicts.has(date)) conflicts.set(date, []);
          const titles = conflicts.get(date)!;
          if (!titles.includes(list[i].title)) titles.push(list[i].title);
          if (!titles.includes(list[j].title)) titles.push(list[j].title);
        } else break;
      }
    }
  }
  return conflicts;
}
