import { getSupabase } from './supabaseClient';
import {
  localCreateEvent, localDeleteEvent, localFetchEvents, localUpdateEvent,
} from './localStorageDb';
import type { Event, EventInput } from '@/types';

export async function fetchEvents(): Promise<Event[]> {
  const sb = getSupabase();
  if (!sb) return localFetchEvents();
  const { data, error } = await sb.from('events').select('*').order('event_date', { ascending: true }).order('start_time', { ascending: true });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createEvent(input: EventInput): Promise<Event> {
  const sb = getSupabase();
  if (!sb) return localCreateEvent(input);
  const { data, error } = await sb.from('events').insert(input).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateEvent(id: string, input: Partial<EventInput>): Promise<Event> {
  const sb = getSupabase();
  if (!sb) return localUpdateEvent(id, input);
  const { data, error } = await sb.from('events').update(input).eq('id', id).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteEvent(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return localDeleteEvent(id);
  const { error } = await sb.from('events').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
