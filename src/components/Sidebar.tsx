import React, { useEffect } from 'react';
import {
  Sun,
  ListTodo,
  CheckCircle2,
  Users,
  BarChart3,
  Settings,
  Plus,
  X,
} from 'lucide-react';
import {
  NavSection,
  ProjectItem,
  TaskItem,
  TEAM_MEMBERS,
} from '../data/teamData';
import { AtriumLogoMark, PortraitAvatar } from './Avatars';

interface SidebarProps {
  activeSection: NavSection;
  activeProjectId: string | null;
  tasks: TaskItem[];
  projects: ProjectItem[];
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onSelectSection: (section: NavSection) => void;
  onSelectProject: (projectId: string) => void;
  onOpenNewProject: () => void;
}

export function Sidebar({
  activeSection,
  activeProjectId,
  tasks,
  projects,
  mobileOpen,
  onCloseMobile,
  onSelectSection,
  onSelectProject,
  onOpenNewProject,
}: SidebarProps) {
  const activeTasksCount = tasks.filter((t) => t.status !== 'done').length;
  const reviewCount = tasks.filter((t) => t.status === 'review').length;

  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCloseMobile();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mobileOpen, onCloseMobile]);

  const primaryNav: {
    id: NavSection;
    label: string;
    Icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
    badge?: number;
  }[] = [
    { id: 'today', label: 'Сегодня', Icon: Sun },
    { id: 'tasks', label: 'Все задачи', Icon: ListTodo, badge: activeTasksCount },
    { id: 'review', label: 'На проверке', Icon: CheckCircle2, badge: reviewCount },
    { id: 'team', label: 'Команда', Icon: Users },
    { id: 'analytics', label: 'Аналитика', Icon: BarChart3 },
  ];

  const handleSelectSection = (section: NavSection) => {
    onSelectSection(section);
    onCloseMobile();
  };

  const handleSelectProject = (projectId: string) => {
    onSelectProject(projectId);
    onCloseMobile();
  };

  const sidebarContent = (isDrawer: boolean) => (
    <aside className="atrium-sidebar w-[248px] lg:w-[232px] shrink-0 h-full flex flex-col text-white select-none border-r border-white/[0.06]">
      {/* Brand header */}
      <div className="px-4 pt-5 pb-4 flex items-center justify-between gap-2">
        <button
          onClick={() => handleSelectSection('today')}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <AtriumLogoMark className="w-8 h-8 transition-transform group-hover:scale-[1.03]" />
          <div className="min-w-0">
            <div className="text-[14px] font-semibold leading-tight tracking-[-0.01em] text-white">
              Atrium
            </div>
            <div className="text-[11px] text-[#9A95C7] leading-tight truncate mt-0.5">
              Задачи команды
            </div>
          </div>
        </button>

        {isDrawer && (
          <button
            onClick={onCloseMobile}
            aria-label="Закрыть меню"
            className="w-8 h-8 rounded-lg bg-white/[0.08] hover:bg-white/[0.16] text-white flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Navigation scroll container */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-4">
        <nav className="space-y-0.5">
          {primaryNav.map(({ id, label, Icon, badge }) => {
            const isActive = activeSection === id && activeProjectId === null;
            return (
              <button
                key={id}
                onClick={() => handleSelectSection(id)}
                className={`w-full flex items-center justify-between px-2.5 py-[9px] lg:py-[8px] rounded-[10px] text-[13.5px] lg:text-[13px] font-medium transition-all cursor-pointer ${
                  isActive
                    ? 'bg-white/[0.13] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                    : 'text-[#B8B4DB] hover:text-white hover:bg-white/[0.06]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon size={15} strokeWidth={isActive ? 2.1 : 1.8} />
                  <span className="truncate">{label}</span>
                </span>
                {badge !== undefined && badge > 0 && (
                  <span
                    className={`min-w-[20px] h-[19px] px-1.5 rounded-full text-[11px] font-semibold flex items-center justify-center tabular-nums transition-all ${
                      isActive
                        ? 'bg-[#6F61F6] text-white'
                        : 'bg-[#4D44A5]/80 text-[#E8E5FF]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/[0.08] mx-1" />

        <nav className="space-y-0.5">
          <button
            onClick={() => handleSelectSection('settings')}
            className={`w-full flex items-center gap-2.5 px-2.5 py-[9px] lg:py-[8px] rounded-[10px] text-[13.5px] lg:text-[13px] font-medium transition-all cursor-pointer ${
              activeSection === 'settings' && activeProjectId === null
                ? 'bg-white/[0.13] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                : 'text-[#B8B4DB] hover:text-white hover:bg-white/[0.06]'
            }`}
          >
            <Settings size={15} strokeWidth={1.8} />
            <span className="truncate">Настройки</span>
          </button>
        </nav>

        <div className="border-t border-white/[0.08] mx-1" />

        {/* Projects list */}
        <div>
          <div className="px-2.5 mb-2 flex items-center justify-between">
            <span className="text-[10px] font-semibold tracking-[0.09em] text-[#7E79AC]">
              ПРОЕКТЫ
            </span>
            <button
              onClick={() => {
                onCloseMobile();
                onOpenNewProject();
              }}
              title="Создать проект"
              className="w-6 h-6 lg:w-5 lg:h-5 rounded-md bg-white/[0.08] hover:bg-white/[0.18] text-[#C8C3FA] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Plus size={12} />
            </button>
          </div>
          <div className="space-y-0.5">
            {projects.map((proj) => {
              const isSelected = activeProjectId === proj.id;
              const openCount = tasks.filter(
                (t) => t.projectId === proj.id && t.status !== 'done'
              ).length;
              return (
                <button
                  key={proj.id}
                  onClick={() => handleSelectProject(proj.id)}
                  className={`w-full flex items-center justify-between px-2.5 py-[8px] lg:py-[7px] rounded-[9px] text-[13px] lg:text-[12.5px] font-medium transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-white/[0.13] text-white'
                      : 'text-[#B5B0D8] hover:text-white hover:bg-white/[0.06]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2 h-2 rounded-full shrink-0"
                      style={{ backgroundColor: proj.color }}
                    />
                    <span className="truncate">{proj.name}</span>
                  </span>
                  <span className="text-[11.5px] text-[#8A85B8] tabular-nums font-medium">
                    {openCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom team pill + leader profile */}
      <div className="p-3 space-y-2.5 border-t border-white/[0.07]">
        <button
          onClick={() => handleSelectSection('team')}
          className="w-full flex items-center justify-between px-2.5 py-2 rounded-xl bg-white/[0.07] hover:bg-white/[0.11] border border-white/[0.09] transition-all cursor-pointer"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex -space-x-1.5 shrink-0">
              {TEAM_MEMBERS.map((m, i) => (
                <div key={m.id} style={{ zIndex: 3 - i }}>
                  <PortraitAvatar person={m.avatarKey} size={20} className="ring-[#191547]" />
                </div>
              ))}
            </div>
            <span className="text-[11.5px] font-medium text-[#E4E1FF] truncate">
              Оля, Алина, Витя
            </span>
          </div>
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-pulse-dot absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
          </span>
        </button>

        <div className="flex items-center gap-2.5 px-1.5 py-1">
          <PortraitAvatar person="lead" size={32} className="ring-white/15" />
          <div className="min-w-0 flex-1">
            <div className="text-[12.5px] font-semibold text-white leading-tight truncate">
              Руководитель
            </div>
            <div className="text-[11px] text-[#928DC0] leading-tight truncate mt-0.5">
              Тимлид · 3 участника
            </div>
          </div>
        </div>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop fixed sidebar */}
      <div className="hidden lg:flex h-full shrink-0">{sidebarContent(false)}</div>

      {/* Mobile slide-over drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-[#141138]/45 backdrop-blur-[2px]"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) onCloseMobile();
          }}
        >
          <div className="h-full shadow-2xl animate-fade-slide-up">{sidebarContent(true)}</div>
        </div>
      )}
    </>
  );
}
