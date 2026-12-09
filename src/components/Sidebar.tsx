import React, { useEffect } from 'react';
import {
  Sun,
  ListTodo,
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
    { id: 'tasks', label: 'Задачи', Icon: ListTodo, badge: activeTasksCount },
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
    <aside
      className={`atrium-sidebar w-[252px] lg:w-[238px] shrink-0 flex flex-col text-[#1C1C1E] select-none ${
        isDrawer ? 'h-full rounded-r-[28px]' : 'h-[calc(100%-24px)] m-3 rounded-[26px]'
      }`}
    >
      {/* Brand header */}
      <div className="px-4 pt-5 pb-4 flex items-center justify-between gap-2">
        <button
          onClick={() => handleSelectSection('today')}
          className="flex items-center gap-2.5 text-left group cursor-pointer"
        >
          <AtriumLogoMark className="w-8 h-8 transition-transform group-hover:scale-[1.04]" />
          <div className="min-w-0">
            <div className="text-[15px] font-semibold leading-tight tracking-[-0.02em] text-[#1C1C1E]">
              Atrium
            </div>
            <div className="text-[11px] text-[#6E6E73] leading-tight truncate mt-0.5">
              Задачи команды
            </div>
          </div>
        </button>

        {isDrawer && (
          <button
            onClick={onCloseMobile}
            aria-label="Закрыть меню"
            className="w-8 h-8 rounded-full bg-black/[0.06] hover:bg-black/[0.1] text-[#1C1C1E] flex items-center justify-center cursor-pointer"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {/* Navigation */}
      <div className="flex-1 overflow-y-auto px-3 pb-3 space-y-4">
        <nav className="space-y-1">
          {primaryNav.map(({ id, label, Icon, badge }) => {
            const isActive = activeSection === id && activeProjectId === null;
            return (
              <button
                key={id}
                onClick={() => handleSelectSection(id)}
                className={`w-full flex items-center justify-between px-3 py-[9px] rounded-full text-[13.5px] font-medium transition-all cursor-pointer active:scale-[0.98] ${
                  isActive
                    ? 'bg-[#007AFF] text-white shadow-[0_6px_16px_-4px_rgba(0,122,255,0.45)]'
                    : 'text-[#3A3A3C] hover:bg-black/[0.045] hover:text-[#1C1C1E]'
                }`}
              >
                <span className="flex items-center gap-2.5 min-w-0">
                  <Icon size={16} strokeWidth={isActive ? 2.2 : 1.8} />
                  <span className="truncate">{label}</span>
                </span>
                {badge !== undefined && badge > 0 && (
                  <span
                    className={`min-w-[21px] h-[20px] px-1.5 rounded-full text-[11px] font-semibold flex items-center justify-center tabular-nums ${
                      isActive
                        ? 'bg-white/25 text-white'
                        : 'bg-[#007AFF]/12 text-[#007AFF]'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-black/[0.06] mx-2" />

        <nav className="space-y-1">
          <button
            onClick={() => handleSelectSection('settings')}
            className={`w-full flex items-center gap-2.5 px-3 py-[9px] rounded-full text-[13.5px] font-medium transition-all cursor-pointer active:scale-[0.98] ${
              activeSection === 'settings' && activeProjectId === null
                ? 'bg-[#007AFF] text-white shadow-[0_6px_16px_-4px_rgba(0,122,255,0.45)]'
                : 'text-[#3A3A3C] hover:bg-black/[0.045] hover:text-[#1C1C1E]'
            }`}
          >
            <Settings size={16} strokeWidth={1.8} />
            <span className="truncate">Настройки</span>
          </button>
        </nav>

        <div className="border-t border-black/[0.06] mx-2" />

        {/* Projects list */}
        <div>
          <div className="px-3 mb-2 flex items-center justify-between">
            <span className="text-[10.5px] font-semibold tracking-[0.06em] text-[#8E8E93]">
              ПРОЕКТЫ
            </span>
            <button
              onClick={() => {
                onCloseMobile();
                onOpenNewProject();
              }}
              title="Создать проект"
              className="w-6 h-6 rounded-full bg-[#007AFF]/10 hover:bg-[#007AFF]/18 text-[#007AFF] flex items-center justify-center transition-colors cursor-pointer"
            >
              <Plus size={13} strokeWidth={2.4} />
            </button>
          </div>
          <div className="space-y-1">
            {projects.map((proj) => {
              const isSelected = activeProjectId === proj.id;
              const openCount = tasks.filter(
                (t) => t.projectId === proj.id && t.status !== 'done'
              ).length;
              return (
                <button
                  key={proj.id}
                  onClick={() => handleSelectProject(proj.id)}
                  className={`w-full flex items-center justify-between px-3 py-[8px] rounded-full text-[13px] font-medium transition-all cursor-pointer active:scale-[0.98] ${
                    isSelected
                      ? 'bg-[#007AFF]/12 text-[#007AFF] font-semibold'
                      : 'text-[#3A3A3C] hover:bg-black/[0.045] hover:text-[#1C1C1E]'
                  }`}
                >
                  <span className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-full shrink-0 ring-2 ring-white/80"
                      style={{ backgroundColor: proj.color }}
                    />
                    <span className="truncate">{proj.name}</span>
                  </span>
                  <span
                    className={`text-[11.5px] tabular-nums font-semibold ${
                      isSelected ? 'text-[#007AFF]' : 'text-[#8E8E93]'
                    }`}
                  >
                    {openCount}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Bottom team glass pill */}
      <div className="p-3 border-t border-black/[0.06]">
        <button
          onClick={() => handleSelectSection('team')}
          className="w-full flex items-center justify-between px-3 py-2.5 rounded-[18px] bg-white/75 hover:bg-white/95 border border-white/90 shadow-2xs transition-all cursor-pointer active:scale-[0.98]"
        >
          <div className="flex items-center gap-2 min-w-0">
            <div className="flex -space-x-1.5 shrink-0">
              {TEAM_MEMBERS.map((m, i) => (
                <div key={m.id} style={{ zIndex: 3 - i }}>
                  <PortraitAvatar person={m.avatarKey} size={23} className="ring-2 ring-white" />
                </div>
              ))}
            </div>
            <div className="min-w-0 text-left">
              <div className="text-[12.5px] font-semibold text-[#1C1C1E] leading-tight truncate">
                Оля, Алина, Витя
              </div>
              <div className="text-[10.5px] text-[#8E8E93] leading-tight mt-0.5">
                Команда · 3 участника
              </div>
            </div>
          </div>
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-pulse-dot absolute inline-flex h-full w-full rounded-full bg-[#34C759] opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-[#34C759]" />
          </span>
        </button>
      </div>
    </aside>
  );

  return (
    <>
      {/* Desktop floating glass sidebar */}
      <div className="hidden lg:flex h-full shrink-0">{sidebarContent(false)}</div>

      {/* Mobile slide-over glass drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-50 lg:hidden flex bg-black/22 backdrop-blur-[4px]"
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
