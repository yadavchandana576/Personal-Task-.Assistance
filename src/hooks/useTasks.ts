import { useCallback, useEffect, useState } from 'react';
import type { Task, TaskInput } from '@/types';
import { createTask, deleteTask, fetchTasks, updateTask } from '@/services/taskService';

export function useTasks() {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setTasks(await fetchTasks());
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to load tasks');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const add = useCallback(async (input: TaskInput) => {
    const t = await createTask(input);
    setTasks((prev) => [t, ...prev]);
    return t;
  }, []);

  const edit = useCallback(async (id: string, input: Partial<TaskInput>) => {
    const t = await updateTask(id, input);
    setTasks((prev) => prev.map((x) => (x.id === id ? t : x)));
    return t;
  }, []);

  const remove = useCallback(async (id: string) => {
    await deleteTask(id);
    setTasks((prev) => prev.filter((x) => x.id !== id));
  }, []);

  return { tasks, loading, error, add, edit, remove, reload: load };
}
