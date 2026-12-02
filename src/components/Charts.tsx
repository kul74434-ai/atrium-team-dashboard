import React, { useEffect, useState } from 'react';
import {
  BASE_HISTORY_6D,
  COMPLETION_TIME_SERIES,
  DailyCompletionPoint,
  getLocalDateStr,
  TaskItem,
} from '../data/teamData';

export function useCountUp(target: number, duration = 620) {
  const [val, setVal] = useState(target);
  useEffect(() => {
    let raf = 0;
    const start = performance.now();
    const from = Math.max(0, Math.round(target * 0.65));
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setVal(Math.round(from + (target - from) * eased));
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [target, duration]);
  return val;
}

/* 1. Выполнение задач · 7 дней (dynamically updates when tasks are completed today!) */
export function WeeklyTasksChart({
  tasks,
  onOpenAnalytics,
}: {
  tasks: TaskItem[];
  onOpenAnalytics: () => void;
}) {
  const todayStr = getLocalDateStr(0);
  const doneToday = tasks.filter(
    (t) =>
      t.status === 'done' &&
      (t.completedAt?.slice(0, 10) === todayStr || t.dueDate === todayStr)
  );
  const todayCompletedCount = Math.max(doneToday.length, 1) + 3; // baseline morning completions + live
  const todayOnTimeCount = Math.min(
    todayCompletedCount,
    doneToday.filter((t) => t.dueDate >= todayStr).length + 3
  );

  const series: DailyCompletionPoint[] = [
    ...BASE_HISTORY_6D,
    {
      day: 'Сег.',
      dateLabel: 'Сегодня',
      completed: todayCompletedCount,
      onTime: todayOnTimeCount,
      isToday: true,
    },
  ];

  const totalCompleted = series.reduce((acc, p) => acc + p.completed, 0);
  const totalOnTime = series.reduce((acc, p) => acc + p.onTime, 0);
  const onTimePct = Math.round((totalOnTime / Math.max(1, totalCompleted)) * 100);
  const animatedTotal = useCountUp(totalCompleted, 680);

  const maxVal = Math.max(10, ...series.map((s) => s.completed + 1));
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const activePoint = hoveredIdx !== null ? series[hoveredIdx] : series[series.length - 1];

  return (
    <div className="card-surface rounded-2xl px-5 py-4 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between">
          <span className="text-[12.5px] font-medium text-[#6F6E85]">
            Выполнено задач · 7 дней
          </span>
          <button
            onClick={onOpenAnalytics}
            className="text-[12px] font-medium text-[#7C7B93] hover:text-[#5B4CE2] transition-colors cursor-pointer"
          >
            Аналитика
          </button>
        </div>

        <div className="mt-2 flex items-baseline gap-2.5 flex-wrap">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[28px] leading-none font-bold tracking-[-0.03em] text-[#17162E] tabular-nums">
              {animatedTotal}
            </span>
            <span className="text-[13px] font-medium text-[#7D7C94]">задач</span>
          </div>

          <div className="flex items-center gap-1.5">
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#ECFDF5] text-[#059669]">
              +18% к прошлой нед.
            </span>
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold bg-[#F3F0FF] text-[#6355E8]">
              {onTimePct}% вовремя
            </span>
          </div>
        </div>
      </div>

      {/* Bar chart */}
      <div className="mt-3 relative">
        <div className="flex items-center justify-end gap-1.5 text-[11px] font-medium text-[#6B6A82] mb-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#6355E8] shrink-0" />
          <span className="truncate">
            {activePoint.dateLabel} · {activePoint.completed} выполнено, {activePoint.onTime} в срок
          </span>
        </div>

        <div className="relative">
          <div
            className="absolute left-0 right-0 border-t border-dashed border-[#DFDFEE] pointer-events-none"
            style={{ top: '44%' }}
          />

          <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-[80px] pt-1.5 relative z-10">
          {series.map((item, idx) => {
            const pct = Math.max(18, Math.round((item.completed / maxVal) * 100));
            const isHovered = hoveredIdx === idx;
            const isToday = Boolean(item.isToday);
            const barFill = isToday
              ? 'linear-gradient(180deg, #6E60F5 0%, #5748DF 100%)'
              : isHovered
              ? 'linear-gradient(180deg, #8F84F7 0%, #7567EE 100%)'
              : 'linear-gradient(180deg, #C7C1FC 0%, #B4ACFA 100%)';

            return (
              <div
                key={item.day + idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="flex flex-col items-center h-full justify-end group cursor-pointer"
              >
                <div className="w-full max-w-[26px] h-[64px] bg-[#F3F3F9] rounded-[8px] flex items-end overflow-hidden p-[1px]">
                  <div
                    className="w-full rounded-[7px] animate-bar-grow transition-all duration-300"
                    style={{
                      height: `${pct}%`,
                      background: barFill,
                      animationDelay: `${140 + idx * 50}ms`,
                      boxShadow: isToday ? '0 3px 10px rgba(99, 85, 232, 0.34)' : undefined,
                    }}
                  />
                </div>
                <span
                  className={`mt-1.5 text-[10px] font-medium transition-colors ${
                    isToday || isHovered ? 'text-[#5A4CE0] font-semibold' : 'text-[#9B9AB0]'
                  }`}
                >
                  {item.day}
                </span>
              </div>
            );
          })}
          </div>
        </div>
      </div>
    </div>
  );
}

/* Shared SVG Multi-Segment Donut */
export interface DonutSegment {
  key: string;
  label: string;
  value: number;
  color: string;
}

function MultiDonut({
  segments,
  centerValue,
  centerLabel,
  size = 100,
  strokeWidth = 10,
  hoveredKey,
  onHover,
}: {
  segments: DonutSegment[];
  centerValue: string;
  centerLabel: string;
  size?: number;
  strokeWidth?: number;
  hoveredKey: string | null;
  onHover: (key: string | null) => void;
}) {
  const [mounted, setMounted] = useState(false);
  useEffect(() => {
    const id = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const total = Math.max(1, segments.reduce((a, b) => a + b.value, 0));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const nonZeroCount = segments.filter((s) => s.value > 0).length;
  const gap = nonZeroCount > 1 ? 5.5 : 0;

  let cumulative = 0;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#F1F1F8"
          strokeWidth={strokeWidth}
        />
        {segments
          .filter((s) => s.value > 0)
          .map((seg) => {
            const frac = seg.value / total;
            const rawLen = frac * circumference;
            const segLen = Math.max(4, rawLen - gap);
            const dashOffset = -cumulative;
            cumulative += rawLen;

            const isDimmed = hoveredKey !== null && hoveredKey !== seg.key;
            const isHighlighted = hoveredKey === seg.key;

            return (
              <circle
                key={seg.key}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={isHighlighted ? strokeWidth + 1.5 : strokeWidth}
                strokeLinecap="round"
                strokeDasharray={`${mounted ? segLen : 0} ${circumference}`}
                strokeDashoffset={dashOffset}
                opacity={isDimmed ? 0.35 : 1}
                className="transition-all duration-700 ease-out cursor-pointer"
                onMouseEnter={() => onHover(seg.key)}
                onMouseLeave={() => onHover(null)}
              />
            );
          })}
      </svg>

      <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
        <span className="text-[19px] leading-tight font-bold tracking-[-0.03em] text-[#17162E] tabular-nums">
          {centerValue}
        </span>
        <span className="text-[10px] font-medium text-[#84839B] mt-0.5">{centerLabel}</span>
      </div>
    </div>
  );
}

/* 2. Выполнение в срок (Live On-Time SLA Donut) */
export function OnTimeSlaCard({ tasks }: { tasks: TaskItem[] }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const todayStr = getLocalDateStr(0);

  // Live calculation combined with recent month baseline so chart feels rich and responds immediately
  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const overdueActive = tasks.filter((t) => t.status !== 'done' && t.dueDate < todayStr).length;
  const atRiskActive = tasks.filter(
    (t) =>
      t.status !== 'done' &&
      t.dueDate === todayStr &&
      (t.priority === 'urgent' || t.priority === 'high')
  ).length;

  const onTimeTotal = 26 + doneCount;
  const atRiskTotal = atRiskActive;
  const lateTotal = 2 + overdueActive;
  const pct = Math.round((onTimeTotal / Math.max(1, onTimeTotal + atRiskTotal + lateTotal)) * 100);
  const animatedPct = useCountUp(pct, 700);

  const segments: DonutSegment[] = [
    { key: 'ontime', label: 'Вовремя', value: onTimeTotal, color: '#6355E8' },
    { key: 'risk', label: 'Риск срыва', value: atRiskTotal, color: '#F59E0B' },
    { key: 'late', label: 'Просрочено', value: lateTotal, color: '#EF4444' },
  ];

  return (
    <div className="card-surface rounded-2xl px-5 py-4 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] font-medium text-[#6F6E85]">Выполнение в срок</span>
        <span className="text-[11px] font-medium text-[#7C7B93] bg-[#F4F4FA] px-2.5 py-0.5 rounded-full">
          30 дней
        </span>
      </div>

      <div className="mt-3 flex items-center gap-4">
        <MultiDonut
          segments={segments}
          centerValue={`${animatedPct}%`}
          centerLabel="в срок"
          size={100}
          strokeWidth={10}
          hoveredKey={hovered}
          onHover={setHovered}
        />

        <div className="flex-1 space-y-2">
          {segments.map((seg) => (
            <div
              key={seg.key}
              onMouseEnter={() => setHovered(seg.key)}
              onMouseLeave={() => setHovered(null)}
              className={`flex items-center justify-between text-[12px] rounded-md px-1.5 py-0.5 transition-colors cursor-pointer ${
                hovered === seg.key ? 'bg-[#F5F4FD]' : ''
              }`}
            >
              <div className="flex items-center gap-2">
                <span
                  className="w-2 h-2 rounded-full shrink-0"
                  style={{ backgroundColor: seg.color }}
                />
                <span className="text-[#5E5D75] font-medium">{seg.label}</span>
              </div>
              <span className="font-semibold text-[#17162E] tabular-nums">{seg.value}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

/* 3. Пульс команды (Прогресс задач + Время до выполнения задач sparkline) */
export function TeamPulseCard({ tasks }: { tasks: TaskItem[] }) {
  const [hoveredStatus, setHoveredStatus] = useState<string | null>(null);
  const [hoveredPtIdx, setHoveredPtIdx] = useState<number | null>(null);

  const doneCount = tasks.filter((t) => t.status === 'done').length;
  const inProgressCount = tasks.filter(
    (t) => t.status === 'in_progress' || t.status === 'review'
  ).length;
  const todoCount = tasks.filter((t) => t.status === 'todo').length;

  // Subtasks overall progress or task completion percentage
  const allSubtasks = tasks.flatMap((t) => t.subtasks);
  const doneSubtasks = allSubtasks.filter((s) => s.done).length;
  const progressPct =
    allSubtasks.length > 0
      ? Math.round((doneSubtasks / allSubtasks.length) * 100)
      : Math.round((doneCount / Math.max(1, tasks.length)) * 100);

  const animatedProgress = useCountUp(progressPct, 700);

  const statusSegments: DonutSegment[] = [
    { key: 'done', label: 'Готово', value: doneCount, color: '#6355E8' },
    { key: 'work', label: 'В работе', value: inProgressCount, color: '#F59E0B' },
    { key: 'todo', label: 'К выполнению', value: todoCount, color: '#D7D7E6' },
  ];

  // Live average completion time from completed tasks
  const durations = tasks
    .filter((t) => t.status === 'done' && typeof t.durationHours === 'number')
    .map((t) => t.durationHours as number);
  const avgHours =
    durations.length > 0
      ? durations.reduce((a, b) => a + b, 0) / durations.length
      : 3.5;
  const wholeH = Math.floor(avgHours);
  const mins = Math.round((avgHours - wholeH) * 60);
  const liveTodayLabel = `${wholeH}ч ${String(mins).padStart(2, '0')}м`;

  const series = COMPLETION_TIME_SERIES.map((pt, i) =>
    i === COMPLETION_TIME_SERIES.length - 1
      ? { ...pt, hours: avgHours, label: liveTodayLabel }
      : pt
  );

  // Sparkline geometry
  const W = 248;
  const H = 64;
  const padX = 6;
  const padY = 8;
  const maxH = 7.5;
  const minH = 2.0;

  const coords = series.map((pt, i) => {
    const x = padX + (i / (series.length - 1)) * (W - padX * 2);
    const y = padY + ((maxH - pt.hours) / (maxH - minH)) * (H - padY * 2);
    return { x, y, pt };
  });

  const linePath = coords.reduce((acc, c, i) => {
    if (i === 0) return `M ${c.x} ${c.y}`;
    const prev = coords[i - 1];
    const cx = (prev.x + c.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${c.y}, ${c.x} ${c.y}`;
  }, '');

  const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${H} L ${coords[0].x} ${H} Z`;
  const targetY = padY + ((maxH - 6.0) / (maxH - minH)) * (H - padY * 2);
  const activePoint =
    hoveredPtIdx !== null ? coords[hoveredPtIdx] : coords[coords.length - 1];

  return (
    <div className="card-surface rounded-2xl px-5 py-4 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-[14.5px] font-semibold text-[#17162E] tracking-[-0.01em]">
          Пульс команды
        </h3>
        <span className="text-[11px] font-medium text-[#8C8BA3] flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#10B981]" />
          Live · 3 чел.
        </span>
      </div>

      {/* Progress Donut */}
      <div className="mt-3">
        <div className="text-[11.5px] font-medium text-[#7C7B93] mb-2.5">
          Прогресс по задачам · {tasks.length} всего ({doneSubtasks}/{allSubtasks.length} шагов)
        </div>
        <div className="flex items-center gap-4">
          <MultiDonut
            segments={statusSegments}
            centerValue={`${animatedProgress}%`}
            centerLabel="шагов"
            size={84}
            strokeWidth={8.5}
            hoveredKey={hoveredStatus}
            onHover={setHoveredStatus}
          />
          <div className="flex-1 space-y-1.5">
            {statusSegments.map((seg) => (
              <div
                key={seg.key}
                onMouseEnter={() => setHoveredStatus(seg.key)}
                onMouseLeave={() => setHoveredStatus(null)}
                className={`flex items-center justify-between text-[12px] rounded-md px-1.5 py-0.5 transition-colors cursor-pointer ${
                  hoveredStatus === seg.key ? 'bg-[#F5F4FD]' : ''
                }`}
              >
                <div className="flex items-center gap-2">
                  <span
                    className="w-2 h-2 rounded-full shrink-0"
                    style={{ backgroundColor: seg.color }}
                  />
                  <span className="text-[#5E5D75] font-medium">{seg.label}</span>
                </div>
                <span className="font-semibold text-[#17162E] tabular-nums">{seg.value}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="border-t border-[#F0F0F8] my-3.5" />

      {/* Время до выполнения задач */}
      <div>
        <div className="flex items-center justify-between">
          <span className="text-[11.5px] font-medium text-[#7C7B93]">
            Время до выполнения задач
          </span>
          {hoveredPtIdx !== null && (
            <span className="text-[11px] font-semibold text-[#6355E8]">
              {activePoint.pt.date} · {activePoint.pt.label}
            </span>
          )}
        </div>

        <div className="mt-1 flex items-baseline gap-2 flex-wrap">
          <span className="text-[22px] font-bold tracking-[-0.03em] text-[#17162E] tabular-nums">
            {activePoint.pt.label}
          </span>
          <span className="inline-flex items-center px-1.5 py-0.5 rounded-full text-[10.5px] font-semibold bg-[#ECFDF5] text-[#059669]">
            -24%
          </span>
          <span className="text-[11px] text-[#8A89A2]">при цели 6ч</span>
        </div>

        {/* Sparkline */}
        <div className="mt-2">
          <svg
            viewBox={`0 0 ${W} ${H}`}
            className="w-full h-[60px] overflow-visible"
            onMouseLeave={() => setHoveredPtIdx(null)}
          >
            <defs>
              <linearGradient id="timeSparkFill" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6355E8" stopOpacity="0.18" />
                <stop offset="100%" stopColor="#6355E8" stopOpacity="0.0" />
              </linearGradient>
            </defs>

            {/* 6ч target dashed line */}
            <line
              x1={padX}
              y1={targetY}
              x2={W - padX}
              y2={targetY}
              stroke="#D8D8EA"
              strokeWidth="1"
              strokeDasharray="3 3"
            />
            <text
              x={W - padX}
              y={targetY - 3}
              textAnchor="end"
              fontSize="8.5"
              fill="#9B9AB0"
              fontWeight="500"
            >
              6ч цель
            </text>

            <path d={areaPath} fill="url(#timeSparkFill)" />

            <path
              d={linePath}
              fill="none"
              stroke="#6355E8"
              strokeWidth="2.1"
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="6.5"
              fill="#6355E8"
              fillOpacity="0.16"
            />
            <circle
              cx={activePoint.x}
              cy={activePoint.y}
              r="3.2"
              fill="#6355E8"
              stroke="#FFFFFF"
              strokeWidth="1.5"
            />

            {coords.map((c, idx) => (
              <rect
                key={c.pt.date}
                x={c.x - 16}
                y={0}
                width={32}
                height={H}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredPtIdx(idx)}
              />
            ))}
          </svg>

          <div className="flex items-center justify-between text-[10px] font-medium text-[#9B9AB0] mt-0.5 px-0.5">
            <span>2 нед. назад</span>
            <span>Сегодня</span>
          </div>
        </div>
      </div>
    </div>
  );
}
