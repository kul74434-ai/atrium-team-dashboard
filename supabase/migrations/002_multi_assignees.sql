-- Add multi-assignee support (array of member IDs: olya, alina, vitya)
alter table public.tasks
  add column if not exists assignee_ids text[];

update public.tasks
  set assignee_ids = array[assignee_id]
  where assignee_ids is null or array_length(assignee_ids, 1) is null;

alter table public.tasks
  alter column assignee_ids set default array['olya']::text[],
  alter column assignee_ids set not null;
