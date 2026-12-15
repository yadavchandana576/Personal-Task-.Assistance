export type Priority = 'high' | 'medium' | 'low';
export type TaskStatus = 'pending' | 'completed';

export interface Task {
  id: string;
  title: string;
  description: string;
  priority: Priority;
  due_date: string | null;
  category: string;
  status: TaskStatus;
  created_at: string;
  updated_at: string;
}

export interface Event {
  id: string;
  title: string;
  description: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
  created_at: string;
}

export interface TaskInput {
  title: string;
  description: string;
  priority: Priority;
  due_date: string | null;
  category: string;
  status: TaskStatus;
}

export interface EventInput {
  title: string;
  description: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location: string;
}

export interface AiExtractedTask {
  title: string;
  description?: string;
  priority: Priority;
  due_date: string | null;
  category?: string;
}

export interface AiExtractedEvent {
  title: string;
  description?: string;
  event_date: string;
  start_time: string;
  end_time: string;
  location?: string;
}

export interface AiExtractionResult {
  tasks: AiExtractedTask[];
  events: AiExtractedEvent[];
  suggestions: string[];
  source: 'openai' | 'fallback';
}

export type ConfirmAction = 'create' | 'update' | 'delete';

export interface PendingEventChange {
  action: ConfirmAction;
  event: EventInput & { id?: string };
  original?: Event;
}

export interface Settings {
  userName: string;
  workDayStart: string;
  workDayEnd: string;
  defaultTaskCategory: string;
  notificationsEnabled: boolean;
  notifyOverdue: boolean;
  notifyUpcoming: boolean;
  upcomingWindowHours: number;
  theme: 'light' | 'lavender' | 'indigo';
}
