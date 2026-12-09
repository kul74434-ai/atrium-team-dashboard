export type MemberId = 'olya' | 'alina' | 'vitya';

export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';

export type NavSection =
  | 'today'
  | 'tasks'
  | 'team'
  | 'projects'
  | 'analytics'
  | 'settings';

export interface Subtask {
  id: string;
  title: string;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  description: string;
  projectId: string;
  assigneeId: MemberId;
  assigneeIds?: MemberId[];
  priority: TaskPriority;
  status: TaskStatus;
  dueDate: string; // YYYY-MM-DD
  dueTime?: string; // HH:mm
  createdAt: string; // ISO
  completedAt?: string; // ISO
  durationHours?: number;
  subtasks: Subtask[];
}

export function getTaskAssignees(task: Pick<TaskItem, 'assigneeId' | 'assigneeIds'>): MemberId[] {
  if (Array.isArray(task.assigneeIds) && task.assigneeIds.length > 0) {
    return Array.from(new Set(task.assigneeIds));
  }
  return [task.assigneeId];
}

export function formatAssigneeNames(ids: MemberId[]): string {
  const names = ids
    .map((id) => TEAM_MEMBERS.find((m) => m.id === id)?.name)
    .filter(Boolean) as string[];
  if (names.length <= 1) return names[0] ?? 'Оля';
  if (names.length === 2) return `${names[0]} и ${names[1]}`;
  return names.join(', ');
}

export interface ProjectItem {
  id: string;
  name: string;
  description: string;
  color: string;
}

export interface TeamMember {
  id: MemberId;
  name: string;
  avatarKey: 'olya' | 'alina' | 'vitya';
  accent: string;
}

export interface TeamNotification {
  id: string;
  title: string;
  subtitle: string;
  timeAgo: string;
  category: 'urgent' | 'review' | 'info';
  urgentTag?: boolean;
  unread: boolean;
  avatarKey: 'olya' | 'alina' | 'vitya' | 'alert' | 'check';
  linkedTaskId?: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'olya',
    name: 'Оля',
    avatarKey: 'olya',
    accent: '#6355E8',
  },
  {
    id: 'alina',
    name: 'Алина',
    avatarKey: 'alina',
    accent: '#EC4899',
  },
  {
    id: 'vitya',
    name: 'Витя',
    avatarKey: 'vitya',
    accent: '#0EA5E9',
  },
];

export const INITIAL_PROJECTS: ProjectItem[] = [
  {
    id: 'proj-web',
    name: 'Запуск сайта',
    description: 'Лендинг, формы, аналитика и релиз',
    color: '#6355E8',
  },
  {
    id: 'proj-content',
    name: 'Контент и запуск',
    description: 'Посты, презентации и креативы',
    color: '#10B981',
  },
  {
    id: 'proj-crm',
    name: 'Автоматизация CRM',
    description: 'Воронка, шаблоны и процессы',
    color: '#F59E0B',
  },
];

export function getLocalDateStr(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function formatRussianTodayHeader(): { eyebrow: string; shortDate: string } {
  const d = new Date();
  const weekdays = [
    'ВОСКРЕСЕНЬЕ',
    'ПОНЕДЕЛЬНИК',
    'ВТОРНИК',
    'СРЕДА',
    'ЧЕТВЕРГ',
    'ПЯТНИЦА',
    'СУББОТА',
  ];
  const shortWeekdays = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
  const monthsGen = [
    'ЯНВАРЯ',
    'ФЕВРАЛЯ',
    'МАРТА',
    'АПРЕЛЯ',
    'МАЯ',
    'ИЮНЯ',
    'ИЮЛЯ',
    'АВГУСТА',
    'СЕНТЯБРЯ',
    'ОКТЯБРЯ',
    'НОЯБРЯ',
    'ДЕКАБРЯ',
  ];
  const shortMonths = [
    'янв',
    'фев',
    'мар',
    'апр',
    'май',
    'июн',
    'июл',
    'авг',
    'сен',
    'окт',
    'ноя',
    'дек',
  ];
  return {
    eyebrow: `${weekdays[d.getDay()]} · ${d.getDate()} ${monthsGen[d.getMonth()]}`,
    shortDate: `${shortWeekdays[d.getDay()]}, ${d.getDate()} ${shortMonths[d.getMonth()]}`,
  };
}

export function formatDueLabel(dueDate: string, dueTime?: string): {
  text: string;
  isOverdue: boolean;
  isToday: boolean;
} {
  const today = getLocalDateStr(0);
  const tomorrow = getLocalDateStr(1);

  if (dueDate < today) {
    return { text: 'Просрочено', isOverdue: true, isToday: false };
  }
  if (dueDate === today) {
    return {
      text: dueTime ? `Сегодня ${dueTime}` : 'Сегодня',
      isOverdue: false,
      isToday: true,
    };
  }
  if (dueDate === tomorrow) {
    return {
      text: dueTime ? `Завтра ${dueTime}` : 'Завтра',
      isOverdue: false,
      isToday: false,
    };
  }
  const [, mm, dd] = dueDate.split('-');
  const months = [
    'янв',
    'фев',
    'мар',
    'апр',
    'май',
    'июн',
    'июл',
    'авг',
    'сен',
    'окт',
    'ноя',
    'дек',
  ];
  const mLabel = months[Math.max(0, Number(mm) - 1)] ?? mm;
  return {
    text: `${Number(dd)} ${mLabel}`,
    isOverdue: false,
    isToday: false,
  };
}

export function formatDurationRu(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return '—';
  if (hours < 1) {
    const mins = Math.max(1, Math.round(hours * 60));
    return `${mins}м`;
  }
  if (hours >= 24) {
    const days = Math.floor(hours / 24);
    const remH = Math.round(hours - days * 24);
    return remH > 0 ? `${days}д ${remH}ч` : `${days}д`;
  }
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  return m > 0 ? `${h}ч ${String(m).padStart(2, '0')}м` : `${h}ч`;
}

export function computeTaskDurationHours(task: TaskItem): number | null {
  if (typeof task.durationHours === 'number' && task.durationHours > 0) {
    return task.durationHours;
  }
  if (task.completedAt && task.createdAt) {
    const diff = (new Date(task.completedAt).getTime() - new Date(task.createdAt).getTime()) / 3600000;
    if (diff > 0) return Math.max(0.1, Number(diff.toFixed(2)));
  }
  return null;
}

export function isTaskCompletedOnTime(task: TaskItem): boolean {
  if (task.status !== 'done') return false;
  const completedDay = (task.completedAt ?? task.createdAt).slice(0, 10);
  return completedDay <= task.dueDate;
}

export function extractUrls(text: string): string[] {
  const matches = text.match(/https?:\/\/[^\s)]+/gi);
  return matches ? Array.from(new Set(matches)) : [];
}

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; rank: number; pillClass: string; dotColor: string }
> = {
  urgent: {
    label: 'Срочный',
    rank: 0,
    pillClass: 'bg-[#FF3B30]/12 text-[#D70015]',
    dotColor: '#FF3B30',
  },
  high: {
    label: 'Высокий',
    rank: 1,
    pillClass: 'bg-[#FF9500]/14 text-[#B25000]',
    dotColor: '#FF9500',
  },
  medium: {
    label: 'Средний',
    rank: 2,
    pillClass: 'bg-[#007AFF]/12 text-[#007AFF]',
    dotColor: '#007AFF',
  },
  low: {
    label: 'Низкий',
    rank: 3,
    pillClass: 'bg-black/[0.05] text-[#6E6E73]',
    dotColor: '#8E8E93',
  },
};

export const STATUS_META: Record<
  TaskStatus,
  { label: string; pillClass: string }
> = {
  todo: { label: 'К выполнению', pillClass: 'bg-black/[0.05] text-[#6E6E73]' },
  in_progress: { label: 'В работе', pillClass: 'bg-[#007AFF]/12 text-[#007AFF]' },
  review: { label: 'На проверке', pillClass: 'bg-[#FF9500]/14 text-[#B25000]' },
  done: { label: 'Готово', pillClass: 'bg-[#34C759]/14 text-[#248A3D]' },
};

export function createInitialTasks(): TaskItem[] {
  return [];
}

export const INITIAL_NOTIFICATIONS: TeamNotification[] = [];
