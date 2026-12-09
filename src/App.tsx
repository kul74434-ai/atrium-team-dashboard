import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Search,
  Bell,
  ChevronRight,
  Check,
  CheckCircle2,
  Plus,
  ListChecks,
  Menu,
  Sun,
  ListTodo,
  Users,
  BarChart3,
  Trash2,
  Play,
} from 'lucide-react';
import {
  createInitialTasks,
  formatAssigneeNames,
  formatDueLabel,
  formatRussianTodayHeader,
  getLocalDateStr,
  getTaskAssignees,
  INITIAL_NOTIFICATIONS,
  INITIAL_PROJECTS,
  MemberId,
  NavSection,
  PRIORITY_META,
  ProjectItem,
  STATUS_META,
  TaskItem,
  TEAM_MEMBERS,
  TeamNotification,
} from './data/teamData';
import { Sidebar } from './components/Sidebar';
import { AssigneeAvatarGroup, PortraitAvatar } from './components/Avatars';
import {
  OnTimeSlaCard,
  TeamPulseCard,
  WeeklyTasksChart,
} from './components/Charts';
import { CommandPalette } from './components/CommandPalette';
import { NotificationsPopover } from './components/NotificationsPopover';
import { CreateProjectModal, CreateTaskModal } from './components/CreateTaskModal';
import { TaskDetailDrawer } from './components/TaskDetailDrawer';
import { SecondaryViews } from './components/SecondaryViews';
import {
  DbNotificationRow,
  dbRowToNotification,
  dbRowToProject,
  dbRowToTask,
  DbTaskRow,
  isCloudEnabled,
  notifyTelegramEdge,
  supabase,
  taskToDbRow,
} from './lib/supabase';

const STORAGE_TASKS_KEY = 'atrium_team_tasks_v1';
const STORAGE_PROJECTS_KEY = 'atrium_team_projects_v1';

interface ToastState {
  id: string;
  title: string;
  subtitle: string;
  undoTask?: TaskItem;
}

function loadStoredTasks(): TaskItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_TASKS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return createInitialTasks();
}

function loadStoredProjects(): ProjectItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_PROJECTS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    }
  } catch {
    // fallback
  }
  return INITIAL_PROJECTS;
}

export function App() {
  const [activeSection, setActiveSection] = useState<NavSection>('today');
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [heroFilterMember, setHeroFilterMember] = useState<'all' | MemberId>('all');

  const [tasks, setTasks] = useState<TaskItem[]>(loadStoredTasks);
  const [projects, setProjects] = useState<ProjectItem[]>(loadStoredProjects);
  const [notifications, setNotifications] = useState<TeamNotification[]>(INITIAL_NOTIFICATIONS);

  const [completingIds, setCompletingIds] = useState<Record<string, boolean>>({});
  const [collapsingIds, setCollapsingIds] = useState<Record<string, boolean>>({});
  const [selectedTaskId, setSelectedTaskId] = useState<string | null>(null);

  const [newTaskModal, setNewTaskModal] = useState<{
    open: boolean;
    projectId?: string;
    assigneeId?: MemberId;
  }>({ open: false });
  const [newProjectOpen, setNewProjectOpen] = useState(false);

  const [commandOpen, setCommandOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [linkedTelegramMembers, setLinkedTelegramMembers] = useState<string[]>([]);

  // Inline Quick-Add state (2-second capture right inside Today card)
  const [quickTitle, setQuickTitle] = useState('');
  const [quickAssignees, setQuickAssignees] = useState<MemberId[]>(['olya']);
  const [quickDueOffset, setQuickDueOffset] = useState<0 | 1>(0);

  const [toast, setToast] = useState<ToastState | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const projectsRef = useRef<ProjectItem[]>(projects);
  projectsRef.current = projects;

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_TASKS_KEY, JSON.stringify(tasks));
    } catch {
      // ignore quota errors
    }
  }, [tasks]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_PROJECTS_KEY, JSON.stringify(projects));
    } catch {
      // ignore quota errors
    }
  }, [projects]);

  const showToast = useCallback((next: ToastState) => {
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    setToast(next);
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 5200);
  }, []);

  // Supabase initial fetch + live Realtime sync (Telegram <-> Dashboard)
  useEffect(() => {
    const client = supabase;
    if (!client) return;
    let active = true;

    const bootstrapCloud = async () => {
      const [projRes, taskRes, notifRes, linksRes] = await Promise.all([
        client.from('projects').select('*').order('created_at', { ascending: true }),
        client.from('tasks').select('*').order('created_at', { ascending: false }),
        client
          .from('notifications')
          .select('*')
          .order('created_at', { ascending: false })
          .limit(20),
        client.from('team_telegram_links').select('member_id'),
      ]);

      if (!active) return;

      if (projRes.data && projRes.data.length > 0) {
        setProjects(projRes.data.map(dbRowToProject));
      } else if (!projRes.error) {
        await client.from('projects').upsert(
          INITIAL_PROJECTS.map((p) => ({
            id: p.id,
            name: p.name,
            description: p.description,
            color: p.color,
          }))
        );
      }

      if (taskRes.data && taskRes.data.length > 0) {
        setTasks(taskRes.data.map((r) => dbRowToTask(r as DbTaskRow)));
        localStorage.setItem('atrium_cloud_seeded_v1', '1');
      } else if (!taskRes.error) {
        const alreadySeeded = localStorage.getItem('atrium_cloud_seeded_v1') === '1';
        if (alreadySeeded) {
          setTasks([]);
        } else {
          const seed = createInitialTasks();
          setTasks(seed);
          localStorage.setItem('atrium_cloud_seeded_v1', '1');
          await client.from('tasks').upsert(seed.map((t) => taskToDbRow(t, 'web')));
        }
      }

      if (notifRes.data && notifRes.data.length > 0) {
        setNotifications(notifRes.data.map((r) => dbRowToNotification(r as DbNotificationRow)));
      }

      if (linksRes.data) {
        setLinkedTelegramMembers(linksRes.data.map((l) => String(l.member_id)));
      }
    };

    bootstrapCloud();

    const channel = client
      .channel('atrium-team-sync')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'tasks' },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new) {
            const raw = payload.new as DbTaskRow;
            const incoming = dbRowToTask(raw);
            setTasks((prev) =>
              prev.some((t) => t.id === incoming.id) ? prev : [incoming, ...prev]
            );
            if (raw.source === 'telegram') {
              const who = formatAssigneeNames(getTaskAssignees(incoming));
              showToast({
                id: `tg-in-${incoming.id}`,
                title: `Новая задача из Telegram · ${who}`,
                subtitle: incoming.title,
              });
            }
          } else if (payload.eventType === 'UPDATE' && payload.new) {
            const incoming = dbRowToTask(payload.new as DbTaskRow);
            setTasks((prev) => prev.map((t) => (t.id === incoming.id ? incoming : t)));
          } else if (payload.eventType === 'DELETE' && payload.old) {
            const oldId = String((payload.old as { id: string }).id);
            setTasks((prev) => prev.filter((t) => t.id !== oldId));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'projects' },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new) {
            const incoming = dbRowToProject(payload.new as ProjectItem);
            setProjects((prev) =>
              prev.some((p) => p.id === incoming.id) ? prev : [...prev, incoming]
            );
          } else if (payload.eventType === 'DELETE' && payload.old) {
            const oldId = String((payload.old as { id: string }).id);
            setProjects((prev) => prev.filter((p) => p.id !== oldId));
          }
        }
      )
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'notifications' },
        (payload) => {
          if (payload.new) {
            const incoming = dbRowToNotification(payload.new as DbNotificationRow);
            setNotifications((prev) =>
              prev.some((n) => n.id === incoming.id) ? prev : [incoming, ...prev]
            );
          }
        }
      )
      .subscribe();

    return () => {
      active = false;
      client.removeChannel(channel);
    };
  }, [showToast]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setNotifOpen(false);
        setCommandOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const selectedTask = useMemo(
    () => tasks.find((t) => t.id === selectedTaskId) ?? null,
    [tasks, selectedTaskId]
  );

  const todayHeader = useMemo(() => formatRussianTodayHeader(), []);
  const todayStr = getLocalDateStr(0);

  // Active tasks sorted by overdue -> priority -> dueDate
  const activeTasksSorted = useMemo(() => {
    return tasks
      .filter((t) => t.status !== 'done')
      .sort((a, b) => {
        const aOverdue = a.dueDate < todayStr ? 0 : 1;
        const bOverdue = b.dueDate < todayStr ? 0 : 1;
        if (aOverdue !== bOverdue) return aOverdue - bOverdue;
        const pDiff = PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank;
        if (pDiff !== 0) return pDiff;
        return a.dueDate.localeCompare(b.dueDate);
      });
  }, [tasks, todayStr]);

  const filteredTodayTasks = useMemo(() => {
    if (heroFilterMember === 'all') return activeTasksSorted;
    return activeTasksSorted.filter((t) =>
      getTaskAssignees(t).includes(heroFilterMember)
    );
  }, [activeTasksSorted, heroFilterMember]);

  const visibleTodayTasks = filteredTodayTasks.slice(0, 5);

  const urgentOrTodayCount = useMemo(
    () =>
      activeTasksSorted.filter(
        (t) => t.dueDate <= todayStr || t.priority === 'urgent'
      ).length,
    [activeTasksSorted, todayStr]
  );

  // Merge real Supabase notifications with live overdue task alerts (no fake demo notifications!)
  const mergedNotifications = useMemo<TeamNotification[]>(() => {
    const overdueAlerts: TeamNotification[] = activeTasksSorted
      .filter((t) => t.dueDate < todayStr)
      .slice(0, 3)
      .map((t) => ({
        id: `auto-overdue-${t.id}`,
        title: `Просрочен срок · ${formatAssigneeNames(getTaskAssignees(t))}`,
        subtitle: t.title,
        timeAgo: 'просрочено',
        category: 'urgent',
        urgentTag: true,
        unread: true,
        avatarKey: 'alert',
        linkedTaskId: t.id,
      }));
    const existingIds = new Set(notifications.map((n) => n.linkedTaskId));
    return [
      ...overdueAlerts.filter((a) => !existingIds.has(a.linkedTaskId)),
      ...notifications,
    ];
  }, [activeTasksSorted, todayStr, notifications]);

  const unreadNotifCount = mergedNotifications.filter((n) => n.unread).length;

  // Complete task with Atrium emerald morph + smooth collapse + dark undo toast
  const handleCompleteTask = useCallback(
    (task: TaskItem) => {
      if (completingIds[task.id]) return;

      const snapshot: TaskItem = { ...task };
      const assigneeLabel = formatAssigneeNames(getTaskAssignees(task));

      const elapsedHrs = Math.max(
        0.5,
        Math.min(
          12,
          Number(
            (
              (Date.now() - new Date(task.createdAt).getTime()) /
              (1000 * 60 * 60)
            ).toFixed(1)
          )
        )
      );

      const completedTask: TaskItem = {
        ...task,
        status: 'done',
        completedAt: new Date().toISOString(),
        durationHours: task.durationHours ?? Math.min(elapsedHrs, 4.2),
        subtasks: task.subtasks.map((s) => ({ ...s, done: true })),
      };

      // Persist to Supabase IMMEDIATELY (PostgREST builders only execute when .then/await is called!)
      if (supabase) {
        supabase
          .from('tasks')
          .update({
            status: 'done',
            completed_at: completedTask.completedAt,
            duration_hours: completedTask.durationHours,
            subtasks: completedTask.subtasks,
          })
          .eq('id', task.id)
          .then(({ error }) => {
            if (error) console.error('Supabase complete error:', error);
          });
        const pName =
          projectsRef.current.find((p) => p.id === task.projectId)?.name ?? 'Проект';
        void notifyTelegramEdge('done', completedTask, pName);
      }

      setCompletingIds((prev) => ({ ...prev, [task.id]: true }));

      window.setTimeout(() => {
        setCollapsingIds((prev) => ({ ...prev, [task.id]: true }));
      }, 420);

      window.setTimeout(() => {
        setTasks((prev) =>
          prev.map((t) => (t.id === task.id ? completedTask : t))
        );
        setCompletingIds((prev) => {
          const copy = { ...prev };
          delete copy[task.id];
          return copy;
        });
        setCollapsingIds((prev) => {
          const copy = { ...prev };
          delete copy[task.id];
          return copy;
        });

        showToast({
          id: `toast-${task.id}-${Date.now()}`,
          title: `Задача выполнена · ${assigneeLabel}`,
          subtitle: task.title,
          undoTask: snapshot,
        });
      }, 680);
    },
    [completingIds, showToast]
  );

  const handleUndoToast = useCallback(() => {
    if (!toast?.undoTask) return;
    const restored = toast.undoTask;
    setTasks((prev) =>
      prev.some((t) => t.id === restored.id)
        ? prev.map((t) => (t.id === restored.id ? restored : t))
        : [restored, ...prev]
    );
    if (supabase) {
      supabase
        .from('tasks')
        .upsert(taskToDbRow(restored, 'web'))
        .then(({ error }) => {
          if (error) console.error('Supabase undo error:', error);
        });
    }
    setToast(null);
  }, [toast]);

  const handleCreateTask = useCallback(
    (newTask: TaskItem) => {
      setTasks((prev) => [newTask, ...prev]);
      const assigneeLabel = formatAssigneeNames(getTaskAssignees(newTask));
      if (supabase) {
        supabase
          .from('tasks')
          .insert(taskToDbRow(newTask, 'web'))
          .then(({ error }) => {
            if (error) console.error('Supabase insert task error:', error);
          });
        const pName =
          projectsRef.current.find((p) => p.id === newTask.projectId)?.name ?? 'Проект';
        void notifyTelegramEdge('created', newTask, pName);
      }
      showToast({
        id: `toast-new-${newTask.id}`,
        title: `Задача поставлена · ${assigneeLabel}`,
        subtitle: newTask.title,
      });
    },
    [showToast]
  );

  const handleCreateProject = useCallback(
    (proj: ProjectItem) => {
      setProjects((prev) => [...prev, proj]);
      if (supabase) {
        supabase
          .from('projects')
          .insert({
            id: proj.id,
            name: proj.name,
            description: proj.description,
            color: proj.color,
          })
          .then(({ error }) => {
            if (error) console.error('Supabase insert project error:', error);
          });
      }
      setActiveProjectId(proj.id);
      setActiveSection('projects');
      showToast({
        id: `toast-proj-${proj.id}`,
        title: `Проект «${proj.name}» создан`,
        subtitle: 'Теперь можно добавлять в него задачи команды',
      });
    },
    [showToast]
  );

  const handleUpdateTask = useCallback((updated: TaskItem) => {
    setTasks((prev) => {
      const prevTask = prev.find((t) => t.id === updated.id);
      if (supabase) {
        supabase
          .from('tasks')
          .upsert(taskToDbRow(updated, 'web'))
          .then(({ error }) => {
            if (error) console.error('Supabase update task error:', error);
          });
        if (prevTask && prevTask.status !== 'review' && updated.status === 'review') {
          const pName =
            projectsRef.current.find((p) => p.id === updated.projectId)?.name ?? 'Проект';
          void notifyTelegramEdge('review', updated, pName);
        }
      }
      return prev.map((t) => (t.id === updated.id ? updated : t));
    });
  }, []);

  const handleDeleteTask = useCallback(
    (taskId: string) => {
      const target = tasks.find((t) => t.id === taskId);
      setTasks((prev) => prev.filter((t) => t.id !== taskId));
      if (selectedTaskId === taskId) setSelectedTaskId(null);
      if (supabase) {
        supabase
          .from('tasks')
          .delete()
          .eq('id', taskId)
          .then(({ error }) => {
            if (error) console.error('Supabase delete task error:', error);
          });
      }
      showToast({
        id: `toast-del-${Date.now()}`,
        title: 'Задача удалена',
        subtitle: target ? target.title : 'Список и метрики обновлены',
        undoTask: target,
      });
    },
    [tasks, selectedTaskId, showToast]
  );

  const handleToggleTaskAssignee = useCallback(
    (taskId: string, memberId: MemberId) => {
      setTasks((prev) =>
        prev.map((t) => {
          if (t.id !== taskId) return t;
          const current = getTaskAssignees(t);
          const nextIds: MemberId[] = current.includes(memberId)
            ? current.length > 1
              ? current.filter((id) => id !== memberId)
              : current
            : [...current, memberId];
          const updated: TaskItem = {
            ...t,
            assigneeId: nextIds[0],
            assigneeIds: nextIds,
          };
          if (supabase) {
            supabase
              .from('tasks')
              .update({ assignee_id: nextIds[0], assignee_ids: nextIds })
              .eq('id', taskId)
              .then(({ error }) => {
                if (error) console.error('Supabase assignee update error:', error);
              });
          }
          showToast({
            id: `toast-assign-${Date.now()}`,
            title: `Исполнители: ${formatAssigneeNames(nextIds)}`,
            subtitle: t.title,
          });
          return updated;
        })
      );
    },
    [showToast]
  );

  const handleUpdateProject = useCallback(
    (updated: ProjectItem) => {
      setProjects((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
      if (supabase) {
        supabase
          .from('projects')
          .update({
            name: updated.name,
            description: updated.description,
            color: updated.color,
          })
          .eq('id', updated.id)
          .then(({ error }) => {
            if (error) console.error('Supabase project update error:', error);
          });
      }
      showToast({
        id: `toast-proj-up-${Date.now()}`,
        title: `Проект обновлён`,
        subtitle: updated.name,
      });
    },
    [showToast]
  );

  const handleDeleteProject = useCallback(
    (projectId: string) => {
      const target = projects.find((p) => p.id === projectId);
      setProjects((prev) => prev.filter((p) => p.id !== projectId));
      setTasks((prev) => prev.filter((t) => t.projectId !== projectId));
      setActiveProjectId(null);
      setActiveSection('today');
      if (supabase) {
        supabase
          .from('projects')
          .delete()
          .eq('id', projectId)
          .then(({ error }) => {
            if (error) console.error('Supabase project delete error:', error);
          });
      }
      showToast({
        id: `toast-proj-del-${Date.now()}`,
        title: `Проект удалён`,
        subtitle: target?.name ?? '',
      });
    },
    [projects, showToast]
  );

  const handleClearDoneTasks = useCallback(() => {
    const doneIds = tasks.filter((t) => t.status === 'done').map((t) => t.id);
    if (doneIds.length === 0) return;
    setTasks((prev) => prev.filter((t) => t.status !== 'done'));
    if (supabase) {
      supabase
        .from('tasks')
        .delete()
        .in('id', doneIds)
        .then(({ error }) => {
          if (error) console.error('Supabase clear done error:', error);
        });
    }
    showToast({
      id: `toast-clear-done-${Date.now()}`,
      title: `Очищено выполненных: ${doneIds.length}`,
      subtitle: 'Активные задачи сохранены',
    });
  }, [tasks, showToast]);

  const handleQuickAddSubmit = useCallback(
    (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = quickTitle.trim();
      if (!trimmed) return;
      const defaultProj = projects[0]?.id ?? 'proj-web';
      const assignees =
        heroFilterMember !== 'all'
          ? [heroFilterMember]
          : quickAssignees.length > 0
          ? quickAssignees
          : (['olya'] as MemberId[]);

      handleCreateTask({
        id: `task-${Date.now()}`,
        title: trimmed,
        description: '',
        projectId: defaultProj,
        assigneeId: assignees[0],
        assigneeIds: assignees,
        priority: 'medium',
        status: 'todo',
        dueDate: getLocalDateStr(quickDueOffset),
        createdAt: new Date().toISOString(),
        subtasks: [],
      });
      setQuickTitle('');
    },
    [quickTitle, projects, heroFilterMember, quickAssignees, quickDueOffset, handleCreateTask]
  );

  const handleClickNotification = useCallback((n: TeamNotification) => {
    setNotifications((prev) =>
      prev.map((item) => (item.id === n.id ? { ...item, unread: false } : item))
    );
    setNotifOpen(false);
    if (n.linkedTaskId) {
      setSelectedTaskId(n.linkedTaskId);
    }
  }, []);

  return (
    <div className="ios-wallpaper h-[100dvh] w-screen overflow-hidden flex text-[#1C1C1E]">
      {/* Left Floating Liquid Glass Sidebar (Desktop) + Slide-over Drawer (Mobile) */}
      <Sidebar
        activeSection={activeSection}
        activeProjectId={activeProjectId}
        tasks={tasks}
        projects={projects}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onSelectSection={(sec) => {
          setActiveSection(sec);
          setActiveProjectId(null);
        }}
        onSelectProject={(projId) => {
          setActiveProjectId(projId);
          setActiveSection('projects');
        }}
        onOpenNewProject={() => setNewProjectOpen(true)}
      />

      {/* Right Main Canvas */}
      <main className="flex-1 h-full overflow-y-auto relative">
        <div className="max-w-[1260px] mx-auto px-3.5 sm:px-6 lg:px-6 pt-3.5 sm:pt-4 pb-28 lg:pb-6">
          {/* Top Header Bar */}
          <header className="relative z-40 flex items-center justify-between gap-2.5 sm:gap-4 mb-3.5 sm:mb-4">
            <div className="flex items-center gap-2.5 min-w-0">
              {/* Mobile hamburger glass button */}
              <button
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Открыть меню"
                className="lg:hidden ios-glass-pill w-[38px] h-[38px] rounded-full text-[#1C1C1E] flex items-center justify-center shrink-0 cursor-pointer active:scale-95 transition-transform"
              >
                <Menu size={18} />
              </button>

              <div className="min-w-0">
                <div className="text-[10px] sm:text-[10.5px] font-semibold tracking-[0.07em] text-[#6E6E73] uppercase truncate">
                  {todayHeader.eyebrow}
                </div>
                <h1 className="text-[21px] sm:text-[26px] font-bold tracking-[-0.03em] text-[#1C1C1E] leading-tight mt-0.5 truncate">
                  Пульт команды
                </h1>
              </div>
            </div>

            <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
              {/* Search / Command Palette Glass Pill */}
              <button
                onClick={() => {
                  setNotifOpen(false);
                  setCommandOpen(true);
                }}
                aria-label="Поиск"
                className="ios-glass-pill w-[38px] md:w-[236px] h-[38px] md:px-3.5 rounded-full flex items-center justify-center md:justify-start gap-2 text-[#6E6E73] transition-all cursor-pointer group active:scale-[0.98]"
              >
                <Search
                  size={15}
                  className="text-[#3A3A3C] md:text-[#8E8E93] group-hover:text-[#007AFF] transition-colors shrink-0"
                />
                <span className="hidden md:inline text-[13px] truncate">
                  Найти задачу или проект
                </span>
              </button>

              {/* Primary + Новая задача Apple Blue Pill */}
              <button
                onClick={() =>
                  setNewTaskModal({
                    open: true,
                    projectId: activeProjectId ?? undefined,
                    assigneeId: heroFilterMember === 'all' ? undefined : heroFilterMember,
                  })
                }
                className="hidden sm:flex h-[38px] px-4 rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white text-[13px] font-semibold shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.35),0_8px_20px_-6px_rgba(0,122,255,0.52)] items-center gap-1.5 transition-all cursor-pointer shrink-0 active:scale-[0.97]"
              >
                <Plus size={15} strokeWidth={2.5} />
                <span>Новая задача</span>
              </button>

              {/* Notification Bell Glass Pill */}
              <div className="relative">
                <button
                  onMouseDown={(e) => e.stopPropagation()}
                  onClick={() => setNotifOpen((prev) => !prev)}
                  aria-label="Уведомления"
                  className={`ios-glass-pill w-[38px] h-[38px] rounded-full flex items-center justify-center transition-all cursor-pointer relative active:scale-95 ${
                    notifOpen
                      ? 'text-[#007AFF] ring-2 ring-[#007AFF]/25'
                      : 'text-[#3A3A3C] hover:text-[#007AFF]'
                  }`}
                >
                  <Bell size={16} strokeWidth={1.9} />
                  {unreadNotifCount > 0 && (
                    <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-[#FF3B30] ring-2 ring-white" />
                  )}
                </button>

                <NotificationsPopover
                  open={notifOpen}
                  notifications={mergedNotifications}
                  onClose={() => setNotifOpen(false)}
                  onMarkAllRead={() =>
                    setNotifications((prev) => prev.map((n) => ({ ...n, unread: false })))
                  }
                  onClickItem={handleClickNotification}
                />
              </div>
            </div>
          </header>

          {/* Main Dashboard vs Sub-views */}
          {activeSection !== 'today' || activeProjectId !== null ? (
            <SecondaryViews
              section={activeSection}
              activeProjectId={activeProjectId}
              tasks={tasks}
              projects={projects}
              completingIds={completingIds}
              onSelectTask={(task) => setSelectedTaskId(task.id)}
              onCompleteTask={handleCompleteTask}
              onUpdateTask={handleUpdateTask}
              onDeleteTask={handleDeleteTask}
              onToggleAssignee={handleToggleTaskAssignee}
              onUpdateProject={handleUpdateProject}
              onDeleteProject={handleDeleteProject}
              onClearDoneTasks={handleClearDoneTasks}
              onOpenNewTask={(opts) => setNewTaskModal({ open: true, ...opts })}
              onBackToday={() => {
                setActiveSection('today');
                setActiveProjectId(null);
              }}
              isCloudEnabled={isCloudEnabled}
              linkedTelegramMembers={linkedTelegramMembers}
            />
          ) : (
            <div className="space-y-3.5">
              {/* HERO: iOS 26 Liquid Glass Team Summary Banner */}
              <section
                className="atrium-hero-banner rounded-[26px] px-5 py-4 text-white animate-fade-slide-up"
                style={{ animationDelay: '30ms' }}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-[10px] font-semibold tracking-[0.09em] text-white/80">
                    <span className="w-1.5 h-1.5 rounded-full bg-white/90" />
                    <span>СВОДКА КОМАНДЫ · СЕГОДНЯ</span>
                  </div>
                  {heroFilterMember !== 'all' && (
                    <button
                      onClick={() => setHeroFilterMember('all')}
                      className="text-[11.5px] font-semibold text-white/90 hover:text-white underline cursor-pointer"
                    >
                      Показать всех
                    </button>
                  )}
                </div>

                <h2 className="mt-1.5 text-[20px] sm:text-[23px] font-bold tracking-[-0.025em] leading-snug">
                  <span className="text-white">
                    {activeTasksSorted.length} задач в работе.{' '}
                  </span>
                  <span className="text-white/82 font-medium">
                    {urgentOrTodayCount > 0
                      ? `${urgentOrTodayCount} со сроком сегодня или срочные.`
                      : 'Все срочные задачи закрыты.'}
                  </span>
                </h2>

                {/* 3 Frosted Liquid Glass Member Pills: Оля, Алина, Витя */}
                <div className="mt-3.5 grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {TEAM_MEMBERS.map((member) => {
                    const mActive = activeTasksSorted.filter((t) =>
                      getTaskAssignees(t).includes(member.id)
                    );
                    const mSubs = mActive.flatMap((t) => t.subtasks);
                    const mSubsDone = mSubs.filter((s) => s.done).length;
                    const topTask = mActive[0];
                    const isSelected = heroFilterMember === member.id;

                    return (
                      <button
                        key={member.id}
                        onClick={() =>
                          setHeroFilterMember((prev) =>
                            prev === member.id ? 'all' : member.id
                          )
                        }
                        className={`text-left flex items-center gap-3 px-3.5 py-2.5 rounded-[18px] border backdrop-blur-xl transition-all cursor-pointer active:scale-[0.98] ${
                          isSelected
                            ? 'bg-white/[0.28] border-white/55 shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.65)]'
                            : 'bg-white/[0.15] hover:bg-white/[0.22] border-white/[0.24] shadow-[inset_0_1px_0.5px_rgba(255,255,255,0.35)]'
                        }`}
                      >
                        <PortraitAvatar
                          person={member.avatarKey}
                          size={34}
                          className="ring-2 ring-white/40"
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[13px] font-semibold text-white truncate">
                              {member.name} · {mActive.length}{' '}
                              {mActive.length === 1
                                ? 'задача'
                                : mActive.length >= 2 && mActive.length <= 4
                                ? 'задачи'
                                : 'задач'}
                            </span>
                            <span className="text-[10.5px] font-semibold text-white/90 shrink-0">
                              {mSubsDone}/{mSubs.length} шагов
                            </span>
                          </div>
                          <div className="text-[11px] text-white/80 truncate mt-0.5">
                            {topTask ? topTask.title : 'Все задачи выполнены'}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* MAIN 2-COLUMN BENTO GRID */}
              <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_336px] gap-3.5 items-start">
                {/* LEFT COLUMN: Active Tasks Queue + Bottom 2 Charts */}
                <div className="space-y-3.5 min-w-0">
                  {/* Активные задачи Card */}
                  <section
                    className="card-surface rounded-[24px] px-5 py-4 animate-fade-slide-up"
                    style={{ animationDelay: '80ms' }}
                  >
                    <div className="flex items-center justify-between gap-3 flex-wrap mb-2.5">
                      <div>
                        <div className="flex items-center gap-2">
                          <h2 className="text-[16px] font-semibold text-[#1C1C1E] tracking-[-0.02em]">
                            Активные задачи
                          </h2>
                          <span className="inline-flex items-center justify-center min-w-[22px] h-[20px] px-1.5 rounded-full text-[11.5px] font-semibold bg-[#007AFF]/12 text-[#007AFF] tabular-nums">
                            {filteredTodayTasks.length}
                          </span>
                        </div>
                        <p className="text-[12px] text-[#6E6E73] mt-0.5">
                          По приоритету и срокам. Нажмите на задачу для подзадач и ссылок.
                        </p>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-2 w-full sm:w-auto">
                        {/* iOS Segmented Control for member quick filter */}
                        <div className="flex items-center bg-black/[0.05] p-0.5 rounded-full overflow-x-auto">
                          <button
                            onClick={() => setHeroFilterMember('all')}
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
                              heroFilterMember === 'all'
                                ? 'bg-white text-[#1C1C1E] shadow-xs'
                                : 'text-[#6E6E73] hover:text-[#1C1C1E]'
                            }`}
                          >
                            Все
                          </button>
                          {TEAM_MEMBERS.map((m) => (
                            <button
                              key={m.id}
                              onClick={() => setHeroFilterMember(m.id)}
                              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer shrink-0 ${
                                heroFilterMember === m.id
                                  ? 'bg-white text-[#007AFF] shadow-xs'
                                  : 'text-[#6E6E73] hover:text-[#1C1C1E]'
                              }`}
                            >
                              {m.name}
                            </button>
                          ))}
                        </div>

                        <button
                          onClick={() => setActiveSection('tasks')}
                          className="inline-flex items-center gap-0.5 text-[12px] font-semibold text-[#007AFF] hover:text-[#0066D6] transition-colors shrink-0 cursor-pointer"
                        >
                          <span>Все {activeTasksSorted.length}</span>
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    </div>

                    {/* Inline 2-second Quick-Add Glass Bar */}
                    <form
                      onSubmit={handleQuickAddSubmit}
                      className="mb-3 flex flex-wrap sm:flex-nowrap items-center gap-2 p-1.5 rounded-[16px] bg-white/65 border border-white/90 shadow-[inset_0_1px_2px_rgba(0,0,0,0.03)] focus-within:border-[#007AFF]/50 focus-within:bg-white/90 transition-all"
                    >
                      <input
                        type="text"
                        value={quickTitle}
                        onChange={(e) => setQuickTitle(e.target.value)}
                        placeholder="+ Быстро добавить задачу и нажать Enter..."
                        className="flex-1 min-w-[160px] bg-transparent px-2.5 py-1 text-[13px] text-[#1C1C1E] placeholder:text-[#8E8E93] focus:outline-none"
                      />
                      <div className="flex items-center gap-1 shrink-0">
                        {heroFilterMember === 'all' &&
                          TEAM_MEMBERS.map((m) => {
                            const active = quickAssignees.includes(m.id);
                            return (
                              <button
                                key={m.id}
                                type="button"
                                onClick={() =>
                                  setQuickAssignees((prev) =>
                                    prev.includes(m.id)
                                      ? prev.length > 1
                                        ? prev.filter((id) => id !== m.id)
                                        : prev
                                      : [...prev, m.id]
                                  )
                                }
                                className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold transition-all cursor-pointer ${
                                  active
                                    ? 'bg-[#007AFF] text-white shadow-2xs'
                                    : 'bg-black/[0.045] text-[#6E6E73] hover:text-[#1C1C1E]'
                                }`}
                              >
                                {m.name}
                              </button>
                            );
                          })}
                        <button
                          type="button"
                          onClick={() => setQuickDueOffset((p) => (p === 0 ? 1 : 0))}
                          className="px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-black/[0.045] text-[#3A3A3C] hover:bg-black/[0.08] cursor-pointer"
                        >
                          {quickDueOffset === 0 ? 'Сегодня' : 'Завтра'}
                        </button>
                        <button
                          type="submit"
                          disabled={!quickTitle.trim()}
                          className="h-[28px] px-3 rounded-full bg-[#007AFF] hover:bg-[#0066D6] disabled:opacity-35 text-white text-[11.5px] font-semibold cursor-pointer transition-all"
                        >
                          Добавить
                        </button>
                      </div>
                    </form>

                    {visibleTodayTasks.length === 0 ? (
                      <div className="py-9 text-center">
                        <div className="w-11 h-11 rounded-full bg-[#ECFDF5] text-[#10B981] flex items-center justify-center mx-auto">
                          <CheckCircle2 size={22} />
                        </div>
                        <div className="mt-2.5 text-[14.5px] font-semibold text-[#17162E]">
                          Все задачи выполнены
                        </div>
                        <p className="mt-1 text-[12.5px] text-[#83829A]">
                          Поставьте новую задачу для Оли, Алины или Вити.
                        </p>
                        <button
                          onClick={() => setNewTaskModal({ open: true })}
                          className="mt-3.5 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-[12px] font-semibold bg-[#6355E8] text-white hover:bg-[#5345D8] cursor-pointer"
                        >
                          <Plus size={13} />
                          Поставить задачу
                        </button>
                      </div>
                    ) : (
                      <div className="divide-y divide-[#F2F2F8]">
                        {visibleTodayTasks.map((task) => {
                          const assignees = getTaskAssignees(task);
                          const assigneeLabel = formatAssigneeNames(assignees);
                          const project = projects.find((p) => p.id === task.projectId);
                          const due = formatDueLabel(task.dueDate, task.dueTime);
                          const doneSubs = task.subtasks.filter((s) => s.done).length;
                          const totalSubs = task.subtasks.length;
                          const isReadyForDone =
                            task.status === 'review' || (totalSubs > 0 && doneSubs === totalSubs);
                          const isCompleting = Boolean(completingIds[task.id]);
                          const isCollapsing = Boolean(collapsingIds[task.id]);

                          return (
                            <div
                              key={task.id}
                              className={`transition-all duration-300 ease-out overflow-hidden ${
                                isCollapsing
                                  ? 'max-h-0 opacity-0 -translate-y-1 py-0 border-transparent'
                                  : 'max-h-[170px] sm:max-h-[84px] opacity-100 py-2.5 sm:py-2'
                              }`}
                            >
                              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 sm:gap-3 rounded-xl -mx-2 px-2 py-0.5 hover:bg-[#FAF9FE] transition-colors">
                                {/* Left info */}
                                <div
                                  onClick={() => setSelectedTaskId(task.id)}
                                  className="flex items-start sm:items-center gap-3 min-w-0 flex-1 cursor-pointer"
                                >
                                  <AssigneeAvatarGroup memberIds={assignees} size={35} />
                                  <div className="min-w-0 flex-1">
                                    <div className="text-[13.5px] font-semibold text-[#17162E] sm:truncate leading-snug">
                                      {task.title}
                                    </div>
                                    <div className="flex items-center gap-1.5 mt-1 sm:mt-0.5 flex-wrap text-[11.5px] text-[#7D7C94]">
                                      <span className="font-medium text-[#54536E]">
                                        {assigneeLabel}
                                      </span>
                                      <span>·</span>
                                      <span className="truncate">{project?.name}</span>
                                      <span
                                        className={`inline-flex items-center gap-1 px-2 py-[1px] rounded-full text-[10.5px] font-semibold shrink-0 ${
                                          PRIORITY_META[task.priority].pillClass
                                        }`}
                                      >
                                        <span className="w-1.5 h-1.5 rounded-full bg-current" />
                                        {PRIORITY_META[task.priority].label}
                                      </span>
                                      {totalSubs > 0 && (
                                        <span className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded-md bg-[#F4F4FA] text-[#5F5E78] text-[10.5px] font-medium shrink-0">
                                          <ListChecks size={11} className="text-[#6355E8]" />
                                          {doneSubs}/{totalSubs}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                </div>

                                {/* Right deadline + action + quick delete */}
                                <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-2.5 shrink-0 pl-[47px] sm:pl-0">
                                  <span
                                    className={`text-[11.5px] font-semibold tabular-nums text-right ${
                                      due.isOverdue
                                        ? 'text-[#E11D48]'
                                        : due.isToday
                                        ? 'text-[#6355E8]'
                                        : 'text-[#8C8BA3]'
                                    }`}
                                  >
                                    {due.text}
                                  </span>

                                  <div className="flex items-center gap-1.5">
                                    {task.status === 'todo' ? (
                                      <button
                                        onClick={() =>
                                          handleUpdateTask({ ...task, status: 'in_progress' })
                                        }
                                        className="h-[31px] px-3 rounded-full text-[11.5px] font-semibold text-[#007AFF] bg-[#007AFF]/10 hover:bg-[#007AFF]/16 flex items-center gap-1 transition-all cursor-pointer active:scale-95"
                                      >
                                        <Play size={11} className="fill-current" />
                                        В работу
                                      </button>
                                    ) : null}

                                    <button
                                      onClick={() => handleCompleteTask(task)}
                                      disabled={isCompleting}
                                      className={`min-w-[78px] h-[31px] px-3.5 rounded-full text-[12px] font-semibold transition-all duration-300 flex items-center justify-center gap-1 cursor-pointer active:scale-95 ${
                                        isCompleting
                                          ? 'bg-[#34C759] text-white shadow-[0_4px_14px_rgba(52,199,89,0.4)] scale-[1.03]'
                                          : isReadyForDone || task.status === 'in_progress'
                                          ? 'bg-[#007AFF] hover:bg-[#0066D6] text-white shadow-[0_4px_12px_rgba(0,122,255,0.34)]'
                                          : 'text-[#1C1C1E] bg-white/80 border border-black/[0.08] hover:bg-white'
                                      }`}
                                    >
                                      {isCompleting ? (
                                        <>
                                          <Check size={13} strokeWidth={2.7} />
                                          Готово
                                        </>
                                      ) : (
                                        'Готово'
                                      )}
                                    </button>

                                    <button
                                      onClick={() => handleDeleteTask(task.id)}
                                      title="Удалить задачу"
                                      aria-label="Удалить задачу"
                                      className="w-[30px] h-[31px] rounded-full text-[#8E8E93] hover:text-[#FF3B30] hover:bg-[#FF3B30]/10 flex items-center justify-center transition-colors cursor-pointer"
                                    >
                                      <Trash2 size={14} />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </section>

                  {/* Bottom Analytics Row: Выполнено задач · 7 дней + Выполнение в срок */}
                  <div
                    className="grid grid-cols-1 lg:grid-cols-[minmax(0,1.34fr)_minmax(0,1fr)] gap-3.5 animate-fade-slide-up"
                    style={{ animationDelay: '150ms' }}
                  >
                    <WeeklyTasksChart
                      tasks={tasks}
                      onOpenAnalytics={() => setActiveSection('analytics')}
                    />
                    <OnTimeSlaCard tasks={tasks} />
                  </div>
                </div>

                {/* RIGHT COLUMN: Проекты · прогресс + Пульс команды */}
                <div
                  className="space-y-3.5 animate-fade-slide-up"
                  style={{ animationDelay: '115ms' }}
                >
                  {/* Проекты · прогресс Glass Card */}
                  <section className="card-surface rounded-[24px] px-5 py-4">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-[15px] font-semibold text-[#1C1C1E] tracking-[-0.02em]">
                        Проекты · прогресс
                      </h3>
                      <button
                        onClick={() => setNewProjectOpen(true)}
                        className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#007AFF] hover:text-[#0066D6] cursor-pointer"
                      >
                        <Plus size={13} strokeWidth={2.6} />
                        Проект
                      </button>
                    </div>

                    <div className="space-y-3">
                      {projects.map((proj) => {
                        const pTasks = tasks.filter((t) => t.projectId === proj.id);
                        const pDone = pTasks.filter((t) => t.status === 'done').length;
                        const pActive = pTasks.length - pDone;
                        const pPct =
                          pTasks.length > 0 ? Math.round((pDone / pTasks.length) * 100) : 0;

                        return (
                          <button
                            key={proj.id}
                            onClick={() => {
                              setActiveProjectId(proj.id);
                              setActiveSection('projects');
                            }}
                            className="w-full text-left p-2 -mx-2 rounded-xl hover:bg-[#FAF9FE] transition-colors cursor-pointer group"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: proj.color }}
                                />
                                <span className="text-[13px] font-semibold text-[#17162E] group-hover:text-[#5B4CE2] truncate transition-colors">
                                  {proj.name}
                                </span>
                              </div>
                              <span className="text-[11px] font-semibold text-[#7C7B93] shrink-0 tabular-nums">
                                {pActive > 0 ? `${pActive} в работе` : 'Все закрыты'}
                              </span>
                            </div>

                            <div className="mt-1.5 flex items-center gap-2">
                              <div className="flex-1 h-1.5 rounded-full bg-[#EFEFF8] overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-500"
                                  style={{
                                    width: `${pPct}%`,
                                    backgroundColor: proj.color,
                                  }}
                                />
                              </div>
                              <span className="text-[10.5px] font-semibold text-[#8A89A2] tabular-nums w-[30px] text-right">
                                {pPct}%
                              </span>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </section>

                  {/* Пульс команды (Прогресс + Время до выполнения задач) */}
                  <TeamPulseCard tasks={tasks} />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dynamic Island-style Floating Frosted Toast */}
        {toast && (
          <div className="fixed bottom-[86px] lg:bottom-6 left-1/2 z-[60] animate-toast-up w-[calc(100vw-28px)] sm:w-auto max-w-[420px]">
            <div className="flex items-center gap-3 px-4 py-2.5 rounded-full bg-[#1C1C1E]/88 backdrop-blur-2xl text-white shadow-[0_18px_42px_-10px_rgba(0,0,0,0.45)] border border-white/15 sm:min-w-[300px]">
              <div className="w-6 h-6 rounded-full bg-[#34C759]/22 text-[#34C759] flex items-center justify-center shrink-0">
                <Check size={14} strokeWidth={2.8} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="text-[12.5px] font-semibold leading-tight text-white">
                  {toast.title}
                </div>
                <div className="text-[11px] text-white/70 leading-tight mt-0.5 truncate">
                  {toast.subtitle}
                </div>
              </div>
              {toast.undoTask && (
                <button
                  onClick={handleUndoToast}
                  className="text-[12px] font-semibold text-[#409CFF] hover:text-white pl-2 transition-colors cursor-pointer shrink-0"
                >
                  Отменить
                </button>
              )}
            </div>
          </div>
        )}

        {/* Signature iOS 26 Floating Liquid Glass Pill Bottom Tab Bar */}
        <nav className="lg:hidden fixed bottom-3 inset-x-3 z-30 ios-glass-pill rounded-[30px] px-2 py-1.5">
          <div className="grid grid-cols-5 items-center max-w-[460px] mx-auto">
            <button
              onClick={() => {
                setActiveSection('today');
                setActiveProjectId(null);
              }}
              className={`flex flex-col items-center gap-0.5 py-1.5 rounded-full transition-all cursor-pointer active:scale-95 ${
                activeSection === 'today' && !activeProjectId
                  ? 'bg-[#007AFF]/12 text-[#007AFF]'
                  : 'text-[#6E6E73]'
              }`}
            >
              <Sun size={19} strokeWidth={activeSection === 'today' ? 2.2 : 1.8} />
              <span className="text-[10px] font-semibold">Сегодня</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('tasks');
                setActiveProjectId(null);
              }}
              className={`relative flex flex-col items-center gap-0.5 py-1.5 rounded-full transition-all cursor-pointer active:scale-95 ${
                activeSection === 'tasks' ? 'bg-[#007AFF]/12 text-[#007AFF]' : 'text-[#6E6E73]'
              }`}
            >
              <ListTodo size={19} strokeWidth={activeSection === 'tasks' ? 2.2 : 1.8} />
              <span className="text-[10px] font-semibold">Задачи</span>
              {activeTasksSorted.length > 0 && (
                <span className="absolute top-0.5 right-2.5 min-w-[16px] h-[16px] px-1 rounded-full bg-[#007AFF] text-white text-[9.5px] font-bold flex items-center justify-center shadow-xs">
                  {activeTasksSorted.length}
                </span>
              )}
            </button>

            <div className="flex justify-center">
              <button
                onClick={() =>
                  setNewTaskModal({
                    open: true,
                    projectId: activeProjectId ?? undefined,
                    assigneeId: heroFilterMember === 'all' ? undefined : heroFilterMember,
                  })
                }
                aria-label="Новая задача"
                className="w-11 h-11 rounded-full bg-[#007AFF] hover:bg-[#0066D6] text-white flex items-center justify-center shadow-[inset_0_1px_1px_rgba(255,255,255,0.4),0_8px_20px_-4px_rgba(0,122,255,0.58)] cursor-pointer active:scale-90 transition-transform"
              >
                <Plus size={22} strokeWidth={2.5} />
              </button>
            </div>

            <button
              onClick={() => {
                setActiveSection('team');
                setActiveProjectId(null);
              }}
              className={`flex flex-col items-center gap-0.5 py-1.5 rounded-full transition-all cursor-pointer active:scale-95 ${
                activeSection === 'team' ? 'bg-[#007AFF]/12 text-[#007AFF]' : 'text-[#6E6E73]'
              }`}
            >
              <Users size={19} strokeWidth={activeSection === 'team' ? 2.2 : 1.8} />
              <span className="text-[10px] font-semibold">Команда</span>
            </button>

            <button
              onClick={() => {
                setActiveSection('analytics');
                setActiveProjectId(null);
              }}
              className={`flex flex-col items-center gap-0.5 py-1.5 rounded-full transition-all cursor-pointer active:scale-95 ${
                activeSection === 'analytics' ? 'bg-[#007AFF]/12 text-[#007AFF]' : 'text-[#6E6E73]'
              }`}
            >
              <BarChart3 size={19} strokeWidth={activeSection === 'analytics' ? 2.2 : 1.8} />
              <span className="text-[10px] font-semibold">Аналитика</span>
            </button>
          </div>
        </nav>
      </main>

      {/* Modals & Drawers */}
      <CreateTaskModal
        open={newTaskModal.open}
        projects={projects}
        defaultProjectId={newTaskModal.projectId}
        defaultAssigneeId={newTaskModal.assigneeId}
        onClose={() => setNewTaskModal({ open: false })}
        onCreate={handleCreateTask}
      />

      <CreateProjectModal
        open={newProjectOpen}
        onClose={() => setNewProjectOpen(false)}
        onCreate={handleCreateProject}
      />

      <TaskDetailDrawer
        task={selectedTask}
        projects={projects}
        onClose={() => setSelectedTaskId(null)}
        onUpdateTask={handleUpdateTask}
        onCompleteTask={handleCompleteTask}
        onDeleteTask={handleDeleteTask}
      />

      <CommandPalette
        open={commandOpen}
        tasks={tasks}
        projects={projects}
        onClose={() => setCommandOpen(false)}
        onSelectTask={(task) => setSelectedTaskId(task.id)}
        onOpenNewTask={() => setNewTaskModal({ open: true })}
        onOpenNewProject={() => setNewProjectOpen(true)}
        onNavigate={(sec) => {
          setActiveSection(sec);
          setActiveProjectId(null);
        }}
      />
    </div>
  );
}

export default App;
