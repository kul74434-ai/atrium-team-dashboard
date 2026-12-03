import React, { useEffect, useRef, useState } from 'react';
import { X, Plus, Trash2, Calendar, Flag, FolderKanban, ListChecks, Check } from 'lucide-react';
import {
  getLocalDateStr,
  MemberId,
  PRIORITY_META,
  ProjectItem,
  Subtask,
  TaskItem,
  TaskPriority,
  TEAM_MEMBERS,
} from '../data/teamData';
import { PortraitAvatar } from './Avatars';

interface CreateTaskModalProps {
  open: boolean;
  projects: ProjectItem[];
  defaultProjectId?: string;
  defaultAssigneeId?: MemberId;
  onClose: () => void;
  onCreate: (task: TaskItem) => void;
}

export function CreateTaskModal({
  open,
  projects,
  defaultProjectId,
  defaultAssigneeId,
  onClose,
  onCreate,
}: CreateTaskModalProps) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [assigneeIds, setAssigneeIds] = useState<MemberId[]>([defaultAssigneeId ?? 'olya']);
  const [projectId, setProjectId] = useState<string>(defaultProjectId ?? projects[0]?.id ?? 'proj-web');
  const [priority, setPriority] = useState<TaskPriority>('high');
  const [dueDate, setDueDate] = useState<string>(getLocalDateStr(0));
  const [dueTime, setDueTime] = useState<string>('18:00');
  const [subtasks, setSubtasks] = useState<Subtask[]>([]);
  const [subtaskDraft, setSubtaskDraft] = useState('');
  const titleRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTitle('');
      setDescription('');
      setAssigneeIds([defaultAssigneeId ?? 'olya']);
      setProjectId(defaultProjectId ?? projects[0]?.id ?? 'proj-web');
      setPriority('high');
      setDueDate(getLocalDateStr(0));
      setDueTime('18:00');
      setSubtasks([]);
      setSubtaskDraft('');
      setTimeout(() => titleRef.current?.focus(), 40);
    }
  }, [open, defaultProjectId, defaultAssigneeId, projects]);

  const toggleAssignee = (id: MemberId) => {
    setAssigneeIds((prev) => {
      if (prev.includes(id)) {
        return prev.length > 1 ? prev.filter((item) => item !== id) : prev;
      }
      return [...prev, id];
    });
  };

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleAddSubtask = () => {
    const trimmed = subtaskDraft.trim();
    if (!trimmed) return;
    setSubtasks((prev) => [
      ...prev,
      { id: `st-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`, title: trimmed, done: false },
    ]);
    setSubtaskDraft('');
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    if (!trimmedTitle) return;

    const finalSubtasks = subtaskDraft.trim()
      ? [
          ...subtasks,
          { id: `st-${Date.now()}`, title: subtaskDraft.trim(), done: false },
        ]
      : subtasks;

    const newTask: TaskItem = {
      id: `task-${Date.now()}`,
      title: trimmedTitle,
      description: description.trim(),
      projectId,
      assigneeId: assigneeIds[0] ?? 'olya',
      assigneeIds,
      priority,
      status: 'todo',
      dueDate,
      dueTime: dueTime || undefined,
      createdAt: new Date().toISOString(),
      subtasks: finalSubtasks,
    };

    onCreate(newTask);
    onClose();
  };

  const priorities: TaskPriority[] = ['urgent', 'high', 'medium', 'low'];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center sm:p-4 bg-[#17143B]/32 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        role="dialog"
        aria-modal="true"
        aria-label="Новая задача"
        onSubmit={handleSubmit}
        className="animate-modal-in w-full max-w-[560px] bg-white rounded-t-2xl sm:rounded-2xl shadow-[0_24px_70px_-15px_rgba(24,18,74,0.36)] border border-[#E7E6F4] overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Header */}
        <div className="px-5 py-4 border-b border-[#EFEFF8] flex items-center justify-between">
          <div>
            <h2 className="text-[15.5px] font-semibold text-[#17162E]">Новая задача</h2>
            <p className="text-[11.5px] text-[#83829A] mt-0.5">
              Назначьте исполнителя, срок, приоритет и разбейте на подзадачи
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg hover:bg-[#F4F4FA] flex items-center justify-center text-[#7B7A94] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 overflow-y-auto">
          {/* Title & Description */}
          <div className="space-y-2.5">
            <input
              ref={titleRef}
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Что нужно сделать? Например: Подготовить презентацию для клиента"
              className="w-full rounded-xl border border-[#E2E2F0] px-3.5 py-2.5 text-[14px] font-medium text-[#17162E] placeholder:text-[#9A99B0] focus:outline-none focus:border-[#6355E8] focus:ring-2 focus:ring-[#6355E8]/15"
            />
            <textarea
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Контекст, ссылки или критерии готовности (необязательно)"
              className="w-full rounded-xl border border-[#E2E2F0] px-3.5 py-2 text-[12.5px] text-[#353450] placeholder:text-[#9A99B0] focus:outline-none focus:border-[#6355E8] focus:ring-2 focus:ring-[#6355E8]/15 resize-none"
            />
          </div>

          {/* Multi-assignee selector (Оля, Алина, Витя) */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <label className="text-[11.5px] font-semibold text-[#66657D]">
                Исполнители
              </label>
              <span className="text-[10.5px] text-[#8A89A2]">
                Можно выбрать 2+ ({assigneeIds.length} выбр.)
              </span>
            </div>
            <div className="grid grid-cols-3 gap-2">
              {TEAM_MEMBERS.map((member) => {
                const selected = assigneeIds.includes(member.id);
                return (
                  <button
                    key={member.id}
                    type="button"
                    onClick={() => toggleAssignee(member.id)}
                    className={`relative flex flex-col sm:flex-row items-center gap-1.5 sm:gap-2.5 px-2 sm:px-3 py-2 rounded-xl border text-center sm:text-left transition-all cursor-pointer ${
                      selected
                        ? 'border-[#6355E8] bg-[#F5F3FF] shadow-[0_0_0_2px_rgba(99,85,232,0.12)]'
                        : 'border-[#E6E6F2] bg-white hover:bg-[#FAF9FE]'
                    }`}
                  >
                    {selected && (
                      <span className="absolute top-1.5 right-1.5 w-4 h-4 rounded-full bg-[#6355E8] text-white flex items-center justify-center">
                        <Check size={10} strokeWidth={3} />
                      </span>
                    )}
                    <PortraitAvatar person={member.avatarKey} size={28} />
                    <div className="min-w-0 w-full pr-2">
                      <div className="text-[12.5px] sm:text-[13px] font-semibold text-[#17162E] leading-tight truncate">
                        {member.name}
                      </div>
                      <div className="hidden sm:block text-[10px] text-[#83829A] truncate">
                        {member.role}
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Project & Priority */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#66657D] mb-1.5">
                <FolderKanban size={13} />
                Проект
              </label>
              <select
                value={projectId}
                onChange={(e) => setProjectId(e.target.value)}
                className="w-full h-[38px] rounded-xl border border-[#E2E2F0] px-3 text-[13px] font-medium text-[#17162E] bg-white focus:outline-none focus:border-[#6355E8]"
              >
                {projects.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#66657D] mb-1.5">
                <Flag size={13} />
                Приоритет
              </label>
              <div className="grid grid-cols-2 gap-1.5">
                {priorities.map((pr) => {
                  const meta = PRIORITY_META[pr];
                  const active = priority === pr;
                  return (
                    <button
                      key={pr}
                      type="button"
                      onClick={() => setPriority(pr)}
                      className={`h-[34px] px-2.5 rounded-lg text-[11.5px] font-semibold border flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                        active
                          ? 'border-[#6355E8] bg-[#F5F3FF] text-[#4F42D6]'
                          : 'border-[#E6E6F2] bg-white text-[#5B5A73] hover:bg-[#FAF9FE]'
                      }`}
                    >
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: meta.dotColor }}
                      />
                      {meta.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Deadline + Quick Presets */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#66657D]">
                <Calendar size={13} />
                Срок выполнения
              </label>
              <div className="flex items-center gap-1.5">
                {[
                  { label: 'Сегодня', offset: 0 },
                  { label: 'Завтра', offset: 1 },
                  { label: '+3 дня', offset: 3 },
                ].map((preset) => {
                  const targetDate = getLocalDateStr(preset.offset);
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => setDueDate(targetDate)}
                      className={`px-2 py-0.5 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                        dueDate === targetDate
                          ? 'bg-[#6355E8] text-white'
                          : 'bg-[#F4F4FA] text-[#66657D] hover:bg-[#EAE8FB]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                className="h-[38px] rounded-xl border border-[#E2E2F0] px-3 text-[13px] font-medium text-[#17162E] focus:outline-none focus:border-[#6355E8]"
              />
              <input
                type="time"
                value={dueTime}
                onChange={(e) => setDueTime(e.target.value)}
                className="h-[38px] rounded-xl border border-[#E2E2F0] px-3 text-[13px] font-medium text-[#17162E] focus:outline-none focus:border-[#6355E8]"
              />
            </div>
          </div>

          {/* Subtasks builder */}
          <div>
            <label className="flex items-center gap-1.5 text-[11.5px] font-semibold text-[#66657D] mb-1.5">
              <ListChecks size={13} />
              Подзадачи ({subtasks.length})
            </label>

            {subtasks.length > 0 && (
              <div className="mb-2 space-y-1.5">
                {subtasks.map((st, idx) => (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-2 px-3 py-1.5 rounded-lg bg-[#FAF9FE] border border-[#EFEFF8] text-[12.5px] text-[#282742]"
                  >
                    <span className="truncate">
                      <span className="text-[#9A99B0] mr-1.5">{idx + 1}.</span>
                      {st.title}
                    </span>
                    <button
                      type="button"
                      onClick={() => setSubtasks((prev) => prev.filter((item) => item.id !== st.id))}
                      className="text-[#9A99B0] hover:text-[#E11D48] cursor-pointer shrink-0"
                    >
                      <Trash2 size={13} />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={subtaskDraft}
                onChange={(e) => setSubtaskDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddSubtask();
                  }
                }}
                placeholder="Добавить шаг и нажать Enter..."
                className="flex-1 h-[36px] rounded-xl border border-[#E2E2F0] px-3 text-[12.5px] text-[#17162E] placeholder:text-[#9A99B0] focus:outline-none focus:border-[#6355E8]"
              />
              <button
                type="button"
                onClick={handleAddSubtask}
                className="h-[36px] px-3 rounded-xl bg-[#F3F0FF] hover:bg-[#E7E2FF] text-[#5A4CE0] text-[12px] font-semibold flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Plus size={14} />
                Шаг
              </button>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-[#FAFAFD] border-t border-[#EFEFF8] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-[12.5px] font-semibold text-[#5B5A73] bg-white border border-[#E2E2F0] hover:bg-[#F5F5FA] transition-colors cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={!title.trim()}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-[12.5px] font-semibold text-white bg-[#6355E8] hover:bg-[#5345D8] disabled:opacity-45 shadow-[0_4px_14px_rgba(99,85,232,0.3)] transition-all cursor-pointer"
          >
            <Plus size={14} strokeWidth={2.5} />
            Поставить задачу
          </button>
        </div>
      </form>
    </div>
  );
}

/* Compact Modal for adding a new Project */
const PROJECT_COLORS = ['#6355E8', '#10B981', '#F59E0B', '#EC4899', '#0EA5E9', '#8B5CF6'];

export function CreateProjectModal({
  open,
  onClose,
  onCreate,
}: {
  open: boolean;
  onClose: () => void;
  onCreate: (project: ProjectItem) => void;
}) {
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [color, setColor] = useState(PROJECT_COLORS[0]);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setName('');
      setDescription('');
      setColor(PROJECT_COLORS[Math.floor(Math.random() * PROJECT_COLORS.length)]);
      setTimeout(() => inputRef.current?.focus(), 40);
    }
  }, [open]);

  if (!open) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onCreate({
      id: `proj-${Date.now()}`,
      name: name.trim(),
      description: description.trim() || 'Командный проект',
      color,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#17143B]/32 backdrop-blur-[3px]"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form
        onSubmit={handleSubmit}
        className="animate-modal-in w-full max-w-[420px] bg-white rounded-2xl shadow-2xl border border-[#E7E6F4] overflow-hidden"
      >
        <div className="px-5 py-4 border-b border-[#EFEFF8] flex items-center justify-between">
          <h3 className="text-[15px] font-semibold text-[#17162E]">Новый проект</h3>
          <button
            type="button"
            onClick={onClose}
            className="w-7 h-7 rounded-lg hover:bg-[#F4F4FA] flex items-center justify-center text-[#7B7A94] cursor-pointer"
          >
            <X size={16} />
          </button>
        </div>

        <div className="p-5 space-y-3.5">
          <div>
            <label className="block text-[11.5px] font-semibold text-[#66657D] mb-1.5">
              Название проекта
            </label>
            <input
              ref={inputRef}
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Например: Мобильное приложение"
              className="w-full rounded-xl border border-[#E2E2F0] px-3.5 py-2 text-[13.5px] text-[#17162E] focus:outline-none focus:border-[#6355E8]"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-semibold text-[#66657D] mb-1.5">
              Описание
            </label>
            <input
              type="text"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Коротко о цели проекта"
              className="w-full rounded-xl border border-[#E2E2F0] px-3.5 py-2 text-[13px] text-[#17162E] focus:outline-none focus:border-[#6355E8]"
            />
          </div>

          <div>
            <label className="block text-[11.5px] font-semibold text-[#66657D] mb-2">
              Цвет метки
            </label>
            <div className="flex items-center gap-2.5">
              {PROJECT_COLORS.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setColor(c)}
                  className={`w-7 h-7 rounded-full transition-transform cursor-pointer ${
                    color === c ? 'scale-110 ring-2 ring-offset-2 ring-[#6355E8]' : ''
                  }`}
                  style={{ backgroundColor: c }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="px-5 py-3.5 bg-[#FAFAFD] border-t border-[#EFEFF8] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-2 rounded-xl text-[12.5px] font-semibold text-[#5B5A73] bg-white border border-[#E2E2F0] hover:bg-[#F5F5FA] cursor-pointer"
          >
            Отмена
          </button>
          <button
            type="submit"
            disabled={!name.trim()}
            className="px-4 py-2 rounded-xl text-[12.5px] font-semibold text-white bg-[#6355E8] hover:bg-[#5345D8] disabled:opacity-45 cursor-pointer"
          >
            Создать проект
          </button>
        </div>
      </form>
    </div>
  );
}
