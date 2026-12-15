import { getSupabase } from './supabaseClient';
import {
  localCreateTask, localDeleteTask, localFetchTasks, localUpdateTask,
} from './localStorageDb';
import type { Task, TaskInput } from '@/types';

export async function fetchTasks(): Promise<Task[]> {
  const sb = getSupabase();
  if (!sb) return localFetchTasks();
  const { data, error } = await sb.from('tasks').select('*').order('created_at', { ascending: false });
  if (error) throw new Error(error.message);
  return data ?? [];
}

export async function createTask(input: TaskInput): Promise<Task> {
  const sb = getSupabase();
  if (!sb) return localCreateTask(input);
  const { data, error } = await sb.from('tasks').insert(input).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function updateTask(id: string, input: Partial<TaskInput>): Promise<Task> {
  const sb = getSupabase();
  if (!sb) return localUpdateTask(id, input);
  const { data, error } = await sb.from('tasks').update({ ...input, updated_at: new Date().toISOString() }).eq('id', id).select().single();
  if (error) throw new Error(error.message);
  return data;
}

export async function deleteTask(id: string): Promise<void> {
  const sb = getSupabase();
  if (!sb) return localDeleteTask(id);
  const { error } = await sb.from('tasks').delete().eq('id', id);
  if (error) throw new Error(error.message);
}
