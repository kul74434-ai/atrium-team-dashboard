import React, { useEffect, useState } from 'react';
import {
  computeTaskDurationHours,
  formatDurationRu,
  getLocalDateStr,
  isTaskCompletedOnTime,
  TaskItem,
} from '../data/teamData';

export function useCountUp(target: number, duration = 520) {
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

const WEEKDAYS_RU = ['Вс', 'Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб'];
const SHORT_MONTHS_RU = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];

/* 1. Выполнено задач · 7 дней — 100% РЕАЛЬНЫЕ ДАННЫЕ из Supabase */
export function WeeklyTasksChart({
  tasks,
  onOpenAnalytics,
}: {
  tasks: TaskItem[];
  onOpenAnalytics: () => void;
}) {
  const days = Array.from({ length: 7 }, (_, i) => {
    const offset = i - 6; // -6 .. 0
    const d = new Date();
    d.setDate(d.getDate() + offset);
    const dateStr = getLocalDateStr(offset);
    const completedOnDay = tasks.filter(
      (t) => t.status === 'done' && (t.completedAt ?? t.createdAt).slice(0, 10) === dateStr
    );
    const onTimeOnDay = completedOnDay.filter(isTaskCompletedOnTime).length;
    return {
      dateStr,
      day: offset === 0 ? 'Сег.' : WEEKDAYS_RU[d.getDay()],
      dateLabel: offset === 0 ? 'Сегодня' : `${d.getDate()} ${SHORT_MONTHS_RU[d.getMonth()]}`,
      completed: completedOnDay.length,
      onTime: onTimeOnDay,
      isToday: offset === 0,
    };
  });

  const totalCompleted = days.reduce((acc, p) => acc + p.completed, 0);
  const totalOnTime = days.reduce((acc, p) => acc + p.onTime, 0);
  const onTimePct = totalCompleted > 0 ? Math.round((totalOnTime / totalCompleted) * 100) : 0;
  const animatedTotal = useCountUp(totalCompleted, 550);

  const maxVal = Math.max(4, ...days.map((s) => s.completed + 1));
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const activePoint = hoveredIdx !== null ? days[hoveredIdx] : days[days.length - 1];

  return (
    <div className="card-surface rounded-[24px] px-5 py-4 flex flex-col justify-between h-full">
      <div>
        <div className="flex items-center justify-between">
          <span className="text-[12.5px] font-semibold text-[#6E6E73]">
            Выполнено задач · 7 дней
          </span>
          <button
            onClick={onOpenAnalytics}
            className="text-[12px] font-semibold text-[#007AFF] hover:text-[#0066D6] transition-colors cursor-pointer"
          >
            Аналитика
          </button>
        </div>

        <div className="mt-2 flex items-baseline gap-2.5 flex-wrap">
          <div className="flex items-baseline gap-1.5">
            <span className="text-[28px] leading-none font-bold tracking-[-0.03em] text-[#1C1C1E] tabular-nums">
              {animatedTotal}
            </span>
            <span className="text-[13px] font-medium text-[#6E6E73]">задач</span>
          </div>

          {totalCompleted > 0 ? (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#007AFF]/12 text-[#007AFF]">
              {onTimePct}% вовремя
            </span>
          ) : (
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-black/[0.045] text-[#8E8E93]">
              Нет закрытых за 7 дн.
            </span>
          )}
        </div>
      </div>

      {/* Bar chart */}
      <div className="mt-3 relative">
        <div className="flex items-center justify-end gap-1.5 text-[11px] font-medium text-[#6E6E73] mb-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#007AFF] shrink-0" />
          <span className="truncate">
            {activePoint.dateLabel} · {activePoint.completed} выполнено
            {activePoint.completed > 0 ? `, ${activePoint.onTime} в срок` : ''}
          </span>
        </div>

        <div className="relative">
          <div
            className="absolute left-0 right-0 border-t border-dashed border-black/[0.08] pointer-events-none"
            style={{ top: '44%' }}
          />

          <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-[80px] pt-1.5 relative z-10">
            {days.map((item, idx) => {
              const pct =
                item.completed === 0
                  ? 8
                  : Math.max(20, Math.round((item.completed / maxVal) * 100));
              const isHovered = hoveredIdx === idx;
              const isToday = item.isToday;
              const barFill =
                item.completed === 0
                  ? 'rgba(0, 0, 0, 0.06)'
                  : isToday
                  ? 'linear-gradient(180deg, #3294FF 0%, #007AFF 100%)'
                  : isHovered
                  ? 'linear-gradient(180deg, #5AC8FA 0%, #007AFF 100%)'
                  : 'linear-gradient(180deg, rgba(0, 122, 255, 0.42) 0%, rgba(0, 122, 255, 0.28) 100%)';

              return (
                <div
                  key={item.dateStr}
                  onMouseEnter={() => setHoveredIdx(idx)}
                  onMouseLeave={() => setHoveredIdx(null)}
                  className="flex flex-col items-center h-full justify-end group cursor-pointer"
                >
                  <div className="w-full max-w-[26px] h-[64px] bg-black/[0.035] rounded-full flex items-end overflow-hidden p-[2px]">
                    <div
                      className="w-full rounded-full animate-bar-grow transition-all duration-300"
                      style={{
                        height: `${pct}%`,
                        background: barFill,
                        animationDelay: `${100 + idx * 40}ms`,
                        boxShadow:
                          isToday && item.completed > 0
                            ? '0 4px 12px rgba(0, 122, 255, 0.38)'
                            : undefined,
                      }}
                    />
                  </div>
                  <span
                    className={`mt-1.5 text-[10px] font-medium transition-colors ${
                      isToday || isHovered ? 'text-[#007AFF] font-semibold' : 'text-[#8E8E93]'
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

  const rawTotal = segments.reduce((a, b) => a + b.value, 0);
  const total = Math.max(1, rawTotal);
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
        {rawTotal > 0 &&
          segments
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

/* 2. Выполнение в срок — 100% РЕАЛЬНЫЕ ДАННЫЕ */
export function OnTimeSlaCard({ tasks }: { tasks: TaskItem[] }) {
  const [hovered, setHovered] = useState<string | null>(null);
  const todayStr = getLocalDateStr(0);

  const onTimeDone = tasks.filter((t) => t.status === 'done' && isTaskCompletedOnTime(t)).length;
  const lateDone = tasks.filter((t) => t.status === 'done' && !isTaskCompletedOnTime(t)).length;
  const overdueActive = tasks.filter((t) => t.status !== 'done' && t.dueDate < todayStr).length;
  const dueTodayActive = tasks.filter((t) => t.status !== 'done' && t.dueDate === todayStr).length;

  const lateTotal = lateDone + overdueActive;
  const denom = onTimeDone + dueTodayActive + lateTotal;
  const pct = denom > 0 ? Math.round((onTimeDone / denom) * 100) : 100;
  const animatedPct = useCountUp(pct, 600);

  const segments: DonutSegment[] = [
    { key: 'ontime', label: 'В срок', value: onTimeDone, color: '#007AFF' },
    { key: 'risk', label: 'Горят сегодня', value: dueTodayActive, color: '#FF9500' },
    { key: 'late', label: 'Просрочено', value: lateTotal, color: '#FF3B30' },
  ];

  return (
    <div className="card-surface rounded-[24px] px-5 py-4 flex flex-col justify-between h-full">
      <div className="flex items-center justify-between">
        <span className="text-[12.5px] font-semibold text-[#6E6E73]">Выполнение в срок</span>
        <span className="text-[11px] font-semibold text-[#6E6E73] bg-black/[0.045] px-2.5 py-0.5 rounded-full">
          Реально
        </span>
      </div>

      <div className="mt-3 flex items-center gap-4">
        <MultiDonut
          segments={segments}
          centerValue={denom > 0 ? `${animatedPct}%` : '—'}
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

/* 3. Пульс команды (Прогресс задач + РЕАЛЬНОЕ Время до выполнения задач) */
export function TeamPulseCard({ tasks }: { tasks: TaskItem[] }) {
  const [hoveredStatus, setHoveredStatus] = useState<string | null>(null);
  const [hoveredPtIdx, setHoveredPtIdx] = useState<number | null>(null);

  const doneTasks = tasks.filter((t) => t.status === 'done');
  const inProgressCount = tasks.filter(
    (t) => t.status === 'in_progress' || t.status === 'review'
  ).length;
  const todoCount = tasks.filter((t) => t.status === 'todo').length;

  const progressPct =
    tasks.length > 0 ? Math.round((doneTasks.length / tasks.length) * 100) : 0;
  const animatedProgress = useCountUp(progressPct, 600);

  const statusSegments: DonutSegment[] = [
    { key: 'done', label: 'Готово', value: doneTasks.length, color: '#34C759' },
    { key: 'work', label: 'В работе', value: inProgressCount, color: '#007AFF' },
    { key: 'todo', label: 'К выполнению', value: todoCount, color: '#D1D1D6' },
  ];

  // Real completed task durations ordered chronologically
  const completedWithDur = doneTasks
    .map((t) => ({
      title: t.title,
      date: (t.completedAt ?? t.createdAt).slice(5, 10).split('-').reverse().join('.'),
      hours: computeTaskDurationHours(t),
      ts: new Date(t.completedAt ?? t.createdAt).getTime(),
    }))
    .filter((x): x is { title: string; date: string; hours: number; ts: number } => x.hours !== null)
    .sort((a, b) => a.ts - b.ts)
    .slice(-10);

  const avgHours =
    completedWithDur.length > 0
      ? completedWithDur.reduce((sum, x) => sum + x.hours, 0) / completedWithDur.length
      : 0;

  const avgLabel = completedWithDur.length > 0 ? formatDurationRu(avgHours) : '—';

  // Build real sparkline geometry when >= 2 completed tasks exist
  const W = 248;
  const H = 60;
  const padX = 6;
  const padY = 8;
  const maxH = Math.max(6.5, ...completedWithDur.map((c) => c.hours * 1.15));
  const minH = 0;

  const coords = completedWithDur.map((pt, i) => {
    const x =
      completedWithDur.length === 1
        ? W / 2
        : padX + (i / (completedWithDur.length - 1)) * (W - padX * 2);
    const y = padY + ((maxH - pt.hours) / Math.max(0.1, maxH - minH)) * (H - padY * 2);
    return { x, y, pt };
  });

  const linePath = coords.reduce((acc, c, i) => {
    if (i === 0) return `M ${c.x} ${c.y}`;
    const prev = coords[i - 1];
    const cx = (prev.x + c.x) / 2;
    return `${acc} C ${cx} ${prev.y}, ${cx} ${c.y}, ${c.x} ${c.y}`;
  }, '');

  const areaPath =
    coords.length >= 2
      ? `${linePath} L ${coords[coords.length - 1].x} ${H} L ${coords[0].x} ${H} Z`
      : '';
  const targetY = padY + ((maxH - 6.0) / Math.max(0.1, maxH - minH)) * (H - padY * 2);
  const activePoint =
    hoveredPtIdx !== null && coords[hoveredPtIdx]
      ? coords[hoveredPtIdx]
      : coords[coords.length - 1] ?? null;

  return (
    <div className="card-surface rounded-[24px] px-5 py-4 flex flex-col justify-between">
      {/* Header */}
      <div className="flex items-center justify-between">
        <h3 className="text-[15px] font-semibold text-[#1C1C1E] tracking-[-0.02em]">
          Пульс команды
        </h3>
        <span className="text-[11px] font-medium text-[#8E8E93] flex items-center gap-1.5">
          <span className="w-1.5 h-1.5 rounded-full bg-[#34C759]" />
          Live · 3 чел.
        </span>
      </div>

      {/* Progress Donut */}
      <div className="mt-3">
        <div className="text-[11.5px] font-medium text-[#7C7B93] mb-2.5">
          Статусы задач · {tasks.length} всего
        </div>
        <div className="flex items-center gap-4">
          <MultiDonut
            segments={statusSegments}
            centerValue={tasks.length > 0 ? `${animatedProgress}%` : '—'}
            centerLabel="готово"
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
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11.5px] font-medium text-[#7C7B93]">
            Время до выполнения задач
          </span>
          {hoveredPtIdx !== null && activePoint && (
            <span className="text-[10.5px] font-semibold text-[#6355E8] truncate max-w-[130px]">
              {activePoint.pt.date} · {formatDurationRu(activePoint.pt.hours)}
            </span>
          )}
        </div>

        <div className="mt-1 flex items-baseline gap-2 flex-wrap">
          <span className="text-[22px] font-bold tracking-[-0.03em] text-[#17162E] tabular-nums">
            {hoveredPtIdx !== null && activePoint
              ? formatDurationRu(activePoint.pt.hours)
              : avgLabel}
          </span>
          {completedWithDur.length > 0 ? (
            <span className="text-[11px] text-[#8A89A2]">
              среднее по {completedWithDur.length} закрытым (цель 6ч)
            </span>
          ) : (
            <span className="text-[11px] text-[#8A89A2]">появится после закрытия задач</span>
          )}
        </div>

        {coords.length >= 2 ? (
          <div className="mt-2">
            <svg
              viewBox={`0 0 ${W} ${H}`}
              className="w-full h-[58px] overflow-visible"
              onMouseLeave={() => setHoveredPtIdx(null)}
            >
              <defs>
                <linearGradient id="timeSparkFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#007AFF" stopOpacity="0.22" />
                  <stop offset="100%" stopColor="#007AFF" stopOpacity="0.0" />
                </linearGradient>
              </defs>

              <line
                x1={padX}
                y1={targetY}
                x2={W - padX}
                y2={targetY}
                stroke="rgba(0,0,0,0.12)"
                strokeWidth="1"
                strokeDasharray="3 3"
              />
              <text
                x={W - padX}
                y={targetY - 3}
                textAnchor="end"
                fontSize="8.5"
                fill="#8E8E93"
                fontWeight="500"
              >
                6ч цель
              </text>

              <path d={areaPath} fill="url(#timeSparkFill)" />
              <path
                d={linePath}
                fill="none"
                stroke="#007AFF"
                strokeWidth="2.2"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {activePoint && (
                <>
                  <circle
                    cx={activePoint.x}
                    cy={activePoint.y}
                    r="6.5"
                    fill="#007AFF"
                    fillOpacity="0.18"
                  />
                  <circle
                    cx={activePoint.x}
                    cy={activePoint.y}
                    r="3.3"
                    fill="#007AFF"
                    stroke="#FFFFFF"
                    strokeWidth="1.5"
                  />
                </>
              )}

              {coords.map((c, idx) => (
                <rect
                  key={idx}
                  x={c.x - 14}
                  y={0}
                  width={28}
                  height={H}
                  fill="transparent"
                  className="cursor-pointer"
                  onMouseEnter={() => setHoveredPtIdx(idx)}
                />
              ))}
            </svg>

            <div className="flex items-center justify-between text-[10px] font-medium text-[#9B9AB0] mt-0.5 px-0.5">
              <span>{completedWithDur[0]?.date}</span>
              <span>{completedWithDur[completedWithDur.length - 1]?.date}</span>
            </div>
          </div>
        ) : (
          <div className="mt-2.5 h-[56px] rounded-xl bg-[#FAFAFE] border border-dashed border-[#E6E5F4] flex items-center justify-center text-[11.5px] text-[#8E8DA6] px-3 text-center">
            Закройте хотя бы 2 задачи — график времени построится сам
          </div>
        )}
      </div>
    </div>
  );
}
