import React, { useState } from 'react';
import {
  Plus,
  Check,
  ArrowLeft,
  FolderKanban,
  ListChecks,
  Users,
  BarChart3,
  Settings,
  Trash2,
  LayoutList,
  Columns3,
  ArrowRight,
  Pencil,
} from 'lucide-react';
import {
  computeTaskDurationHours,
  formatAssigneeNames,
  formatDueLabel,
  formatDurationRu,
  getLocalDateStr,
  getTaskAssignees,
  isTaskCompletedOnTime,
  MemberId,
  NavSection,
  PRIORITY_META,
  ProjectItem,
  STATUS_META,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TEAM_MEMBERS,
} from '../data/teamData';
import { AssigneeAvatarGroup, PortraitAvatar } from './Avatars';
import { OnTimeSlaCard, TeamPulseCard, WeeklyTasksChart } from './Charts';

const PROJECT_COLORS = ['#007AFF', '#34C759', '#FF9500', '#FF2D55', '#5856D6', '#32ADE6'];

interface SecondaryViewsProps {
  section: NavSection;
  activeProjectId: string | null;
  tasks: TaskItem[];
  projects: ProjectItem[];
  completingIds: Record<string, boolean>;
  onSelectTask: (task: TaskItem) => void;
  onCompleteTask: (task: TaskItem) => void;
  onUpdateTask: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
  onToggleAssignee: (taskId: string, memberId: MemberId) => void;
  onUpdateProject: (proj: ProjectItem) => void;
  onDeleteProject: (projectId: string) => void;
  onClearDoneTasks: () => void;
  onOpenNewTask: (opts?: { projectId?: string; assigneeId?: MemberId }) => void;
  onBackToday: () => void;
  isCloudEnabled?: boolean;
  linkedTelegramMembers?: string[];
}

export function SecondaryViews({
  section,
  activeProjectId,
  tasks,
  projects,
  completingIds,
  onSelectTask,
  onCompleteTask,
  onUpdateTask,
  onDeleteTask,
  onToggleAssignee,
  onUpdateProject,
  onDeleteProject,
  onClearDoneTasks,
  onOpenNewTask,
  onBackToday,
  isCloudEnabled = false,
  linkedTelegramMembers = [],
}: SecondaryViewsProps) {
  const [memberFilter, setMemberFilter] = useState<'all' | MemberId>('all');
  const [statusFilter, setStatusFilter] = useState<'active' | 'done' | 'all'>('active');
  const [priorityFilter, setPriorityFilter] = useState<'all' | TaskPriority>('all');
  const [viewMode, setViewMode] = useState<'list' | 'board'>('list');
  const [editingProj, setEditingProj] = useState(false);
  const [projNameDraft, setProjNameDraft] = useState('');
  const [projDescDraft, setProjDescDraft] = useState('');
  const todayStr = getLocalDateStr(0);

  const renderTaskRow = (task: TaskItem) => {
    const assignees = getTaskAssignees(task);
    const assigneeLabel = formatAssigneeNames(assignees);
    const project = projects.find((p) => p.id === task.projectId);
    const due = formatDueLabel(task.dueDate, task.dueTime);
    const doneSubs = task.subtasks.filter((s) => s.done).length;
    const isCompleting = Boolean(completingIds[task.id]);

    return (
      <div
        key={task.id}
        className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 sm:gap-3 hover:bg-[#FAF9FE] -mx-2 sm:-mx-3 px-2 sm:px-3 rounded-xl transition-colors"
      >
        <div
          onClick={() => onSelectTask(task)}
          className="flex items-start sm:items-center gap-3 min-w-0 flex-1 cursor-pointer"
        >
          <AssigneeAvatarGroup memberIds={assignees} size={34} />
          <div className="min-w-0 flex-1">
            <div
              className={`text-[13.5px] font-semibold leading-snug sm:truncate ${
                task.status === 'done' ? 'line-through text-[#9A99B0]' : 'text-[#17162E]'
              }`}
            >
              {task.title}
            </div>
            <div className="flex items-center gap-1.5 mt-1 sm:mt-0.5 flex-wrap text-[11.5px] text-[#7D7C94]">
              <span className="font-medium text-[#54536E]">{assigneeLabel}</span>
              <span>·</span>
              {project && (
                <span className="inline-flex items-center gap-1">
                  <span
                    className="w-1.5 h-1.5 rounded-full"
                    style={{ backgroundColor: project.color }}
                  />
                  {project.name}
                </span>
              )}
              <span
                className={`inline-flex items-center gap-1 px-2 py-[1px] rounded-full text-[10.5px] font-semibold ${
                  PRIORITY_META[task.priority].pillClass
                }`}
              >
                {PRIORITY_META[task.priority].label}
              </span>
              <span
                className={`px-2 py-[1px] rounded-full text-[10.5px] font-semibold ${
                  STATUS_META[task.status].pillClass
                }`}
              >
                {STATUS_META[task.status].label}
              </span>
              {task.subtasks.length > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-[1px] rounded-md bg-[#F4F4FA] text-[#66657D] text-[10.5px] font-medium">
                  <ListChecks size={11} />
                  {doneSubs}/{task.subtasks.length}
                </span>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center justify-between sm:justify-end gap-2 sm:gap-2.5 shrink-0 pl-[46px] sm:pl-0">
          <span
            className={`text-[11.5px] font-semibold tabular-nums ${
              due.isOverdue && task.status !== 'done'
                ? 'text-[#E11D48]'
                : due.isToday
                ? 'text-[#6355E8]'
                : 'text-[#8C8BA3]'
            }`}
          >
            {due.text}
          </span>

          <div className="flex items-center gap-1.5">
            {task.status !== 'done' ? (
              <button
                onClick={() => onCompleteTask(task)}
                disabled={isCompleting}
                className={`min-w-[80px] h-[30px] px-3 rounded-full text-[12px] font-semibold transition-all duration-300 flex items-center justify-center gap-1 cursor-pointer ${
                  isCompleting
                    ? 'bg-[#34C759] text-white'
                    : 'bg-[#007AFF] hover:bg-[#0066D6] text-white'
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
            ) : (
              <button
                onClick={() => onSelectTask(task)}
                className="min-w-[80px] h-[30px] px-3 rounded-full text-[12px] font-semibold text-[#3A3A3C] bg-white/80 border border-black/[0.08] hover:bg-white cursor-pointer"
              >
                Открыть
              </button>
            )}

            <button
              onClick={() => onDeleteTask(task.id)}
              title="Удалить задачу"
              aria-label="Удалить задачу"
              className="w-[30px] h-[30px] rounded-[9px] text-[#A2A1B8] hover:text-[#E11D48] hover:bg-[#FFF1F2] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Trash2 size={14} />
            </button>
          </div>
        </div>
      </div>
    );
  };

  // 1. PROJECT DETAIL VIEW (with inline edit & delete project!)
  if (activeProjectId) {
    const project = projects.find((p) => p.id === activeProjectId);
    if (!project) return null;
    const projTasks = tasks.filter((t) => t.projectId === project.id);
    const doneTasks = projTasks.filter((t) => t.status === 'done').length;
    const pct = projTasks.length > 0 ? Math.round((doneTasks / projTasks.length) * 100) : 0;

    return (
      <div className="space-y-4 animate-fade-slide-up">
        <button
          onClick={onBackToday}
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#6F6E85] hover:text-[#6355E8] cursor-pointer"
        >
          <ArrowLeft size={14} />
          Назад в Сегодня
        </button>

        <div className="card-surface rounded-2xl p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <div
                className="w-11 h-11 rounded-xl flex items-center justify-center text-white shadow-sm shrink-0"
                style={{ backgroundColor: project.color }}
              >
                <FolderKanban size={20} />
              </div>
              {editingProj ? (
                <div className="flex-1 space-y-2 max-w-[420px]">
                  <input
                    type="text"
                    value={projNameDraft}
                    onChange={(e) => setProjNameDraft(e.target.value)}
                    className="w-full rounded-lg border border-[#6355E8] px-2.5 py-1 text-[15px] font-semibold text-[#17162E] focus:outline-none"
                  />
                  <input
                    type="text"
                    value={projDescDraft}
                    onChange={(e) => setProjDescDraft(e.target.value)}
                    placeholder="Описание проекта"
                    className="w-full rounded-lg border border-[#E2E2F0] px-2.5 py-1 text-[12px] text-[#5E5D75] focus:outline-none"
                  />
                  <div className="flex items-center gap-2 pt-0.5">
                    {PROJECT_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => onUpdateProject({ ...project, color: c })}
                        className={`w-5 h-5 rounded-full cursor-pointer ${
                          project.color === c ? 'ring-2 ring-offset-1 ring-[#6355E8]' : ''
                        }`}
                        style={{ backgroundColor: c }}
                      />
                    ))}
                    <button
                      onClick={() => {
                        if (projNameDraft.trim()) {
                          onUpdateProject({
                            ...project,
                            name: projNameDraft.trim(),
                            description: projDescDraft.trim(),
                          });
                        }
                        setEditingProj(false);
                      }}
                      className="ml-2 px-2.5 py-1 rounded-lg bg-[#6355E8] text-white text-[11.5px] font-semibold cursor-pointer"
                    >
                      Сохранить
                    </button>
                  </div>
                </div>
              ) : (
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <h2 className="text-[18px] font-semibold text-[#17162E] truncate">
                      {project.name}
                    </h2>
                    <button
                      onClick={() => {
                        setProjNameDraft(project.name);
                        setProjDescDraft(project.description);
                        setEditingProj(true);
                      }}
                      title="Переименовать проект"
                      className="w-6 h-6 rounded-md text-[#8C8BA3] hover:text-[#6355E8] hover:bg-[#F3F0FF] flex items-center justify-center cursor-pointer"
                    >
                      <Pencil size={12} />
                    </button>
                  </div>
                  <p className="text-[12.5px] text-[#7D7C94]">{project.description}</p>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2.5">
              <div className="px-3.5 py-2 rounded-xl bg-[#F6F5FE] text-center">
                <div className="text-[16px] font-bold text-[#6355E8]">{pct}%</div>
                <div className="text-[10.5px] text-[#7B7A94]">Готовность</div>
              </div>
              <button
                onClick={() => onOpenNewTask({ projectId: project.id })}
                className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-[12.5px] font-semibold text-white bg-[#6355E8] hover:bg-[#5345D8] shadow-[0_4px_14px_rgba(99,85,232,0.28)] cursor-pointer"
              >
                <Plus size={14} strokeWidth={2.5} />
                Задача в проект
              </button>
              {projects.length > 1 && (
                <button
                  onClick={() => onDeleteProject(project.id)}
                  title="Удалить проект"
                  className="w-9 h-9 rounded-xl border border-[#EFEFF8] text-[#9A99B0] hover:text-[#E11D48] hover:bg-[#FFF1F2] flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 size={15} />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="card-surface rounded-2xl p-5">
          <h3 className="text-[14.5px] font-semibold text-[#17162E] mb-3">
            Задачи проекта ({projTasks.length})
          </h3>
          {projTasks.length === 0 ? (
            <p className="text-[13px] text-[#84839B] py-6 text-center">
              В этом проекте пока нет задач. Нажмите «Задача в проект», чтобы добавить первую.
            </p>
          ) : (
            <div className="divide-y divide-[#F2F2F8]">{projTasks.map(renderTaskRow)}</div>
          )}
        </div>
      </div>
    );
  }

  // 2. TEAM 3-COLUMN BOARD (Оля, Алина, Витя)
  if (section === 'team') {
    return (
      <div className="space-y-4 animate-fade-slide-up">
        <div>
          <h2 className="text-[17px] font-semibold text-[#17162E] flex items-center gap-2">
            <Users size={18} className="text-[#6355E8]" />
            Распределение по команде
          </h2>
          <p className="text-[12.5px] text-[#7D7C94] mt-0.5">
            Нагрузка Оли, Алины и Вити — добавляйте соисполнителей в 1 клик
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 items-start">
          {TEAM_MEMBERS.map((member) => {
            const memberActive = tasks
              .filter(
                (t) => getTaskAssignees(t).includes(member.id) && t.status !== 'done'
              )
              .sort((a, b) => PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank);
            const memberDone = tasks.filter(
              (t) => getTaskAssignees(t).includes(member.id) && t.status === 'done'
            ).length;
            const subsAll = memberActive.flatMap((t) => t.subtasks);
            const subsDone = subsAll.filter((s) => s.done).length;

            return (
              <div key={member.id} className="card-surface rounded-2xl p-4 space-y-3.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <PortraitAvatar person={member.avatarKey} size={38} />
                    <div>
                      <div className="text-[15px] font-semibold text-[#17162E]">
                        {member.name}
                      </div>
                      <div className="text-[11px] text-[#7D7C94]">
                        {memberActive.length} в работе · {memberDone} закрыто
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => onOpenNewTask({ assigneeId: member.id })}
                    title={`Поставить задачу для ${member.name}`}
                    className="w-8 h-8 rounded-xl bg-[#F3F0FF] hover:bg-[#E7E2FF] text-[#6355E8] flex items-center justify-center transition-colors cursor-pointer"
                  >
                    <Plus size={15} strokeWidth={2.4} />
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="py-2 rounded-xl bg-[#FAF9FE] border border-[#EFEFF8]">
                    <div className="text-[15px] font-bold text-[#17162E]">{memberActive.length}</div>
                    <div className="text-[10px] text-[#83829A]">В работе</div>
                  </div>
                  <div className="py-2 rounded-xl bg-[#FAF9FE] border border-[#EFEFF8]">
                    <div className="text-[15px] font-bold text-[#6355E8]">
                      {subsDone}/{subsAll.length}
                    </div>
                    <div className="text-[10px] text-[#83829A]">Подзадач</div>
                  </div>
                  <div className="py-2 rounded-xl bg-[#FAF9FE] border border-[#EFEFF8]">
                    <div className="text-[15px] font-bold text-[#059669]">{memberDone}</div>
                    <div className="text-[10px] text-[#83829A]">Закрыто</div>
                  </div>
                </div>

                <div className="space-y-2.5">
                  {memberActive.length === 0 ? (
                    <div className="py-6 text-center text-[12.5px] text-[#8C8BA3] bg-[#FAFAFD] rounded-xl">
                      Активных задач нет
                    </div>
                  ) : (
                    memberActive.map((task) => {
                      const proj = projects.find((p) => p.id === task.projectId);
                      const due = formatDueLabel(task.dueDate, task.dueTime);
                      const doneS = task.subtasks.filter((s) => s.done).length;
                      const totalS = task.subtasks.length;
                      const pctS = totalS > 0 ? Math.round((doneS / totalS) * 100) : 0;

                      return (
                        <div
                          key={task.id}
                          className="p-3 rounded-xl border border-[#ECECF6] hover:border-[#CFC9FA] bg-white transition-all space-y-2"
                        >
                          <div
                            onClick={() => onSelectTask(task)}
                            className="cursor-pointer space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span className="text-[13px] font-semibold text-[#17162E] leading-snug">
                                {task.title}
                              </span>
                              <span
                                className={`shrink-0 px-1.5 py-[1px] rounded-full text-[10px] font-semibold ${
                                  PRIORITY_META[task.priority].pillClass
                                }`}
                              >
                                {PRIORITY_META[task.priority].label}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-[#7D7C94]">
                              <span className="truncate">{proj?.name}</span>
                              <span
                                className={`font-semibold ${
                                  due.isOverdue ? 'text-[#E11D48]' : 'text-[#6F6E85]'
                                }`}
                              >
                                {due.text}
                              </span>
                            </div>

                            {totalS > 0 && (
                              <div className="pt-0.5">
                                <div className="flex items-center justify-between text-[10.5px] text-[#7D7C94] mb-1">
                                  <span>Подзадачи</span>
                                  <span className="font-semibold text-[#6355E8]">
                                    {doneS}/{totalS}
                                  </span>
                                </div>
                                <div className="w-full h-1.5 rounded-full bg-[#EFEFF8] overflow-hidden">
                                  <div
                                    className="h-full rounded-full bg-[#6355E8]"
                                    style={{ width: `${pctS}%` }}
                                  />
                                </div>
                              </div>
                            )}
                          </div>

                          <div className="pt-2 border-t border-[#F4F4FA] flex items-center justify-between gap-2">
                            <div className="flex items-center gap-1 flex-wrap">
                              {TEAM_MEMBERS.map((m) => {
                                const assigned = getTaskAssignees(task).includes(m.id);
                                return (
                                  <button
                                    key={m.id}
                                    type="button"
                                    onClick={() => onToggleAssignee(task.id, m.id)}
                                    className={`px-2 py-0.5 rounded-md text-[10.5px] font-semibold transition-colors cursor-pointer ${
                                      assigned
                                        ? 'bg-[#6355E8] text-white'
                                        : 'bg-[#F4F4FA] text-[#7D7C94] hover:bg-[#EAE8FB] hover:text-[#4F42D6]'
                                    }`}
                                  >
                                    {m.name}
                                  </button>
                                );
                              })}
                            </div>

                            <div className="flex items-center gap-1 shrink-0">
                              <button
                                onClick={() => onCompleteTask(task)}
                                className="px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#F3F0FF] hover:bg-[#6355E8] text-[#5B4CE2] hover:text-white transition-colors cursor-pointer"
                              >
                                Готово
                              </button>
                              <button
                                onClick={() => onDeleteTask(task.id)}
                                title="Удалить задачу"
                                aria-label="Удалить задачу"
                                className="w-[26px] h-[26px] rounded-lg text-[#A2A1B8] hover:text-[#E11D48] hover:bg-[#FFF1F2] flex items-center justify-center transition-colors cursor-pointer"
                              >
                                <Trash2 size={13} />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    );
  }

  // 3. ANALYTICS VIEW — 100% REAL CALCULATED METRICS
  if (section === 'analytics') {
    return (
      <div className="space-y-4 animate-fade-slide-up">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-semibold text-[#17162E] flex items-center gap-2">
            <BarChart3 size={18} className="text-[#6355E8]" />
            Аналитика выполнения и сроков
          </h2>
          <button
            onClick={onBackToday}
            className="text-[12.5px] font-medium text-[#6355E8] hover:underline cursor-pointer"
          >
            Назад в Сегодня
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <WeeklyTasksChart tasks={tasks} onOpenAnalytics={() => {}} />
          <OnTimeSlaCard tasks={tasks} />
          <TeamPulseCard tasks={tasks} />
        </div>

        <div className="card-surface rounded-2xl p-5">
          <h3 className="text-[14.5px] font-semibold text-[#17162E] mb-3.5">
            Реальные показатели по участникам
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
            {TEAM_MEMBERS.map((m) => {
              const active = tasks.filter(
                (t) => getTaskAssignees(t).includes(m.id) && t.status !== 'done'
              );
              const done = tasks.filter(
                (t) => getTaskAssignees(t).includes(m.id) && t.status === 'done'
              );
              const overdue = active.filter((t) => t.dueDate < todayStr).length;
              const onTimeDone = done.filter(isTaskCompletedOnTime).length;
              const onTimePct =
                done.length + overdue > 0
                  ? `${Math.round((onTimeDone / (done.length + overdue)) * 100)}%`
                  : '—';
              const durs = done
                .map(computeTaskDurationHours)
                .filter((x): x is number => x !== null);
              const avgTime =
                durs.length > 0
                  ? formatDurationRu(durs.reduce((a, b) => a + b, 0) / durs.length)
                  : '—';

              return (
                <div
                  key={m.id}
                  className="p-4 rounded-xl border border-[#ECECF6] bg-[#FDFCFF] space-y-3"
                >
                  <div className="flex items-center gap-2.5">
                    <PortraitAvatar person={m.avatarKey} size={36} />
                    <div>
                      <div className="text-[14.5px] font-semibold text-[#17162E]">{m.name}</div>
                      <div className="text-[11px] text-[#7D7C94]">
                        Всего задач: {active.length + done.length}
                      </div>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[12px]">
                    <div className="p-2.5 rounded-lg bg-white border border-[#F0F0F8]">
                      <div className="text-[#83829A] text-[10.5px]">Вовремя</div>
                      <div className="font-bold text-[#6355E8] text-[15px] mt-0.5">{onTimePct}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-[#F0F0F8]">
                      <div className="text-[#83829A] text-[10.5px]">Ср. время</div>
                      <div className="font-bold text-[#17162E] text-[15px] mt-0.5">{avgTime}</div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-[#F0F0F8]">
                      <div className="text-[#83829A] text-[10.5px]">В работе / Закрыто</div>
                      <div className="font-semibold text-[#17162E] mt-0.5">
                        {active.length} / {done.length}
                      </div>
                    </div>
                    <div className="p-2.5 rounded-lg bg-white border border-[#F0F0F8]">
                      <div className="text-[#83829A] text-[10.5px]">Просрочено</div>
                      <div
                        className={`font-semibold mt-0.5 ${
                          overdue > 0 ? 'text-[#E11D48]' : 'text-[#059669]'
                        }`}
                      >
                        {overdue}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  // 4. SETTINGS VIEW
  if (section === 'settings') {
    const doneCount = tasks.filter((t) => t.status === 'done').length;

    return (
      <div className="card-surface rounded-2xl p-6 max-w-[640px] animate-fade-slide-up space-y-5">
        <div className="flex items-center gap-2.5">
          <Settings size={18} className="text-[#6355E8]" />
          <h2 className="text-[17px] font-semibold text-[#17162E]">Настройки команды</h2>
        </div>

        <div className="divide-y divide-[#F1F1F8]">
          <div className="py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-[13.5px] font-semibold text-[#17162E]">Участники</div>
              <div className="text-[12px] text-[#7D7C94]">Оля, Алина, Витя</div>
            </div>
            <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#059669]">
              3 в команде
            </span>
          </div>

          <div className="py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-[13.5px] font-semibold text-[#17162E]">
                Telegram-бот{' '}
                <a
                  href="https://t.me/ram_kul_bot"
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#6355E8] hover:underline"
                >
                  @ram_kul_bot
                </a>
              </div>
              <div className="text-[12px] text-[#7D7C94] mt-0.5">
                {isCloudEnabled
                  ? 'Синхронизация Supabase Realtime активна. В общем чате бот реагирует на @ram_kul_bot, /task или #задача.'
                  : 'Локальный режим (без облачной синхронизации)'}
              </div>
              {isCloudEnabled && (
                <div className="mt-2 flex items-center gap-1.5 flex-wrap">
                  {[
                    { id: 'olya', label: 'Оля' },
                    { id: 'alina', label: 'Алина' },
                    { id: 'vitya', label: 'Витя' },
                  ].map((item) => {
                    const linked = linkedTelegramMembers.includes(item.id);
                    return (
                      <span
                        key={item.id}
                        className={`px-2 py-0.5 rounded-full text-[11px] font-semibold ${
                          linked
                            ? 'bg-[#ECFDF5] text-[#059669]'
                            : 'bg-[#F4F4FA] text-[#8C8BA3]'
                        }`}
                      >
                        {linked ? '✓ ' : ''}
                        {item.label}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
            <span
              className={`px-2.5 py-1 rounded-full text-[11px] font-semibold shrink-0 ${
                isCloudEnabled
                  ? 'bg-[#ECFDF5] text-[#059669]'
                  : 'bg-[#FEF3C7] text-[#B45309]'
              }`}
            >
              {isCloudEnabled ? 'Cloud Live' : 'Локально'}
            </span>
          </div>

          <div className="py-4 flex items-center justify-between gap-4">
            <div>
              <div className="text-[13.5px] font-semibold text-[#17162E]">
                Очистить выполненные задачи
              </div>
              <div className="text-[12px] text-[#7D7C94]">
                Удалить из базы закрытые задачи ({doneCount}), чтобы список оставался чистым
              </div>
            </div>
            <button
              onClick={onClearDoneTasks}
              disabled={doneCount === 0}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] font-semibold bg-[#FFF1F2] text-[#BE123C] hover:bg-[#FFE4E6] disabled:opacity-40 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 size={12} />
              Очистить ({doneCount})
            </button>
          </div>
        </div>
      </div>
    );
  }

  // 5. ALL TASKS — LIST & 3-COLUMN KANBAN BOARD
  const filteredTasks = tasks
    .filter((t) => {
      if (viewMode === 'board') return true;
      if (statusFilter === 'active') return t.status !== 'done';
      if (statusFilter === 'done') return t.status === 'done';
      return true;
    })
    .filter((t) =>
      memberFilter === 'all' ? true : getTaskAssignees(t).includes(memberFilter)
    )
    .filter((t) => (priorityFilter === 'all' ? true : t.priority === priorityFilter))
    .sort((a, b) => {
      if (a.status === 'done' && b.status !== 'done') return 1;
      if (a.status !== 'done' && b.status === 'done') return -1;
      const pDiff = PRIORITY_META[a.priority].rank - PRIORITY_META[b.priority].rank;
      if (pDiff !== 0) return pDiff;
      return a.dueDate.localeCompare(b.dueDate);
    });

  const kanbanCols: { id: TaskStatus; title: string; dot: string; items: TaskItem[] }[] = [
    {
      id: 'todo',
      title: 'К выполнению',
      dot: '#8E8E93',
      items: filteredTasks.filter((t) => t.status === 'todo'),
    },
    {
      id: 'in_progress',
      title: 'В работе',
      dot: '#007AFF',
      items: filteredTasks.filter((t) => t.status === 'in_progress' || t.status === 'review'),
    },
    {
      id: 'done',
      title: 'Готово',
      dot: '#34C759',
      items: filteredTasks.filter((t) => t.status === 'done'),
    },
  ];

  return (
    <div className="space-y-4 animate-fade-slide-up">
      <div className="card-surface rounded-2xl p-4 sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <div>
            <h2 className="text-[17px] font-semibold text-[#17162E] flex items-center gap-2">
              Задачи команды
              <span className="px-2 py-0.5 rounded-full text-[11.5px] font-semibold bg-[#F2F0FF] text-[#6355E8]">
                {filteredTasks.length}
              </span>
            </h2>
            <p className="text-[12.5px] text-[#807F96] mt-0.5">
              Переключайтесь между списком и канбан-доской
            </p>
          </div>

          <div className="flex items-center gap-2">
            {/* List / Kanban Board toggle */}
            <div className="flex items-center bg-[#F4F4FA] p-0.5 rounded-xl">
              <button
                onClick={() => setViewMode('list')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                  viewMode === 'list'
                    ? 'bg-white text-[#17162E] shadow-2xs'
                    : 'text-[#73728A] hover:text-[#17162E]'
                }`}
              >
                <LayoutList size={13} />
                Список
              </button>
              <button
                onClick={() => setViewMode('board')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[12px] font-semibold transition-all cursor-pointer ${
                  viewMode === 'board'
                    ? 'bg-white text-[#6355E8] shadow-2xs'
                    : 'text-[#73728A] hover:text-[#17162E]'
                }`}
              >
                <Columns3 size={13} />
                Доска
              </button>
            </div>

            <button
              onClick={() => onOpenNewTask()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[12.5px] font-semibold text-white bg-[#007AFF] hover:bg-[#0066D6] shadow-[0_6px_16px_-4px_rgba(0,122,255,0.45)] cursor-pointer"
            >
              <Plus size={14} strokeWidth={2.5} />
              Новая задача
            </button>
          </div>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-3.5 mb-3 border-b border-[#F1F1F8]">
          <div className="flex items-center gap-1.5 flex-wrap">
            <button
              onClick={() => setMemberFilter('all')}
              className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer ${
                memberFilter === 'all'
                  ? 'bg-[#1D194D] text-white'
                  : 'bg-[#F4F4FA] text-[#66657D] hover:bg-[#EAEAF5]'
              }`}
            >
              Вся команда
            </button>
            {TEAM_MEMBERS.map((m) => (
              <button
                key={m.id}
                onClick={() => setMemberFilter(m.id)}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer ${
                  memberFilter === m.id
                    ? 'bg-[#6355E8] text-white'
                    : 'bg-[#F4F4FA] text-[#66657D] hover:bg-[#EAEAF5]'
                }`}
              >
                {m.name}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-2">
            {viewMode === 'list' && (
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as 'active' | 'done' | 'all')}
                className="h-[30px] px-2.5 rounded-lg border border-[#E4E4F0] text-[12px] font-medium text-[#4A4964] bg-white focus:outline-none"
              >
                <option value="active">Активные</option>
                <option value="done">Выполненные</option>
                <option value="all">Все статусы</option>
              </select>
            )}

            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as 'all' | TaskPriority)}
              className="h-[30px] px-2.5 rounded-lg border border-[#E4E4F0] text-[12px] font-medium text-[#4A4964] bg-white focus:outline-none"
            >
              <option value="all">Любой приоритет</option>
              <option value="urgent">Срочный</option>
              <option value="high">Высокий</option>
              <option value="medium">Средний</option>
              <option value="low">Низкий</option>
            </select>
          </div>
        </div>

        {viewMode === 'list' ? (
          filteredTasks.length === 0 ? (
            <div className="py-10 text-center text-[13px] text-[#84839B]">
              По выбранным фильтрам задач нет.
            </div>
          ) : (
            <div className="divide-y divide-[#F2F2F8]">{filteredTasks.map(renderTaskRow)}</div>
          )
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-3.5 items-start">
            {kanbanCols.map((col) => (
              <div
                key={col.id}
                className="rounded-2xl bg-[#F8F8FD] border border-[#ECECF6] p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between px-1">
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: col.dot }}
                    />
                    <span className="text-[13px] font-semibold text-[#17162E]">{col.title}</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-white text-[#6F6E85] border border-[#EBEBF5]">
                    {col.items.length}
                  </span>
                </div>

                {col.items.length === 0 ? (
                  <div className="py-6 text-center text-[12px] text-[#9A99B0]">Пусто</div>
                ) : (
                  <div className="space-y-2">
                    {col.items.map((task) => {
                      const assignees = getTaskAssignees(task);
                      const proj = projects.find((p) => p.id === task.projectId);
                      const due = formatDueLabel(task.dueDate, task.dueTime);
                      const doneS = task.subtasks.filter((s) => s.done).length;
                      return (
                        <div
                          key={task.id}
                          className="p-3 rounded-xl bg-white border border-[#ECECF6] hover:border-[#CFC9FA] transition-all space-y-2 shadow-2xs"
                        >
                          <div
                            onClick={() => onSelectTask(task)}
                            className="cursor-pointer space-y-1.5"
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className={`text-[13px] font-semibold leading-snug ${
                                  task.status === 'done'
                                    ? 'line-through text-[#9A99B0]'
                                    : 'text-[#17162E]'
                                }`}
                              >
                                {task.title}
                              </span>
                              <span
                                className={`shrink-0 px-1.5 py-[1px] rounded-full text-[10px] font-semibold ${
                                  PRIORITY_META[task.priority].pillClass
                                }`}
                              >
                                {PRIORITY_META[task.priority].label}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[11px] text-[#7D7C94]">
                              <div className="flex items-center gap-1.5 min-w-0">
                                <AssigneeAvatarGroup memberIds={assignees} size={22} />
                                <span className="truncate">{proj?.name}</span>
                              </div>
                              <span
                                className={`font-semibold shrink-0 ${
                                  due.isOverdue && task.status !== 'done'
                                    ? 'text-[#E11D48]'
                                    : 'text-[#7D7C94]'
                                }`}
                              >
                                {due.text}
                              </span>
                            </div>

                            {task.subtasks.length > 0 && (
                              <div className="text-[10.5px] font-medium text-[#6355E8] flex items-center gap-1">
                                <ListChecks size={11} />
                                {doneS}/{task.subtasks.length} подзадач
                              </div>
                            )}
                          </div>

                          <div className="pt-2 border-t border-[#F4F4FA] flex items-center justify-between gap-1.5">
                            {col.id === 'todo' && (
                              <button
                                onClick={() => onUpdateTask({ ...task, status: 'in_progress' })}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#F3F0FF] hover:bg-[#6355E8] text-[#5B4CE2] hover:text-white transition-colors cursor-pointer"
                              >
                                В работу
                                <ArrowRight size={11} />
                              </button>
                            )}
                            {col.id === 'in_progress' && (
                              <button
                                onClick={() => onCompleteTask(task)}
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-[#ECFDF5] hover:bg-[#10B981] text-[#059669] hover:text-white transition-colors cursor-pointer"
                              >
                                <Check size={11} strokeWidth={2.8} />
                                Готово
                              </button>
                            )}
                            {col.id === 'done' && (
                              <button
                                onClick={() =>
                                  onUpdateTask({
                                    ...task,
                                    status: 'in_progress',
                                    completedAt: undefined,
                                  })
                                }
                                className="px-2 py-1 rounded-lg text-[11px] font-medium text-[#6F6E85] hover:bg-[#F4F4FA] cursor-pointer"
                              >
                                Вернуть
                              </button>
                            )}

                            <button
                              onClick={() => onDeleteTask(task.id)}
                              title="Удалить задачу"
                              className="w-6 h-6 rounded-lg text-[#A2A1B8] hover:text-[#E11D48] hover:bg-[#FFF1F2] flex items-center justify-center cursor-pointer ml-auto"
                            >
                              <Trash2 size={12} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
