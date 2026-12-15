import { useCallback, useEffect, useState } from 'react';
import type { Event, EventInput } from '@/types';
import { createEvent, deleteEvent, fetchEvents, updateEvent } from '@/services/eventService';

export function useEvents() {
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setEvents(await fetchEvents());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load events');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = useCallback(async (input: EventInput) => {
    const ev = await createEvent(input);
    setEvents((prev) => [...prev, ev].sort((a, b) => (a.event_date + a.start_time).localeCompare(b.event_date + b.start_time)));
    return ev;
  }, []);

  const edit = useCallback(async (id: string, input: Partial<EventInput>) => {
    const ev = await updateEvent(id, input);
    setEvents((prev) => prev.map((x) => (x.id === id ? ev : x)));
    return ev;
  }, []);

  const remove = useCallback(async (id: string) => {
    await deleteEvent(id);
    setEvents((prev) => prev.filter((x) => x.id !== id));
  }, []);

  return { events, loading, error, add, edit, remove, reload: load };
}
