import React, { useEffect, useRef, useState } from 'react';
import { TeamNotification } from '../data/teamData';
import { EntityAvatar } from './Avatars';

interface NotificationsPopoverProps {
  open: boolean;
  notifications: TeamNotification[];
  onClose: () => void;
  onMarkAllRead: () => void;
  onClickItem: (item: TeamNotification) => void;
}

export function NotificationsPopover({
  open,
  notifications,
  onClose,
  onMarkAllRead,
  onClickItem,
}: NotificationsPopoverProps) {
  const [tab, setTab] = useState<'all' | 'urgent' | 'review'>('all');
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        onClose();
      }
    };
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleEsc);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleEsc);
    };
  }, [open, onClose]);

  if (!open) return null;

  const unreadCount = notifications.filter((n) => n.unread).length;
  const filtered = notifications.filter((n) => {
    if (tab === 'urgent') return n.category === 'urgent';
    if (tab === 'review') return n.category === 'review';
    return true;
  });

  return (
    <div
      ref={panelRef}
      className="animate-popover-in fixed sm:absolute left-3 right-3 sm:left-auto sm:right-0 top-[62px] sm:top-[calc(100%+10px)] z-50 sm:w-[376px] bg-white rounded-2xl border border-[#E8E7F4] shadow-[0_20px_56px_-14px_rgba(24,18,74,0.24)] overflow-hidden"
    >
      {/* Header */}
      <div className="px-4 pt-4 pb-3 flex items-center justify-between">
        <h3 className="text-[14.5px] font-semibold text-[#17162E]">Уведомления</h3>
        <button
          onClick={onMarkAllRead}
          disabled={unreadCount === 0}
          className="text-[12px] font-medium text-[#6355E8] hover:text-[#4F42D6] disabled:text-[#B4B3C7] transition-colors cursor-pointer"
        >
          Прочитать все
        </button>
      </div>

      {/* Tabs */}
      <div className="px-4 pb-3 flex items-center gap-1.5 border-b border-[#F1F1F8]">
        <button
          onClick={() => setTab('all')}
          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer ${
            tab === 'all'
              ? 'bg-[#1D194D] text-white'
              : 'bg-[#F4F4FA] text-[#66657D] hover:bg-[#EBEBF6]'
          }`}
        >
          <span>Все</span>
          {unreadCount > 0 && (
            <span
              className={`px-1.5 py-[1px] rounded-full text-[10px] ${
                tab === 'all' ? 'bg-white/18 text-white' : 'bg-white text-[#5F5E78]'
              }`}
            >
              {unreadCount} новых
            </span>
          )}
        </button>

        <button
          onClick={() => setTab('urgent')}
          className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer ${
            tab === 'urgent'
              ? 'bg-[#1D194D] text-white'
              : 'bg-[#F4F4FA] text-[#66657D] hover:bg-[#EBEBF6]'
          }`}
        >
          Срочные
        </button>

        <button
          onClick={() => setTab('review')}
          className={`px-2.5 py-1 rounded-full text-[11.5px] font-semibold transition-colors cursor-pointer ${
            tab === 'review'
              ? 'bg-[#1D194D] text-white'
              : 'bg-[#F4F4FA] text-[#66657D] hover:bg-[#EBEBF6]'
          }`}
        >
          На проверке
        </button>
      </div>

      {/* Items */}
      <div className="max-h-[340px] overflow-y-auto divide-y divide-[#F4F4FA]">
        {filtered.length === 0 ? (
          <div className="py-8 px-4 text-center text-[12.5px] text-[#8E8DA6]">
            Новых уведомлений нет — всё спокойно
          </div>
        ) : (
          filtered.map((item) => (
            <button
              key={item.id}
              onClick={() => onClickItem(item)}
              className={`w-full text-left px-4 py-3 flex items-start gap-3 hover:bg-[#FAF9FE] transition-colors cursor-pointer ${
                item.unread ? 'bg-[#FDFCFF]' : 'bg-white'
              }`}
            >
              <EntityAvatar avatarKey={item.avatarKey} size={32} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[12.5px] font-semibold text-[#17162E] truncate">
                    {item.title}
                  </span>
                  {item.urgentTag && (
                    <span className="shrink-0 px-1.5 py-[1px] rounded-full text-[10px] font-semibold bg-[#FFE4E6] text-[#E11D48]">
                      Срочно
                    </span>
                  )}
                </div>
                <p className="text-[12px] text-[#6E6D85] leading-snug mt-0.5 line-clamp-2">
                  {item.subtitle}
                </p>
                <span className="text-[10.5px] font-medium text-[#9A99B0] mt-1 inline-block">
                  {item.timeAgo}
                </span>
              </div>
              {item.unread && (
                <span className="w-2 h-2 rounded-full bg-[#6355E8] mt-1.5 shrink-0" />
              )}
            </button>
          ))
        )}
      </div>
    </div>
  );
}
