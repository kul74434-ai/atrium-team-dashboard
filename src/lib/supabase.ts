import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  MemberId,
  ProjectItem,
  Subtask,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TeamNotification,
} from '../data/teamData';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() ?? '';
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() ?? '';

export const isCloudEnabled = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase: SupabaseClient | null = isCloudEnabled
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
  : null;

export interface DbTaskRow {
  id: string;
  title: string;
  description: string;
  project_id: string;
  assignee_id: MemberId;
  assignee_ids?: MemberId[] | null;
  priority: TaskPriority;
  status: TaskStatus;
  due_date: string;
  due_time: string | null;
  created_at: string;
  completed_at: string | null;
  duration_hours: number | null;
  subtasks: Subtask[];
  source?: string;
}

export interface DbNotificationRow {
  id: string;
  title: string;
  subtitle: string;
  category: 'urgent' | 'review' | 'info';
  urgent_tag: boolean;
  unread: boolean;
  avatar_key: 'olya' | 'alina' | 'vitya' | 'alert' | 'check';
  linked_task_id: string | null;
  created_at: string;
}

export function dbRowToTask(row: DbTaskRow): TaskItem {
  const ids =
    Array.isArray(row.assignee_ids) && row.assignee_ids.length > 0
      ? Array.from(new Set(row.assignee_ids))
      : [row.assignee_id];
  return {
    id: row.id,
    title: row.title,
    description: row.description ?? '',
    projectId: row.project_id,
    assigneeId: ids[0],
    assigneeIds: ids,
    priority: row.priority,
    status: row.status,
    dueDate: row.due_date,
    dueTime: row.due_time ?? undefined,
    createdAt: row.created_at,
    completedAt: row.completed_at ?? undefined,
    durationHours: row.duration_hours !== null ? Number(row.duration_hours) : undefined,
    subtasks: Array.isArray(row.subtasks) ? row.subtasks : [],
  };
}

export function taskToDbRow(task: TaskItem, source = 'web'): DbTaskRow {
  const ids =
    Array.isArray(task.assigneeIds) && task.assigneeIds.length > 0
      ? Array.from(new Set(task.assigneeIds))
      : [task.assigneeId];
  return {
    id: task.id,
    title: task.title,
    description: task.description ?? '',
    project_id: task.projectId,
    assignee_id: ids[0],
    assignee_ids: ids,
    priority: task.priority,
    status: task.status,
    due_date: task.dueDate,
    due_time: task.dueTime ?? null,
    created_at: task.createdAt,
    completed_at: task.completedAt ?? null,
    duration_hours: task.durationHours ?? null,
    subtasks: task.subtasks ?? [],
    source,
  };
}

export function dbRowToProject(row: {
  id: string;
  name: string;
  description: string;
  color: string;
}): ProjectItem {
  return {
    id: row.id,
    name: row.name,
    description: row.description ?? '',
    color: row.color ?? '#6355E8',
  };
}

export function formatRelativeTimeRu(iso: string): string {
  const diffMin = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 60000));
  if (diffMin < 1) return 'только что';
  if (diffMin < 60) return `${diffMin}м назад`;
  const hrs = Math.floor(diffMin / 60);
  if (hrs < 24) return `${hrs}ч назад`;
  return `${Math.floor(hrs / 24)}д назад`;
}

export function dbRowToNotification(row: DbNotificationRow): TeamNotification {
  return {
    id: row.id,
    title: row.title,
    subtitle: row.subtitle,
    timeAgo: formatRelativeTimeRu(row.created_at),
    category: row.category,
    urgentTag: row.urgent_tag,
    unread: row.unread,
    avatarKey: row.avatar_key,
    linkedTaskId: row.linked_task_id ?? undefined,
  };
}

export async function notifyTelegramEdge(
  type: 'created' | 'review' | 'done',
  task: TaskItem,
  projectName: string
) {
  if (!isCloudEnabled) return;
  try {
    await fetch(`${SUPABASE_URL}/functions/v1/telegram-webhook?action=notify`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${SUPABASE_ANON_KEY}`,
      },
      body: JSON.stringify({ type, task, projectName }),
    });
  } catch {
    // non-blocking notification
  }
}
