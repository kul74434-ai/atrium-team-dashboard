import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Sparkles,
  Search,
  Plus,
  FolderKanban,
  ArrowUpDown,
  CornerDownLeft,
  Clock,
} from 'lucide-react';
import {
  formatAssigneeNames,
  formatDueLabel,
  getLocalDateStr,
  getTaskAssignees,
  NavSection,
  PRIORITY_META,
  ProjectItem,
  TaskItem,
  TEAM_MEMBERS,
} from '../data/teamData';
import { AssigneeAvatarGroup, PortraitAvatar } from './Avatars';

interface CommandPaletteProps {
  open: boolean;
  tasks: TaskItem[];
  projects: ProjectItem[];
  onClose: () => void;
  onSelectTask: (task: TaskItem) => void;
  onOpenNewTask: () => void;
  onOpenNewProject: () => void;
  onNavigate: (section: NavSection) => void;
}

export function CommandPalette({
  open,
  tasks,
  projects,
  onClose,
  onSelectTask,
  onOpenNewTask,
  onOpenNewProject,
  onNavigate,
}: CommandPaletteProps) {
  const [query, setQuery] = useState('');
  const [selectedIdx, setSelectedIdx] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 30);
    } else {
      setQuery('');
      setSelectedIdx(0);
    }
  }, [open]);

  const todayStr = getLocalDateStr(0);

  // Live smart summary when user asks about deadlines or team workload
  const isUrgentQuery = /сроч|гор|просроч|срок|дедлайн/i.test(query);
  const isLoadQuery = /загруз|перегруз|кто|оля|алина|витя/i.test(query);
  const showInsight = query.trim().length >= 4 && (isUrgentQuery || isLoadQuery);

  const urgentTasks = useMemo(
    () =>
      tasks
        .filter(
          (t) =>
            t.status !== 'done' &&
            (t.dueDate <= todayStr || t.priority === 'urgent')
        )
        .slice(0, 3),
    [tasks, todayStr]
  );

  const matchingTasks = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return tasks.filter((t) => t.status !== 'done').slice(0, 3);
    return tasks
      .filter((t) => {
        const assigneeText = formatAssigneeNames(getTaskAssignees(t)).toLowerCase();
        const proj = projects.find((p) => p.id === t.projectId)?.name.toLowerCase() ?? '';
        const subMatch = t.subtasks.some((s) => s.title.toLowerCase().includes(q));
        return (
          t.title.toLowerCase().includes(q) ||
          assigneeText.includes(q) ||
          proj.includes(q) ||
          subMatch
        );
      })
      .slice(0, 5);
  }, [query, tasks, projects]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setSelectedIdx((prev) => (prev + 1) % Math.max(1, matchingTasks.length + 2));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setSelectedIdx(
          (prev) => (prev - 1 + Math.max(1, matchingTasks.length + 2)) % Math.max(1, matchingTasks.length + 2)
        );
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose, matchingTasks.length]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[5vh] sm:pt-[10vh] px-3 sm:px-4 bg-[#17143B]/28 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="animate-modal-in w-full max-w-[600px] max-h-[84vh] flex flex-col bg-white rounded-2xl shadow-[0_24px_70px_-15px_rgba(24,18,74,0.34)] border border-[#E7E6F4] overflow-hidden">
        {/* Search Input */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-[#EFEFF8]">
          <div className="w-7 h-7 rounded-lg bg-[#F2F0FF] text-[#6355E8] flex items-center justify-center shrink-0">
            <Sparkles size={15} />
          </div>
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Найти задачу, подзадачу, проект или спросить о загрузке..."
            className="flex-1 text-[14px] text-[#17162E] placeholder:text-[#9A99B0] focus:outline-none bg-transparent"
          />
          {query && (
            <button
              onClick={() => setQuery('')}
              className="text-[11px] font-medium text-[#8C8BA3] hover:text-[#17162E] px-1.5 py-0.5 cursor-pointer"
            >
              Очистить
            </button>
          )}
          <kbd className="px-1.5 py-0.5 text-[10px] font-semibold text-[#8A89A2] bg-[#F5F5FA] border border-[#E5E5F0] rounded-md">
            ESC
          </kbd>
        </div>

        {/* Quick prompts */}
        {!query && (
          <div className="px-4 py-2.5 bg-[#FAF9FE] border-b border-[#EFEFF8] flex items-center gap-2 flex-wrap">
            <span className="text-[11px] font-medium text-[#8A89A2]">Быстрые запросы:</span>
            {['Какие задачи горят по срокам?', 'Кто сейчас загружен?'].map((prompt) => (
              <button
                key={prompt}
                onClick={() => setQuery(prompt)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-medium bg-white border border-[#E4E1FA] text-[#5648DF] hover:bg-[#F3F0FF] transition-colors cursor-pointer"
              >
                <Sparkles size={11} />
                {prompt}
              </button>
            ))}
          </div>
        )}

        {/* Live Smart Answer Block */}
        {showInsight && (
          <div className="px-4 py-3.5 border-b border-[#EFEFF8] bg-[#FDFCFF] animate-fade-slide-up">
            <div className="flex items-center gap-1.5 text-[10px] font-bold tracking-[0.08em] text-[#6355E8]">
              <Sparkles size={12} />
              СВОДКА ПО КОМАНДЕ
            </div>

            {isUrgentQuery ? (
              <div className="mt-2 space-y-2">
                <p className="text-[13px] text-[#25243D]">
                  Сейчас требуют внимания <strong>{urgentTasks.length}</strong>{' '}
                  {urgentTasks.length === 1 ? 'задача' : 'задачи'} со сроком сегодня или просрочкой:
                </p>
                {urgentTasks.map((task) => {
                  const assignees = getTaskAssignees(task);
                  const due = formatDueLabel(task.dueDate, task.dueTime);
                  return (
                    <button
                      key={task.id}
                      onClick={() => {
                        onClose();
                        onSelectTask(task);
                      }}
                      className="w-full text-left flex items-center justify-between gap-3 p-2.5 rounded-xl bg-white border border-[#ECECF6] hover:border-[#CFC9FA] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <AssigneeAvatarGroup memberIds={assignees} size={28} />
                        <div className="min-w-0">
                          <div className="text-[12.5px] font-semibold text-[#17162E] truncate">
                            {task.title}
                          </div>
                          <div className="text-[11px] text-[#7D7C94]">
                            {formatAssigneeNames(assignees)} · подзадач{' '}
                            {task.subtasks.filter((s) => s.done).length}/{task.subtasks.length}
                          </div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10.5px] font-semibold ${
                          due.isOverdue
                            ? 'bg-[#FFE4E6] text-[#BE123C]'
                            : 'bg-[#FEF3C7] text-[#B45309]'
                        }`}
                      >
                        {due.text}
                      </span>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="mt-2 grid grid-cols-3 gap-2">
                {TEAM_MEMBERS.map((m) => {
                  const active = tasks.filter(
                    (t) => getTaskAssignees(t).includes(m.id) && t.status !== 'done'
                  );
                  const urgent = active.filter(
                    (t) => t.priority === 'urgent' || t.dueDate < todayStr
                  ).length;
                  return (
                    <button
                      key={m.id}
                      onClick={() => {
                        onClose();
                        onNavigate('team');
                      }}
                      className="text-left p-2.5 rounded-xl bg-white border border-[#ECECF6] hover:border-[#CFC9FA] transition-colors cursor-pointer"
                    >
                      <div className="flex items-center gap-2">
                        <PortraitAvatar person={m.avatarKey} size={24} />
                        <span className="text-[12.5px] font-semibold text-[#17162E]">{m.name}</span>
                      </div>
                      <div className="mt-1.5 text-[11.5px] text-[#66657D]">
                        Активных: <strong className="text-[#17162E]">{active.length}</strong>
                      </div>
                      {urgent > 0 && (
                        <div className="text-[10.5px] font-semibold text-[#E11D48]">
                          Срочных: {urgent}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* Matching Tasks & Quick Actions */}
        <div className="px-3 py-3 space-y-3">
          <div>
            <div className="px-2 mb-1.5 text-[10px] font-semibold tracking-[0.08em] text-[#9594AB]">
              ЗАДАЧИ
            </div>
            {matchingTasks.length === 0 ? (
              <div className="px-2 py-2 text-[12.5px] text-[#8B8AA2]">Ничего не найдено</div>
            ) : (
              <div className="space-y-0.5">
                {matchingTasks.map((task, idx) => {
                  const assigneeNames = formatAssigneeNames(getTaskAssignees(task));
                  const due = formatDueLabel(task.dueDate, task.dueTime);
                  return (
                    <button
                      key={task.id}
                      onMouseEnter={() => setSelectedIdx(idx)}
                      onClick={() => {
                        onClose();
                        onSelectTask(task);
                      }}
                      className={`w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-left transition-colors cursor-pointer ${
                        idx === selectedIdx
                          ? 'bg-[#F5F4FD] text-[#17162E]'
                          : 'text-[#313049] hover:bg-[#F8F8FC]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Search size={13} className="text-[#8A89A2] shrink-0" />
                        <span className="text-[13px] font-medium truncate">{task.title}</span>
                      </span>
                      <span className="flex items-center gap-2 shrink-0">
                        <span className="text-[11px] font-medium text-[#7D7C94]">
                          {assigneeNames}
                        </span>
                        <span
                          className={`px-1.5 py-0.5 rounded-md text-[10px] font-semibold ${
                            PRIORITY_META[task.priority].pillClass
                          }`}
                        >
                          {due.text}
                        </span>
                      </span>
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <div className="border-t border-[#F2F2F8] pt-2.5">
            <div className="px-2 mb-1.5 text-[10px] font-semibold tracking-[0.08em] text-[#9594AB]">
              БЫСТРЫЕ ДЕЙСТВИЯ
            </div>
            <div className="space-y-0.5">
              <button
                onClick={() => {
                  onClose();
                  onOpenNewTask();
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left text-[#313049] hover:bg-[#F5F4FD] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <Plus size={14} className="text-[#6355E8]" />
                  <span className="text-[13px] font-medium">Поставить новую задачу</span>
                </span>
                <span className="text-[11px] font-medium text-[#8E8DA6] px-2 py-0.5 rounded-md bg-[#F4F4FA]">
                  Действие
                </span>
              </button>

              <button
                onClick={() => {
                  onClose();
                  onOpenNewProject();
                }}
                className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl text-left text-[#313049] hover:bg-[#F5F4FD] transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-2.5">
                  <FolderKanban size={14} className="text-[#6355E8]" />
                  <span className="text-[13px] font-medium">Создать новый проект</span>
                </span>
                <span className="text-[11px] font-medium text-[#8E8DA6] px-2 py-0.5 rounded-md bg-[#F4F4FA]">
                  Проект
                </span>
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-4 py-2.5 bg-[#FAFAFD] border-t border-[#EFEFF8] flex items-center justify-between text-[11px] text-[#8A89A2]">
          <div className="flex items-center gap-3.5">
            <span className="inline-flex items-center gap-1">
              <ArrowUpDown size={11} />
              Выбор
            </span>
            <span className="inline-flex items-center gap-1">
              <CornerDownLeft size={11} />
              Открыть
            </span>
          </div>
          <span className="inline-flex items-center gap-1 text-[#9695AC]">
            <Clock size={11} />
            Поиск по задачам и подзадачам
          </span>
        </div>
      </div>
    </div>
  );
}
