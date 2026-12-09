import React from 'react';
import { AlertTriangle, CheckCircle2, FolderKanban } from 'lucide-react';

export function AtriumLogoMark({ className = 'w-8 h-8' }: { className?: string }) {
  return (
    <div
      className={`${className} rounded-[10px] flex items-center justify-center shrink-0`}
      style={{
        background: 'linear-gradient(150deg, #3294FF 0%, #007AFF 58%, #5856D6 100%)',
        boxShadow: 'inset 0 1px 1px rgba(255,255,255,0.45), 0 6px 14px -4px rgba(0,122,255,0.42)',
      }}
    >
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none">
        <path
          d="M12 3.5L4.5 20H8.3L12 11.6L15.7 20H19.5L12 3.5Z"
          fill="white"
          fillOpacity="0.98"
        />
        <circle cx="12" cy="17.2" r="2.1" fill="#CBE5FF" />
      </svg>
    </div>
  );
}

interface PortraitConfig {
  bg: [string, string];
  skin: string;
  hair: string;
  shirt: string;
  hairStyle: 'bob' | 'long' | 'short' | 'bun';
  glasses?: boolean;
}

const PORTRAITS: Record<'lead' | 'olya' | 'alina' | 'vitya', PortraitConfig> = {
  lead: {
    bg: ['#DDD7FE', '#B9AEF8'],
    skin: '#F0C5A8',
    hair: '#3A2823',
    shirt: '#4A3EB8',
    hairStyle: 'short',
  },
  olya: {
    bg: ['#FCE7F3', '#E9D5FF'],
    skin: '#F4CCB2',
    hair: '#4A2C20',
    shirt: '#6355E8',
    hairStyle: 'long',
  },
  alina: {
    bg: ['#FEF3C7', '#FBCFE8'],
    skin: '#F2C6AA',
    hair: '#241B29',
    shirt: '#DB2777',
    hairStyle: 'bob',
  },
  vitya: {
    bg: ['#DBEAFE', '#BAE6FD'],
    skin: '#E8BC9E',
    hair: '#38302E',
    shirt: '#0284C7',
    hairStyle: 'short',
    glasses: true,
  },
};

export function PortraitAvatar({
  person,
  size = 34,
  className = '',
}: {
  person: 'lead' | 'olya' | 'alina' | 'vitya';
  size?: number;
  className?: string;
}) {
  const cfg = PORTRAITS[person];
  const gradId = `av-${person}-${size}`;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      className={`rounded-full shrink-0 ring-1 ring-black/6 ${className}`}
    >
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={cfg.bg[0]} />
          <stop offset="100%" stopColor={cfg.bg[1]} />
        </linearGradient>
        <clipPath id={`clip-${gradId}`}>
          <circle cx="20" cy="20" r="20" />
        </clipPath>
      </defs>
      <g clipPath={`url(#clip-${gradId})`}>
        <rect width="40" height="40" fill={`url(#${gradId})`} />
        {cfg.hairStyle === 'long' && (
          <path d="M10 17C10 10.5 14.5 7 20 7C25.5 7 30 10.5 30 17V31H10V17Z" fill={cfg.hair} />
        )}
        {cfg.hairStyle === 'bob' && (
          <path d="M10.5 17.5C10.5 11 14.5 7.5 20 7.5C25.5 7.5 29.5 11 29.5 17.5V25.5H10.5V17.5Z" fill={cfg.hair} />
        )}
        <path d="M7 41C8 32.5 13 28.5 20 28.5C27 28.5 32 32.5 33 41H7Z" fill={cfg.shirt} />
        <rect x="17.2" y="24.5" width="5.6" height="5.5" rx="2.5" fill={cfg.skin} />
        <ellipse cx="20" cy="18.2" rx="7.2" ry="8.1" fill={cfg.skin} />
        {cfg.hairStyle === 'short' ? (
          <path d="M12.5 16.5C12.5 11.2 15.8 8.8 20 8.8C24.2 8.8 27.5 11.2 27.5 16.5C26 13.8 23.5 12.6 20 12.6C16.5 12.6 14 13.8 12.5 16.5Z" fill={cfg.hair} />
        ) : (
          <path d="M12.4 16.8C13 11.3 16 9.3 20 9.3C24 9.3 27 11.3 27.6 16.8C25.5 13.8 23.2 12.8 20 12.8C16.8 12.8 14.5 13.8 12.4 16.8Z" fill={cfg.hair} />
        )}
        <circle cx="17.4" cy="18.6" r="0.9" fill="#231F2E" />
        <circle cx="22.6" cy="18.6" r="0.9" fill="#231F2E" />
        {cfg.glasses && (
          <g stroke="#2B273A" strokeWidth="0.9" fill="none">
            <rect x="14.7" y="16.8" width="4.6" height="3.4" rx="1.2" />
            <rect x="20.7" y="16.8" width="4.6" height="3.4" rx="1.2" />
            <line x1="19.3" y1="18.4" x2="20.7" y2="18.4" />
          </g>
        )}
        <path
          d="M17.8 22.1C18.5 23 21.5 23 22.2 22.1"
          stroke="#7A4C3E"
          strokeWidth="1.05"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </svg>
  );
}

export function AssigneeAvatarGroup({
  memberIds,
  size = 34,
}: {
  memberIds: ('olya' | 'alina' | 'vitya')[];
  size?: number;
}) {
  const unique = Array.from(new Set(memberIds));
  if (unique.length <= 1) {
    return <PortraitAvatar person={unique[0] ?? 'olya'} size={size} />;
  }

  const miniSize = Math.max(22, Math.round(size * 0.78));
  return (
    <div className="flex items-center -space-x-2 shrink-0" style={{ minWidth: size }}>
      {unique.map((id, idx) => (
        <div key={id} style={{ zIndex: unique.length - idx }}>
          <PortraitAvatar
            person={id}
            size={miniSize}
            className="ring-2 ring-white"
          />
        </div>
      ))}
    </div>
  );
}

export function EntityAvatar({
  avatarKey,
  size = 34,
}: {
  avatarKey: 'lead' | 'olya' | 'alina' | 'vitya' | 'alert' | 'check' | 'project';
  size?: number;
}) {
  if (avatarKey === 'lead' || avatarKey === 'olya' || avatarKey === 'alina' || avatarKey === 'vitya') {
    return <PortraitAvatar person={avatarKey} size={size} />;
  }

  const iconSize = Math.round(size * 0.46);
  if (avatarKey === 'alert') {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-full shrink-0 flex items-center justify-center bg-[#FFE4E6] text-[#E11D48] ring-1 ring-black/[0.04]"
      >
        <AlertTriangle size={iconSize} strokeWidth={2} />
      </div>
    );
  }
  if (avatarKey === 'check') {
    return (
      <div
        style={{ width: size, height: size }}
        className="rounded-full shrink-0 flex items-center justify-center bg-[#ECFDF5] text-[#059669] ring-1 ring-black/[0.04]"
      >
        <CheckCircle2 size={iconSize} strokeWidth={2} />
      </div>
    );
  }
  return (
    <div
      style={{ width: size, height: size }}
      className="rounded-full shrink-0 flex items-center justify-center bg-[#F3F0FF] text-[#6355E8] ring-1 ring-black/[0.04]"
    >
      <FolderKanban size={iconSize} strokeWidth={2} />
    </div>
  );
}
