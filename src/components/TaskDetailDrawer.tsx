import React, { useEffect, useState } from 'react';
import {
  X,
  Check,
  Plus,
  Trash2,
  Calendar,
  Flag,
  FolderKanban,
  ListChecks,
  CheckCircle2,
  ExternalLink,
} from 'lucide-react';
import {
  extractUrls,
  formatDueLabel,
  getTaskAssignees,
  MemberId,
  PRIORITY_META,
  ProjectItem,
  STATUS_META,
  TaskItem,
  TaskPriority,
  TaskStatus,
  TEAM_MEMBERS,
} from '../data/teamData';
import { PortraitAvatar } from './Avatars';

interface TaskDetailDrawerProps {
  task: TaskItem | null;
  projects: ProjectItem[];
  onClose: () => void;
  onUpdateTask: (updated: TaskItem) => void;
  onCompleteTask: (task: TaskItem) => void;
  onDeleteTask: (taskId: string) => void;
}

export function TaskDetailDrawer({
  task,
  projects,
  onClose,
  onUpdateTask,
  onCompleteTask,
  onDeleteTask,
}: TaskDetailDrawerProps) {
  const [newSubtask, setNewSubtask] = useState('');

  useEffect(() => {
    setNewSubtask('');
  }, [task?.id]);

  useEffect(() => {
    if (!task) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [task, onClose]);

  if (!task) return null;

  const doneCount = task.subtasks.filter((s) => s.done).length;
  const totalCount = task.subtasks.length;
  const progressPct = totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
  const dueInfo = formatDueLabel(task.dueDate, task.dueTime);

  const toggleSubtask = (subId: string) => {
    const nextSubs = task.subtasks.map((s) =>
      s.id === subId ? { ...s, done: !s.done } : s
    );
    const nextStatus: TaskStatus =
      task.status === 'todo' && nextSubs.some((s) => s.done)
        ? 'in_progress'
        : task.status;
    onUpdateTask({ ...task, subtasks: nextSubs, status: nextStatus });
  };

  const addSubtask = () => {
    const trimmed = newSubtask.trim();
    if (!trimmed) return;
    onUpdateTask({
      ...task,
      subtasks: [
        ...task.subtasks,
        {
          id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title: trimmed,
          done: false,
        },
      ],
    });
    setNewSubtask('');
  };

  const deleteSubtask = (subId: string) => {
    onUpdateTask({
      ...task,
      subtasks: task.subtasks.filter((s) => s.id !== subId),
    });
  };

  const statuses: TaskStatus[] = ['todo', 'in_progress', 'done'];
  const priorities: TaskPriority[] = ['urgent', 'high', 'medium', 'low'];
  const links = extractUrls(task.description);

  return (
    <div
      className="fixed inset-0 z-50 flex justify-end bg-[#17143B]/26 backdrop-blur-[2px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="ios-glass-sheet w-full max-w-[490px] h-full sm:h-[calc(100%-24px)] sm:my-3 sm:mr-3 sm:rounded-[26px] flex flex-col animate-fade-slide-up overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-[#EFEFF8] flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span
              className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                STATUS_META[task.status].pillClass
              }`}
            >
              {STATUS_META[task.status].label}
            </span>
            <span
              className={`text-[11.5px] font-semibold ${
                dueInfo.isOverdue && task.status !== 'done'
                  ? 'text-[#E11D48]'
                  : dueInfo.isToday
                  ? 'text-[#6355E8]'
                  : 'text-[#83829A]'
              }`}
            >
              {dueInfo.text}
            </span>
          </div>

          <button
            onClick={onClose}
            className="w-7 h-7 rounded-lg hover:bg-[#F4F4FA] flex items-center justify-center text-[#7B7A94] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          {/* Editable Title + Description */}
          <div className="space-y-2">
            <input
              type="text"
              value={task.title}
              onChange={(e) => onUpdateTask({ ...task, title: e.target.value })}
              className="w-full text-[17px] font-semibold text-[#17162E] leading-snug bg-transparent border border-transparent hover:border-[#EAEAF4] focus:border-[#6355E8] focus:bg-[#FDFCFF] rounded-lg px-2 py-1 -mx-2 focus:outline-none transition-colors"
            />
            <textarea
              rows={3}
              value={task.description}
              onChange={(e) => onUpdateTask({ ...task, description: e.target.value })}
              placeholder="Описание или ссылки на Figma / Google Docs / Telegram..."
              className="w-full text-[12.5px] leading-relaxed text-[#575672] bg-transparent border border-transparent hover:border-[#EAEAF4] focus:border-[#6355E8] focus:bg-[#FDFCFF] rounded-lg px-2 py-1.5 -mx-2 focus:outline-none resize-none transition-colors"
            />
            {links.length > 0 && (
              <div className="flex items-center gap-1.5 flex-wrap pt-0.5">
                {links.map((url) => {
                  let host = url;
                  try {
                    host = new URL(url).hostname.replace(/^www\./, '');
                  } catch {
                    // keep raw
                  }
                  return (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#F3F0FF] hover:bg-[#E7E2FF] text-[#5345D8] text-[11.5px] font-semibold transition-colors"
                    >
                      <ExternalLink size={11} />
                      <span>{host}</span>
                    </a>
                  );
                })}
              </div>
            )}
          </div>

          {/* Multi-Assignees (Оля / Алина / Витя) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8C8BA3]">
                Исполнители
              </span>
              <span className="text-[10.5px] text-[#8A89A2]">можно выбрать 2+</span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {TEAM_MEMBERS.map((m) => {
                const currentIds = getTaskAssignees(task);
                const active = currentIds.includes(m.id);
                const toggleMember = () => {
                  const nextIds: MemberId[] = active
                    ? currentIds.length > 1
                      ? currentIds.filter((id) => id !== m.id)
                      : currentIds
                    : [...currentIds, m.id];
                  onUpdateTask({
                    ...task,
                    assigneeId: nextIds[0],
                    assigneeIds: nextIds,
                  });
                };
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={toggleMember}
                    className={`relative flex items-center gap-2 px-2.5 py-2 rounded-xl border transition-all cursor-pointer ${
                      active
                        ? 'border-[#6355E8] bg-[#F5F3FF] text-[#17162E]'
                        : 'border-[#EAEAF4] bg-white hover:bg-[#FAF9FE] text-[#5B5A73]'
                    }`}
                  >
                    <PortraitAvatar person={m.avatarKey} size={24} />
                    <span className="text-[12.5px] font-semibold truncate">{m.name}</span>
                    {active && (
                      <span className="ml-auto w-4 h-4 rounded-full bg-[#6355E8] text-white flex items-center justify-center shrink-0">
                        <Check size={10} strokeWidth={3} />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Status row (3 lean stages) */}
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#8C8BA3] mb-2">
              Статус
            </div>
            <div className="grid grid-cols-3 gap-2">
              {statuses.map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => {
                    if (st === 'done' && task.status !== 'done') {
                      onCompleteTask(task);
                      onClose();
                    } else {
                      onUpdateTask({ ...task, status: st });
                    }
                  }}
                  className={`py-1.5 px-2 rounded-lg text-[11.5px] font-semibold border transition-all cursor-pointer ${
                    task.status === st
                      ? 'border-[#6355E8] bg-[#F3F0FF] text-[#5345D8]'
                      : 'border-[#EAEAF4] bg-white text-[#66657D] hover:bg-[#FAF9FE]'
                  }`}
                >
                  {STATUS_META[st].label}
                </button>
              ))}
            </div>
          </div>

          {/* Project, Priority, Deadline */}
          <div className="grid grid-cols-2 gap-3 p-3.5 rounded-xl bg-[#FAFAFE] border border-[#EFEFF8]">
            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-[#7C7B93] mb-1">
                <FolderKanban size={12} />
                Проект
              </label>
              <select
                value={task.projectId}
                onChange={(e) => onUpdateTask({ ...task, projectId: e.target.value })}
                className="w-full h-[34px] rounded-lg border border-[#E2E2F0] bg-white px-2.5 text-[12.5px] font-medium text-[#17162E] focus:outline-none focus:border-[#6355E8]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-[#7C7B93] mb-1">
                <Flag size={12} />
                Приоритет
              </label>
              <select
                value={task.priority}
                onChange={(e) =>
                  onUpdateTask({ ...task, priority: e.target.value as TaskPriority })
                }
                className="w-full h-[34px] rounded-lg border border-[#E2E2F0] bg-white px-2.5 text-[12.5px] font-medium text-[#17162E] focus:outline-none focus:border-[#6355E8]"
              >
                {priorities.map((pr) => (
                  <option key={pr} value={pr}>
                    {PRIORITY_META[pr].label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1 text-[11px] font-semibold text-[#7C7B93] mb-1">
                <Calendar size={12} />
                Дата срока
              </label>
              <input
                type="date"
                value={task.dueDate}
                onChange={(e) => onUpdateTask({ ...task, dueDate: e.target.value })}
                className="w-full h-[34px] rounded-lg border border-[#E2E2F0] bg-white px-2.5 text-[12.5px] font-medium text-[#17162E] focus:outline-none focus:border-[#6355E8]"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-[#7C7B93] mb-1">
                Время срока
              </label>
              <input
                type="time"
                value={task.dueTime ?? ''}
                onChange={(e) =>
                  onUpdateTask({ ...task, dueTime: e.target.value || undefined })
                }
                className="w-full h-[34px] rounded-lg border border-[#E2E2F0] bg-white px-2.5 text-[12.5px] font-medium text-[#17162E] focus:outline-none focus:border-[#6355E8]"
              />
            </div>
          </div>

          {/* SUBTASKS CHECKLIST */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-1.5 text-[12px] font-semibold text-[#17162E]">
                <ListChecks size={14} className="text-[#6355E8]" />
                Подзадачи
                <span className="text-[#83829A] font-medium">
                  ({doneCount}/{totalCount})
                </span>
              </div>
              {totalCount > 0 && (
                <span className="text-[11.5px] font-semibold text-[#6355E8] tabular-nums">
                  {progressPct}%
                </span>
              )}
            </div>

            {totalCount > 0 && (
              <div className="w-full h-1.5 rounded-full bg-[#EFEFF8] overflow-hidden mb-3">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#6355E8] to-[#8376F8] transition-all duration-300"
                  style={{ width: `${progressPct}%` }}
                />
              </div>
            )}

            <div className="space-y-1.5">
              {task.subtasks.map((st) => (
                <div
                  key={st.id}
                  className="group flex items-center justify-between gap-2.5 px-3 py-2 rounded-xl border border-[#EFEFF8] hover:border-[#DCD8FA] bg-white transition-colors"
                >
                  <button
                    type="button"
                    onClick={() => toggleSubtask(st.id)}
                    className="flex items-center gap-2.5 flex-1 min-w-0 text-left cursor-pointer"
                  >
                    <span
                      className={`w-[18px] h-[18px] rounded-[6px] flex items-center justify-center shrink-0 transition-all ${
                        st.done
                          ? 'bg-[#10B981] text-white'
                          : 'border border-[#CFCFE2] bg-white group-hover:border-[#6355E8]'
                      }`}
                    >
                      {st.done && <Check size={12} strokeWidth={3} />}
                    </span>
                    <span
                      className={`text-[13px] leading-snug truncate ${
                        st.done ? 'line-through text-[#9A99B0]' : 'text-[#17162E] font-medium'
                      }`}
                    >
                      {st.title}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => deleteSubtask(st.id)}
                    title="Удалить подзадачу"
                    className="opacity-0 group-hover:opacity-100 text-[#9A99B0] hover:text-[#E11D48] transition-all cursor-pointer shrink-0"
                  >
                    <Trash2 size={13} />
                  </button>
                </div>
              ))}
            </div>

            {/* Add subtask inline */}
            <div className="mt-2.5 flex items-center gap-2">
              <input
                type="text"
                value={newSubtask}
                onChange={(e) => setNewSubtask(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    addSubtask();
                  }
                }}
                placeholder="+ Добавить подзадачу и нажать Enter..."
                className="flex-1 h-[36px] rounded-xl border border-[#E2E2F0] px-3 text-[12.5px] text-[#17162E] placeholder:text-[#9A99B0] focus:outline-none focus:border-[#6355E8]"
              />
              <button
                type="button"
                onClick={addSubtask}
                className="h-[36px] px-3 rounded-xl bg-[#F3F0FF] hover:bg-[#E7E2FF] text-[#5A4CE0] text-[12px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus size={14} />
                Добавить
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 border-t border-[#EFEFF8] bg-[#FAFAFD] flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onDeleteTask(task.id);
              onClose();
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-[12px] font-semibold text-[#B91C1C] hover:bg-[#FEE2E2] transition-colors cursor-pointer"
          >
            <Trash2 size={13} />
            Удалить
          </button>

          {task.status !== 'done' ? (
            <button
              type="button"
              onClick={() => {
                onCompleteTask(task);
                onClose();
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-[13px] font-semibold text-white bg-[#007AFF] hover:bg-[#0066D6] shadow-[0_6px_16px_-4px_rgba(0,122,255,0.45)] transition-all cursor-pointer"
            >
              <CheckCircle2 size={14} />
              Отметить выполненной
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onUpdateTask({ ...task, status: 'in_progress', completedAt: undefined })}
              className="px-4 py-2 rounded-full text-[13px] font-semibold text-[#007AFF] bg-[#007AFF]/12 hover:bg-[#007AFF]/18 transition-colors cursor-pointer"
            >
              Вернуть в работу
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
