export type MemberId = 'olya' | 'alina' | 'vitya';

export type TaskPriority = 'urgent' | 'high' | 'medium' | 'low';

export type TaskStatus = 'todo' | 'in_progress' | 'review' | 'done';

export type NavSection =
  | 'today'
  | 'tasks'
  | 'review'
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
  durationHours?: number; // actual completion time in hours for completed tasks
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
  fullName: string;
  role: string;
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

export interface DailyCompletionPoint {
  day: string;
  dateLabel: string;
  completed: number;
  onTime: number;
  isToday?: boolean;
}

export interface CompletionTimePoint {
  date: string;
  hours: number;
  label: string;
}

export const TEAM_MEMBERS: TeamMember[] = [
  {
    id: 'olya',
    name: 'Оля',
    fullName: 'Оля Смирнова',
    role: 'Продакт и контент',
    avatarKey: 'olya',
    accent: '#6355E8',
  },
  {
    id: 'alina',
    name: 'Алина',
    fullName: 'Алина Волкова',
    role: 'Дизайн и интерфейсы',
    avatarKey: 'alina',
    accent: '#EC4899',
  },
  {
    id: 'vitya',
    name: 'Витя',
    fullName: 'Витя Соколов',
    role: 'Разработка и CRM',
    avatarKey: 'vitya',
    accent: '#0EA5E9',
  },
];

export const INITIAL_PROJECTS: ProjectItem[] = [
  {
    id: 'proj-web',
    name: 'Запуск сайта',
    description: 'Лендинг, интеграция форм, аналитика и релиз на прод',
    color: '#6355E8',
  },
  {
    id: 'proj-content',
    name: 'Контент и запуск',
    description: 'Посты, презентации для клиентов и рекламные креативы',
    color: '#10B981',
  },
  {
    id: 'proj-crm',
    name: 'Автоматизация CRM',
    description: 'Воронка лидов, шаблоны ответов и отчётность команды',
    color: '#F59E0B',
  },
];

// Reference "today" helper using real local date so deadlines feel alive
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

export const PRIORITY_META: Record<
  TaskPriority,
  { label: string; rank: number; pillClass: string; dotColor: string }
> = {
  urgent: {
    label: 'Срочный',
    rank: 0,
    pillClass: 'bg-[#FFE4E6] text-[#BE123C]',
    dotColor: '#E11D48',
  },
  high: {
    label: 'Высокий',
    rank: 1,
    pillClass: 'bg-[#FEF3C7] text-[#B45309]',
    dotColor: '#D97706',
  },
  medium: {
    label: 'Средний',
    rank: 2,
    pillClass: 'bg-[#F3F0FF] text-[#6355E8]',
    dotColor: '#6355E8',
  },
  low: {
    label: 'Низкий',
    rank: 3,
    pillClass: 'bg-[#F2F2F8] text-[#66657D]',
    dotColor: '#8A89A2',
  },
};

export const STATUS_META: Record<
  TaskStatus,
  { label: string; pillClass: string }
> = {
  todo: { label: 'К выполнению', pillClass: 'bg-[#F2F2F8] text-[#5F5E78]' },
  in_progress: { label: 'В работе', pillClass: 'bg-[#EEF2FF] text-[#4F46E5]' },
  review: { label: 'На проверке', pillClass: 'bg-[#FEF3C7] text-[#B45309]' },
  done: { label: 'Готово', pillClass: 'bg-[#ECFDF5] text-[#059669]' },
};

export function createInitialTasks(): TaskItem[] {
  const yesterday = getLocalDateStr(-1);
  const today = getLocalDateStr(0);
  const tomorrow = getLocalDateStr(1);
  const in2Days = getLocalDateStr(2);
  const in3Days = getLocalDateStr(3);

  return [
    {
      id: 'task-1',
      title: 'Собрать финальный макет главной страницы',
      description:
        'Довести адаптив для мобильных экранов, проверить типографику и передать токены Вите в разработку.',
      projectId: 'proj-web',
      assigneeId: 'alina',
      priority: 'urgent',
      status: 'review',
      dueDate: today,
      dueTime: '15:00',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 18).toISOString(),
      subtasks: [
        { id: 'st-1-1', title: 'Проверить сетку на 1440px и 390px', done: true },
        { id: 'st-1-2', title: 'Обновить иллюстрации и иконки в hero-блоке', done: true },
        { id: 'st-1-3', title: 'Согласовать финальный экран с командой', done: false },
      ],
    },
    {
      id: 'task-2',
      title: 'Подключить форму заявок к Telegram-боту',
      description:
        'Настроить webhook с лендинга, добавить валидацию телефона и мгновенную отправку лида в рабочий чат.',
      projectId: 'proj-web',
      assigneeId: 'vitya',
      priority: 'urgent',
      status: 'in_progress',
      dueDate: today,
      dueTime: '18:00',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24).toISOString(),
      subtasks: [
        { id: 'st-2-1', title: 'Создать endpoint и валидацию полей', done: true },
        { id: 'st-2-2', title: 'Настроить шаблон сообщения в Telegram', done: true },
        { id: 'st-2-3', title: 'Проверить защиту от дублей и спама', done: false },
        { id: 'st-2-4', title: 'Выкатить и протестировать на проде', done: false },
      ],
    },
    {
      id: 'task-3',
      title: 'Подготовить контент-план и 5 постов на запуск',
      description:
        'Сформировать тезисы анонса, кейс-пост и серию сторис для прогрева аудитории к релизу.',
      projectId: 'proj-content',
      assigneeId: 'olya',
      priority: 'high',
      status: 'review',
      dueDate: today,
      dueTime: '19:00',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 26).toISOString(),
      subtasks: [
        { id: 'st-3-1', title: 'Написать тексты для 5 постов', done: true },
        { id: 'st-3-2', title: 'Подобрать референсы визуалов для Алины', done: true },
        { id: 'st-3-3', title: 'Расставить даты публикаций в календаре', done: true },
      ],
    },
    {
      id: 'task-4',
      title: 'Починить выгрузку статусов сделок в CRM',
      description:
        'После вчерашнего обновления часть тегов не пробрасывается в сводку. Нужно поправить маппинг полей.',
      projectId: 'proj-crm',
      assigneeId: 'vitya',
      priority: 'high',
      status: 'in_progress',
      dueDate: yesterday,
      dueTime: '17:00',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 44).toISOString(),
      subtasks: [
        { id: 'st-4-1', title: 'Найти проблемные поля в логах синка', done: true },
        { id: 'st-4-2', title: 'Обновить маппинг тегов и прогнать тест', done: false },
      ],
    },
    {
      id: 'task-5',
      title: 'Оформить 6 баннеров для рекламной кампании',
      description:
        'Сделать 3 формата под Telegram Ads и таргет на основе утверждённого визуального стиля.',
      projectId: 'proj-content',
      assigneeId: 'alina',
      priority: 'medium',
      status: 'todo',
      dueDate: tomorrow,
      dueTime: '16:00',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 12).toISOString(),
      subtasks: [
        { id: 'st-5-1', title: 'Собрать 2 варианта обложки', done: true },
        { id: 'st-5-2', title: 'Адаптировать под квадрат и 9:16', done: false },
        { id: 'st-5-3', title: 'Экспортировать в PNG/WebP для Оли', done: false },
      ],
    },
    {
      id: 'task-6',
      title: 'Согласовать коммерческое предложение с клиентом',
      description:
        'Обновить смету с учётом доп. этапа, отправить PDF и зафиксировать слот на созвон.',
      projectId: 'proj-crm',
      assigneeId: 'olya',
      priority: 'medium',
      status: 'in_progress',
      dueDate: in2Days,
      dueTime: '14:00',
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 10).toISOString(),
      subtasks: [
        { id: 'st-6-1', title: 'Пересчитать сроки по этапам', done: true },
        { id: 'st-6-2', title: 'Отправить обновлённый PDF клиенту', done: false },
      ],
    },
    {
      id: 'task-7',
      title: 'Настроить автоматические напоминания по дедлайнам',
      description:
        'Чтобы за 24 часа до срока система присылала мягкий пинг исполнителю.',
      projectId: 'proj-crm',
      assigneeId: 'vitya',
      priority: 'low',
      status: 'todo',
      dueDate: in3Days,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 8).toISOString(),
      subtasks: [
        { id: 'st-7-1', title: 'Описать триггеры по приоритетам', done: false },
        { id: 'st-7-2', title: 'Протестировать на тестовой задаче', done: false },
      ],
    },
    // Completed tasks for realistic baseline metrics
    {
      id: 'task-done-1',
      title: 'Провести интервью с 3 клиентами по новому тарифу',
      description: 'Собран конспект болей и 4 ключевые цитаты для лендинга.',
      projectId: 'proj-content',
      assigneeId: 'olya',
      priority: 'high',
      status: 'done',
      dueDate: yesterday,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 50).toISOString(),
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 46.5).toISOString(),
      durationHours: 3.5,
      subtasks: [
        { id: 'st-d1-1', title: 'Провести созвоны', done: true },
        { id: 'st-d1-2', title: 'Оформить выводы в документе', done: true },
      ],
    },
    {
      id: 'task-done-2',
      title: 'Собрать библиотеку кнопок и карточек в Figma',
      description: 'Единые состояния hover/active и палитра статусов.',
      projectId: 'proj-web',
      assigneeId: 'alina',
      priority: 'medium',
      status: 'done',
      dueDate: yesterday,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 32).toISOString(),
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 28.2).toISOString(),
      durationHours: 3.8,
      subtasks: [
        { id: 'st-d2-1', title: 'Собрать автолейауты кнопок', done: true },
        { id: 'st-d2-2', title: 'Добавить тёмный тост и бейджи', done: true },
      ],
    },
    {
      id: 'task-done-3',
      title: 'Настроить автодеплой стейджинга',
      description: 'Каждый пуш в main собирается и публикуется за 40 секунд.',
      projectId: 'proj-web',
      assigneeId: 'vitya',
      priority: 'medium',
      status: 'done',
      dueDate: today,
      createdAt: new Date(Date.now() - 1000 * 60 * 60 * 6).toISOString(),
      completedAt: new Date(Date.now() - 1000 * 60 * 60 * 2.5).toISOString(),
      durationHours: 3.2,
      subtasks: [
        { id: 'st-d3-1', title: 'Подключить CI pipeline', done: true },
        { id: 'st-d3-2', title: 'Проверить preview-ссылку', done: true },
      ],
    },
  ];
}

export const INITIAL_NOTIFICATIONS: TeamNotification[] = [
  {
    id: 'tn-1',
    title: 'Алина отправила задачу на проверку',
    subtitle: '«Собрать финальный макет главной страницы» · дедлайн сегодня в 15:00',
    timeAgo: '10м назад',
    category: 'review',
    urgentTag: true,
    unread: true,
    avatarKey: 'alina',
    linkedTaskId: 'task-1',
  },
  {
    id: 'tn-2',
    title: 'Просрочен срок по выгрузке CRM',
    subtitle: 'Витя · «Починить выгрузку статусов сделок в CRM» — осталось 1 из 2 подзадач',
    timeAgo: '35м назад',
    category: 'urgent',
    urgentTag: true,
    unread: true,
    avatarKey: 'vitya',
    linkedTaskId: 'task-4',
  },
  {
    id: 'tn-3',
    title: 'Оля завершила все подзадачи по контент-плану',
    subtitle: '3/3 подзадачи готовы — ждёт вашего подтверждения',
    timeAgo: '1ч назад',
    category: 'review',
    unread: true,
    avatarKey: 'olya',
    linkedTaskId: 'task-3',
  },
  {
    id: 'tn-4',
    title: 'Витя закрыл автодеплой стейджинга вовремя',
    subtitle: 'Выполнено за 3ч 12м · проект «Запуск сайта»',
    timeAgo: '2ч назад',
    category: 'info',
    unread: false,
    avatarKey: 'check',
    linkedTaskId: 'task-done-3',
  },
];

// Baseline 6 previous days + dynamic Today point computed from live state
export const BASE_HISTORY_6D: DailyCompletionPoint[] = [
  { day: 'Чт', dateLabel: '6 дн. назад', completed: 5, onTime: 5 },
  { day: 'Пт', dateLabel: '5 дн. назад', completed: 7, onTime: 6 },
  { day: 'Сб', dateLabel: '4 дн. назад', completed: 3, onTime: 3 },
  { day: 'Вс', dateLabel: '3 дн. назад', completed: 4, onTime: 4 },
  { day: 'Пн', dateLabel: '2 дн. назад', completed: 8, onTime: 7 },
  { day: 'Вт', dateLabel: 'Вчера', completed: 6, onTime: 5 },
];

export const COMPLETION_TIME_SERIES: CompletionTimePoint[] = [
  { date: '2 нед. назад', hours: 6.8, label: '6ч 48м' },
  { date: '12 дн.', hours: 6.1, label: '6ч 06м' },
  { date: '10 дн.', hours: 5.4, label: '5ч 24м' },
  { date: '8 дн.', hours: 4.9, label: '4ч 54м' },
  { date: '6 дн.', hours: 4.5, label: '4ч 30м' },
  { date: '4 дн.', hours: 4.1, label: '4ч 06м' },
  { date: 'Вчера', hours: 3.8, label: '3ч 48м' },
  { date: 'Сегодня', hours: 3.5, label: '3ч 30м' },
];
