// Supabase Edge Function: Telegram Bot Webhook + Outbound Team Notifications
// Bot: @ram_kul_bot
// Secrets required in Supabase:
//   TELEGRAM_BOT_TOKEN
//   SUPABASE_URL (auto-injected)
//   SUPABASE_SERVICE_ROLE_KEY (auto-injected)
//   DASHBOARD_URL (default: https://kul74434-ai.github.io/atrium-team-dashboard/)

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.49.4';

const BOT_TOKEN = Deno.env.get('TELEGRAM_BOT_TOKEN') ?? '';
const SUPABASE_URL = Deno.env.get('SUPABASE_URL') ?? '';
const SUPABASE_SERVICE_ROLE_KEY = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const DASHBOARD_URL =
  Deno.env.get('DASHBOARD_URL') ?? 'https://kul74434-ai.github.io/atrium-team-dashboard/';

const supabase = createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY);

const CORS_HEADERS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

type MemberId = 'olya' | 'alina' | 'vitya';
type Priority = 'urgent' | 'high' | 'medium' | 'low';
type Status = 'todo' | 'in_progress' | 'review' | 'done';

const MEMBER_NAMES: Record<MemberId, string> = {
  olya: 'Оля',
  alina: 'Алина',
  vitya: 'Витя',
};

const PRIORITY_LABELS: Record<Priority, string> = {
  urgent: '🔴 Срочный',
  high: '🟠 Высокий',
  medium: '🟣 Средний',
  low: '⚪ Низкий',
};

const STATUS_LABELS: Record<Status, string> = {
  todo: 'К выполнению',
  in_progress: 'В работе',
  review: 'На проверке',
  done: 'Готово',
};

async function tgCall(method: string, payload: Record<string, unknown>) {
  if (!BOT_TOKEN) return null;
  const res = await fetch(`https://api.telegram.org/bot${BOT_TOKEN}/${method}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  return res.json();
}

function getDateStr(offsetDays = 0): string {
  // Moscow UTC+3 default for Russian team
  const now = new Date(Date.now() + 3 * 60 * 60 * 1000);
  now.setUTCDate(now.getUTCDate() + offsetDays);
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function formatDueHuman(dueDate: string, dueTime?: string | null): string {
  const today = getDateStr(0);
  const tomorrow = getDateStr(1);
  let base = dueDate;
  if (dueDate === today) base = 'Сегодня';
  else if (dueDate === tomorrow) base = 'Завтра';
  else {
    const [, mm, dd] = dueDate.split('-');
    const months = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
    base = `${Number(dd)} ${months[Math.max(0, Number(mm) - 1)] ?? mm}`;
  }
  return dueTime ? `${base}, ${dueTime}` : base;
}

interface ParsedTaskInput {
  title: string;
  description: string;
  assigneeIds: MemberId[];
  priority: Priority;
  dueDate: string;
  dueTime: string | null;
  projectId: string;
  subtasks: { id: string; title: string; done: boolean }[];
}

function getRowAssignees(task: Record<string, unknown>): MemberId[] {
  const arr = task.assignee_ids;
  if (Array.isArray(arr) && arr.length > 0) {
    return Array.from(new Set(arr.filter((v): v is MemberId => v === 'olya' || v === 'alina' || v === 'vitya')));
  }
  const single = task.assignee_id as MemberId | undefined;
  return [single && MEMBER_NAMES[single] ? single : 'olya'];
}

function formatAssigneesRu(ids: MemberId[]): string {
  const names = ids.map((id) => MEMBER_NAMES[id] ?? id);
  if (names.length <= 1) return names[0] ?? 'Оля';
  if (names.length === 2) return `${names[0]} и ${names[1]}`;
  return names.join(', ');
}

function parseFreeformTask(
  rawText: string,
  projects: { id: string; name: string }[]
): ParsedTaskInput {
  const lines = rawText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  let mainLine = lines[0] ?? rawText.trim();
  const extraLines = lines.slice(1);

  // 1. Extract subtasks either from "шаги:" / "подзадачи:" inline or bullet lines below
  const subtaskTitles: string[] = [];
  const inlineSubMatch = rawText.match(/(?:шаги|подзадачи|чеклист)\s*:\s*([\s\S]+)$/i);
  if (inlineSubMatch) {
    const chunk = inlineSubMatch[1];
    mainLine = rawText.slice(0, inlineSubMatch.index).trim().split(/\r?\n/)[0]?.trim() || mainLine;
    chunk
      .split(/[\n;,]/)
      .map((s) => s.replace(/^[-•*▪▫️\d.)\s]+/, '').trim())
      .filter((s) => s.length > 1)
      .forEach((s) => subtaskTitles.push(s));
  } else if (extraLines.length > 0) {
    for (const line of extraLines) {
      if (/^[-•*▪▫️\d.)]/.test(line)) {
        const clean = line.replace(/^[-•*▪▫️\d.)\s]+/, '').trim();
        if (clean.length > 1) subtaskTitles.push(clean);
      }
    }
  }

  let working = mainLine;

  // 2. Detect ALL mentioned assignees (Оля, Алина, Витя) — supports 1, 2, or 3 people!
  const foundAssignees: MemberId[] = [];
  if (/(?:^|[\s,.:;+—-])(?:ол[яеюи]|ольг[аеуи])(?=$|[\s,.:;+—-])/i.test(working)) {
    foundAssignees.push('olya');
    working = working.replace(/(?:^|[\s,.:;+—-])(?:ол[яеюи]|ольг[аеуи])(?=$|[\s,.:;+—-])[,:\-—\s]*/gi, ' ');
  }
  if (/(?:^|[\s,.:;+—-])алин[аеуы](?=$|[\s,.:;+—-])/i.test(working)) {
    foundAssignees.push('alina');
    working = working.replace(/(?:^|[\s,.:;+—-])алин[аеуы](?=$|[\s,.:;+—-])[,:\-—\s]*/gi, ' ');
  }
  if (/(?:^|[\s,.:;+—-])(?:вит[яеюи]|виктор[ауе]?)(?=$|[\s,.:;+—-])/i.test(working)) {
    foundAssignees.push('vitya');
    working = working.replace(/(?:^|[\s,.:;+—-])(?:вит[яеюи]|виктор[ауе]?)(?=$|[\s,.:;+—-])[,:\-—\s]*/gi, ' ');
  }
  // Remove leftover leading conjunctions like "и" or "+" when 2 names were stripped
  if (foundAssignees.length >= 2) {
    working = working.replace(/^\s*(?:и|\+|&)\s*/i, ' ');
  }
  const assigneeIds: MemberId[] = foundAssignees.length > 0 ? foundAssignees : ['olya'];

  // 3. Detect priority
  let priority: Priority = 'medium';
  if (/(?:срочн\w*|горит|asap|🔥|🔴)/i.test(working)) {
    priority = 'urgent';
    working = working.replace(/(?:срочн\w*|горит|asap|🔥|🔴)[,:\s]*/gi, ' ');
  } else if (/(?:высок\w*|важн\w*|🟠)/i.test(working)) {
    priority = 'high';
    working = working.replace(/(?:высок\w*|важн\w*|🟠)[,:\s]*/gi, ' ');
  } else if (/(?:низк\w*|не\s+срочн\w*|потом)/i.test(working)) {
    priority = 'low';
    working = working.replace(/(?:низк\w*|не\s+срочн\w*|потом)[,:\s]*/gi, ' ');
  }

  // 4. Detect due time (e.g., "до 16:00", "в 18:30", "до 21.00")
  let dueTime: string | null = null;
  const timeMatch = working.match(/(?:(?:до|к|в)\s+)?([01]?\d|2[0-3])[:.]([0-5]\d)(?=$|[\s,;!?)])/i);
  if (timeMatch) {
    dueTime = `${timeMatch[1].padStart(2, '0')}:${timeMatch[2]}`;
    working = working.replace(timeMatch[0], ' ');
  }

  // 5. Detect due date
  let dueDate = getDateStr(0);
  if (/(?:до\s+|на\s+|к\s+)?послезавтра/i.test(working)) {
    dueDate = getDateStr(2);
    working = working.replace(/(?:до\s+|на\s+|к\s+)?послезавтра[,:\s]*/i, ' ');
  } else if (/(?:до\s+|на\s+|к\s+)?завтра/i.test(working)) {
    dueDate = getDateStr(1);
    working = working.replace(/(?:до\s+|на\s+|к\s+)?завтра[,:\s]*/i, ' ');
  } else if (/(?:до\s+|на\s+|к\s+)?сегодня/i.test(working)) {
    dueDate = getDateStr(0);
    working = working.replace(/(?:до\s+|на\s+|к\s+)?сегодня[,:\s]*/i, ' ');
  } else {
    const inDaysMatch = working.match(/через\s+(\d+)\s+дн\w*/i);
    if (inDaysMatch) {
      dueDate = getDateStr(Math.min(60, Number(inDaysMatch[1])));
      working = working.replace(inDaysMatch[0], ' ');
    } else {
      const dmMatch = working.match(/(?:до\s+|к\s+)?(\d{1,2})\.(\d{1,2})\b/);
      if (dmMatch) {
        const y = new Date().getFullYear();
        dueDate = `${y}-${dmMatch[2].padStart(2, '0')}-${dmMatch[1].padStart(2, '0')}`;
        working = working.replace(dmMatch[0], ' ');
      }
    }
  }

  // 6. Detect project by name or keywords
  let projectId = projects[0]?.id ?? 'proj-web';
  const lower = rawText.toLowerCase();
  const exactProj = projects.find((p) => lower.includes(p.name.toLowerCase()));
  if (exactProj) {
    projectId = exactProj.id;
  } else if (/сайт|лендинг|вёрст|верст|форм|кнопк|прод|макет/i.test(lower)) {
    projectId = projects.find((p) => p.id === 'proj-web')?.id ?? projectId;
  } else if (/пост|контент|баннер|креатив|сторис|текст|презентац|реклам/i.test(lower)) {
    projectId = projects.find((p) => p.id === 'proj-content')?.id ?? projectId;
  } else if (/crm|срм|лид|сделк|клиент|кп|напоминан|воронк/i.test(lower)) {
    projectId = projects.find((p) => p.id === 'proj-crm')?.id ?? projectId;
  }

  // Clean final title
  let cleanTitle = working
    .replace(/^[\s,.:;—-]+|[\s,.:;—-]+$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim();
  if (!cleanTitle) cleanTitle = mainLine;
  cleanTitle = cleanTitle.charAt(0).toUpperCase() + cleanTitle.slice(1);

  const subtasks = subtaskTitles.map((st, idx) => ({
    id: `st-${Date.now()}-${idx}`,
    title: st.charAt(0).toUpperCase() + st.slice(1),
    done: false,
  }));

  return {
    title: cleanTitle,
    description: extraLines.length > 0 && subtasks.length === 0 ? extraLines.join('\n') : '',
    assigneeIds,
    priority,
    dueDate,
    dueTime,
    projectId,
    subtasks,
  };
}

function buildTaskCardText(task: Record<string, unknown>, projectName: string, header = '✅ Задача добавлена на дашборд') {
  const subs = Array.isArray(task.subtasks) ? task.subtasks : [];
  const subsBlock =
    subs.length > 0
      ? `\n\nПодзадачи (${subs.filter((s: { done?: boolean }) => s.done).length}/${subs.length}):\n` +
        subs
          .map((s: { title?: string; done?: boolean }) => `${s.done ? '✅' : '▫️'} ${s.title}`)
          .join('\n')
      : '';

  const assignees = getRowAssignees(task);
  const assigneeLabel = formatAssigneesRu(assignees);
  const assigneeTitle = assignees.length > 1 ? 'Исполнители' : 'Исполнитель';
  const priority = PRIORITY_LABELS[(task.priority as Priority) ?? 'medium'];
  const status = STATUS_LABELS[(task.status as Status) ?? 'todo'];
  const due = formatDueHuman(String(task.due_date ?? getDateStr(0)), task.due_time as string | null);

  return (
    `${header}\n\n` +
    `<b>${escapeHtml(String(task.title ?? ''))}</b>\n` +
    `${assigneeTitle}: <b>${assigneeLabel}</b> · Проект: ${escapeHtml(projectName)}\n` +
    `Приоритет: ${priority} · Статус: ${status}\n` +
    `Срок: ${due}` +
    subsBlock
  );
}

function buildTaskKeyboard(taskId: string, assigneeIds: MemberId[], isAssigneeView = false) {
  if (isAssigneeView) {
    return {
      inline_keyboard: [
        [
          { text: '▶ В работу', callback_data: `st:${taskId}:in_progress` },
          { text: '👀 На проверку', callback_data: `st:${taskId}:review` },
          { text: '✅ Готово', callback_data: `st:${taskId}:done` },
        ],
        [{ text: '↗ Открыть дашборд', web_app: { url: DASHBOARD_URL } }],
      ],
    };
  }

  return {
    inline_keyboard: [
      [
        { text: `${assigneeIds.includes('olya') ? '✓ ' : ''}Оля`, callback_data: `as:${taskId}:olya` },
        { text: `${assigneeIds.includes('alina') ? '✓ ' : ''}Алина`, callback_data: `as:${taskId}:alina` },
        { text: `${assigneeIds.includes('vitya') ? '✓ ' : ''}Витя`, callback_data: `as:${taskId}:vitya` },
      ],
      [
        { text: '🔴 Срочно', callback_data: `pr:${taskId}:urgent` },
        { text: '🟠 Высокий', callback_data: `pr:${taskId}:high` },
        { text: '✅ Готово', callback_data: `st:${taskId}:done` },
        { text: '🗑', callback_data: `del:${taskId}` },
      ],
      [{ text: '↗ Открыть дашборд', web_app: { url: DASHBOARD_URL } }],
    ],
  };
}

function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

async function notifyMember(
  memberId: MemberId,
  text: string,
  replyMarkup?: Record<string, unknown>,
  skipChatId?: number
) {
  const { data } = await supabase
    .from('team_telegram_links')
    .select('chat_id')
    .eq('member_id', memberId)
    .maybeSingle();

  if (data?.chat_id && data.chat_id !== skipChatId) {
    await tgCall('sendMessage', {
      chat_id: data.chat_id,
      text,
      parse_mode: 'HTML',
      reply_markup: replyMarkup,
    });
  }
}

async function notifyTeammates(
  text: string,
  replyMarkup?: Record<string, unknown>,
  skipChatId?: number,
  excludeMembers: MemberId[] = []
) {
  const { data } = await supabase
    .from('team_telegram_links')
    .select('member_id, chat_id');

  if (!data) return;
  const sentChats = new Set<number>();
  for (const row of data) {
    const mid = row.member_id as MemberId;
    if (excludeMembers.includes(mid)) continue;
    if (!row.chat_id || row.chat_id === skipChatId || sentChats.has(row.chat_id)) continue;
    sentChats.add(row.chat_id);
    await tgCall('sendMessage', {
      chat_id: row.chat_id,
      text,
      parse_mode: 'HTML',
      reply_markup: replyMarkup,
    });
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: CORS_HEADERS });
  }

  try {
    const url = new URL(req.url);
    const body = await req.json();

    // 1. Outbound notification called from Atrium Web Dashboard
    if (url.searchParams.get('action') === 'notify') {
      const { type, task, projectName } = body;
      if (task) {
        const assignees: MemberId[] =
          Array.isArray(task.assigneeIds) && task.assigneeIds.length > 0
            ? task.assigneeIds
            : [task.assigneeId ?? 'olya'];

        const dbLike = {
          title: task.title,
          assignee_id: assignees[0],
          assignee_ids: assignees,
          priority: task.priority,
          status: type === 'review' ? 'review' : task.status,
          due_date: task.dueDate,
          due_time: task.dueTime,
          subtasks: task.subtasks,
        };

        if (type === 'created') {
          for (const memberId of assignees) {
            await notifyMember(
              memberId,
              buildTaskCardText(dbLike, projectName ?? 'Проект', '📌 Вам поставили новую задачу'),
              buildTaskKeyboard(task.id, assignees, true)
            );
          }
        } else if (type === 'review') {
          await notifyTeammates(
            buildTaskCardText(
              dbLike,
              projectName ?? 'Проект',
              `👀 Задача на проверке · ${formatAssigneesRu(assignees)}`
            ),
            buildTaskKeyboard(task.id, assignees, false),
            undefined,
            assignees
          );
        } else if (type === 'done') {
          await notifyTeammates(
            `✅ <b>Задача выполнена</b>\n${escapeHtml(task.title)}\nИсполнители: ${formatAssigneesRu(
              assignees
            )}`,
            undefined,
            undefined,
            assignees
          );
        }
      }
      return new Response(JSON.stringify({ ok: true }), {
        headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
      });
    }

    // 2. Incoming Telegram Callback Query (button taps)
    if (body.callback_query) {
      const cb = body.callback_query;
      const chatId: number = cb.message?.chat?.id;
      const messageId: number = cb.message?.message_id;
      const dataStr: string = cb.data ?? '';
      const parts = dataStr.split(':');
      const action = parts[0];

      if (action === 'bind') {
        const role = parts[1] as MemberId;
        if (!MEMBER_NAMES[role]) {
          await tgCall('answerCallbackQuery', { callback_query_id: cb.id, text: 'Неизвестный участник' });
          return new Response(JSON.stringify({ ok: true }), { headers: CORS_HEADERS });
        }
        await supabase.from('team_telegram_links').upsert({
          member_id: role,
          chat_id: chatId,
          username: cb.from?.username ?? null,
          first_name: cb.from?.first_name ?? null,
          updated_at: new Date().toISOString(),
        });
        await tgCall('answerCallbackQuery', {
          callback_query_id: cb.id,
          text: `Привязано: ${MEMBER_NAMES[role]}`,
        });
        await tgCall('sendMessage', {
          chat_id: chatId,
          text:
            `✅ Отлично! Ваш Telegram привязан как <b>${MEMBER_NAMES[role]}</b>.\n\n` +
            `Теперь просто напишите сюда задачу свободным текстом — и она мгновенно появится на дашборде.\n\n` +
            `<i>Пример:</i>\n<code>Витя и Алина, срочно до завтра 16:00 обновите главную на сайте. Шаги: макет, вёрстка, тест</code>`,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [[{ text: '↗ Открыть дашборд', web_app: { url: DASHBOARD_URL } }]],
          },
        });
        return new Response(JSON.stringify({ ok: true }), { headers: CORS_HEADERS });
      }

      const taskId = parts[1];
      const value = parts[2];

      if (action === 'del' && taskId) {
        await supabase.from('tasks').delete().eq('id', taskId);
        await tgCall('answerCallbackQuery', { callback_query_id: cb.id, text: 'Задача удалена' });
        await tgCall('editMessageText', {
          chat_id: chatId,
          message_id: messageId,
          text: '🗑 Задача удалена с дашборда.',
        });
        return new Response(JSON.stringify({ ok: true }), { headers: CORS_HEADERS });
      }

      if ((action === 'as' || action === 'pr' || action === 'st') && taskId && value) {
        const patch: Record<string, unknown> = {};
        let addedAssignee: MemberId | null = null;

        if (action === 'as') {
          const { data: existing } = await supabase
            .from('tasks')
            .select('assignee_id, assignee_ids')
            .eq('id', taskId)
            .maybeSingle();
          const current = existing ? getRowAssignees(existing) : ['olya' as MemberId];
          const target = value as MemberId;
          let nextIds: MemberId[];
          if (current.includes(target)) {
            nextIds = current.length > 1 ? current.filter((id) => id !== target) : current;
          } else {
            nextIds = [...current, target];
            addedAssignee = target;
          }
          patch.assignee_id = nextIds[0];
          patch.assignee_ids = nextIds;
        }
        if (action === 'pr') patch.priority = value;
        if (action === 'st') {
          patch.status = value;
          if (value === 'done') {
            patch.completed_at = new Date().toISOString();
            patch.duration_hours = 3.2;
          }
        }

        const { data: updated } = await supabase
          .from('tasks')
          .update(patch)
          .eq('id', taskId)
          .select('*')
          .single();

        if (updated) {
          const updatedAssignees = getRowAssignees(updated);
          const { data: proj } = await supabase
            .from('projects')
            .select('name')
            .eq('id', updated.project_id)
            .maybeSingle();

          await tgCall('answerCallbackQuery', {
            callback_query_id: cb.id,
            text:
              action === 'as'
                ? `Исполнители: ${formatAssigneesRu(updatedAssignees)}`
                : 'Обновлено ✓',
          });
          await tgCall('editMessageText', {
            chat_id: chatId,
            message_id: messageId,
            text: buildTaskCardText(
              updated,
              proj?.name ?? 'Проект',
              updated.status === 'done' ? '🎉 Задача выполнена' : '✅ Задача обновлена на дашборде'
            ),
            parse_mode: 'HTML',
            reply_markup: buildTaskKeyboard(updated.id, updatedAssignees, false),
          });

          if (addedAssignee) {
            await notifyMember(
              addedAssignee,
              buildTaskCardText(updated, proj?.name ?? 'Проект', '📌 Вас добавили в задачу'),
              buildTaskKeyboard(updated.id, updatedAssignees, true),
              chatId
            );
          } else if (action === 'st' && value === 'review') {
            await notifyTeammates(
              buildTaskCardText(
                updated,
                proj?.name ?? 'Проект',
                `👀 Задача на проверке · ${formatAssigneesRu(updatedAssignees)}`
              ),
              buildTaskKeyboard(updated.id, updatedAssignees, false),
              chatId
            );
          }
        }
      }

      return new Response(JSON.stringify({ ok: true }), { headers: CORS_HEADERS });
    }

    // 3. Incoming Telegram Text Message
    if (body.message) {
      const msg = body.message;
      const chatId: number = msg.chat.id;
      const chatType: string = msg.chat.type ?? 'private';
      const isGroup = chatType === 'group' || chatType === 'supergroup';
      let text: string = (msg.text ?? msg.caption ?? '').trim();

      if (!text) {
        return new Response(JSON.stringify({ ok: true }), { headers: CORS_HEADERS });
      }

      // In group chats, NEVER spam on casual conversation — only react to commands, @ram_kul_bot mention, or #задача
      if (isGroup && !text.startsWith('/start') && !text.startsWith('/tasks') && !text.startsWith('/help')) {
        const hasTrigger = /(?:@ram_kul_bot|^\/(?:task|задача)\b|#задача\b)/i.test(text);
        if (!hasTrigger) {
          return new Response(JSON.stringify({ ok: true, ignored: 'group_chatter' }), {
            headers: CORS_HEADERS,
          });
        }
        text = text
          .replace(/@ram_kul_bot/gi, '')
          .replace(/^\/(?:task|задача)(?:@ram_kul_bot)?\s*/i, '')
          .replace(/#задача\b/gi, '')
          .trim();
        if (!text) {
          return new Response(JSON.stringify({ ok: true }), { headers: CORS_HEADERS });
        }
      }

      if (text.startsWith('/start')) {
        await tgCall('sendMessage', {
          chat_id: chatId,
          text:
            `👋 <b>Atrium — Пульт команды</b>\n\n` +
            `Выберите себя, чтобы получать личные уведомления по задачам. ` +
            `А чтобы поставить новую задачу — просто напишите её обычным сообщением (можно сразу на 2 человек)!\n\n` +
            `<i>Пример:</i>\n<code>Оля и Алина, срочно до завтра 16:00 сделайте баннеры для запуска. Шаги: тексты, дизайн, экспорт</code>`,
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [
              [
                { text: '👩 Оля', callback_data: 'bind:olya' },
                { text: '🎨 Алина', callback_data: 'bind:alina' },
                { text: '💻 Витя', callback_data: 'bind:vitya' },
              ],
              [{ text: '↗ Открыть дашборд', web_app: { url: DASHBOARD_URL } }],
            ],
          },
        });
        return new Response(JSON.stringify({ ok: true }), { headers: CORS_HEADERS });
      }

      if (text.startsWith('/tasks')) {
        const { data: activeTasks } = await supabase
          .from('tasks')
          .select('*')
          .neq('status', 'done')
          .order('due_date', { ascending: true })
          .limit(10);

        if (!activeTasks || activeTasks.length === 0) {
          await tgCall('sendMessage', {
            chat_id: chatId,
            text: '🎉 Активных задач сейчас нет! Напишите сообщение, чтобы поставить новую.',
          });
        } else {
          const lines = activeTasks.map((t, i) => {
            const who = formatAssigneesRu(getRowAssignees(t));
            const due = formatDueHuman(t.due_date, t.due_time);
            const pr = t.priority === 'urgent' ? '🔴 ' : t.priority === 'high' ? '🟠 ' : '';
            return `${i + 1}. ${pr}<b>${escapeHtml(t.title)}</b>\n   ${who} · ${due}`;
          });
          await tgCall('sendMessage', {
            chat_id: chatId,
            text: `📋 <b>Активные задачи (${activeTasks.length}):</b>\n\n${lines.join('\n\n')}`,
            parse_mode: 'HTML',
            reply_markup: {
              inline_keyboard: [[{ text: '↗ Открыть дашборд', web_app: { url: DASHBOARD_URL } }]],
            },
          });
        }
        return new Response(JSON.stringify({ ok: true }), { headers: CORS_HEADERS });
      }

      if (text.startsWith('/help')) {
        await tgCall('sendMessage', {
          chat_id: chatId,
          text:
            `💡 <b>Как ставить задачи в @ram_kul_bot</b>\n\n` +
            `Просто отправьте текст — бот сам определит исполнителя, срок, приоритет, проект и подзадачи:\n\n` +
            `• <code>Алина, до пятницы сделай 3 баннера для запуска</code>\n` +
            `• <code>Витя срочно сегодня 18:00 почини CRM. Шаги: проверить логи, поправить маппинг, прогнать тест</code>\n` +
            `• <code>Оля, высокий приоритет завтра подготовить КП</code>\n\n` +
            `После создания можно в 1 клик сменить исполнителя или приоритет кнопками под сообщением.\n\n` +
            `Команды: /start — привязать профиль, /tasks — список активных задач.`,
          parse_mode: 'HTML',
        });
        return new Response(JSON.stringify({ ok: true }), { headers: CORS_HEADERS });
      }

      // Parse freeform text into a structured task and insert into Supabase!
      const { data: projectsData } = await supabase.from('projects').select('id, name');
      const projects = projectsData ?? [
        { id: 'proj-web', name: 'Запуск сайта' },
        { id: 'proj-content', name: 'Контент и запуск' },
        { id: 'proj-crm', name: 'Автоматизация CRM' },
      ];

      const parsed = parseFreeformTask(text, projects);
      const taskId = `task-tg-${Date.now()}`;

      const newRow = {
        id: taskId,
        title: parsed.title,
        description: parsed.description,
        project_id: parsed.projectId,
        assignee_id: parsed.assigneeIds[0],
        assignee_ids: parsed.assigneeIds,
        priority: parsed.priority,
        status: 'todo',
        due_date: parsed.dueDate,
        due_time: parsed.dueTime,
        created_at: new Date().toISOString(),
        subtasks: parsed.subtasks,
        source: 'telegram',
      };

      const { error } = await supabase.from('tasks').insert(newRow);
      if (error) {
        await tgCall('sendMessage', {
          chat_id: chatId,
          text: `⚠️ Не удалось сохранить задачу: ${error.message}`,
        });
        return new Response(JSON.stringify({ ok: false, error }), { headers: CORS_HEADERS });
      }

      // Insert live notification for dashboard bell
      await supabase.from('notifications').insert({
        id: `notif-tg-${Date.now()}`,
        title: `Новая задача из Telegram · ${formatAssigneesRu(parsed.assigneeIds)}`,
        subtitle: parsed.title,
        category: parsed.priority === 'urgent' ? 'urgent' : 'info',
        urgent_tag: parsed.priority === 'urgent',
        unread: true,
        avatar_key: parsed.assigneeIds[0],
        linked_task_id: taskId,
      });

      const projName = projects.find((p) => p.id === parsed.projectId)?.name ?? 'Запуск сайта';

      // Reply to sender with quick edit/multi-assignee toggle buttons
      await tgCall('sendMessage', {
        chat_id: chatId,
        text: buildTaskCardText(newRow, projName),
        parse_mode: 'HTML',
        reply_markup: buildTaskKeyboard(taskId, parsed.assigneeIds, false),
      });

      // Notify EVERY assigned member in DM if linked and not the sender themselves
      for (const memberId of parsed.assigneeIds) {
        await notifyMember(
          memberId,
          buildTaskCardText(newRow, projName, '📌 Вам поставили новую задачу'),
          buildTaskKeyboard(taskId, parsed.assigneeIds, true),
          chatId
        );
      }
    }

    return new Response(JSON.stringify({ ok: true }), {
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  } catch (err) {
    return new Response(JSON.stringify({ ok: false, error: String(err) }), {
      status: 500,
      headers: { ...CORS_HEADERS, 'Content-Type': 'application/json' },
    });
  }
});
