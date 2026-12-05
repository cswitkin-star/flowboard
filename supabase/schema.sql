-- Flowboard database schema (reference copy of what is live in Supabase).
-- Contains no secrets. Keep in sync with the live database when it changes.

create table public.boards (
  id         uuid primary key default gen_random_uuid(),
  name       text not null check (char_length(name) between 1 and 100),
  owner_id   uuid not null default auth.uid() references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);
create index boards_owner_idx on public.boards (owner_id, created_at);

create table public.cards (
  id          uuid primary key default gen_random_uuid(),
  board_id    uuid not null references public.boards(id) on delete cascade,
  title       text not null check (char_length(title) between 1 and 200),
  description text not null default '' check (char_length(description) <= 2000),
  priority    text not null default 'Medium' check (priority in ('High', 'Medium', 'Low')),
  due_date    date,
  column_id   text not null default 'todo' check (column_id in ('backlog', 'todo', 'in-progress', 'done')),
  created_by  uuid default auth.uid() references auth.users(id) on delete set null,
  created_at  timestamptz not null default now()
);
create index cards_board_column_created_idx on public.cards (board_id, column_id, created_at);
create index cards_created_by_idx on public.cards (created_by);

-- Row Level Security: a user can only see and change their own boards,
-- and the cards on those boards. Signed-out visitors have no access.
alter table public.boards enable row level security;
alter table public.cards  enable row level security;

create policy boards_select on public.boards for select to authenticated
  using ((select auth.uid()) = owner_id);
create policy boards_insert on public.boards for insert to authenticated
  with check ((select auth.uid()) = owner_id);
create policy boards_update on public.boards for update to authenticated
  using ((select auth.uid()) = owner_id) with check ((select auth.uid()) = owner_id);
create policy boards_delete on public.boards for delete to authenticated
  using ((select auth.uid()) = owner_id);

create policy cards_select on public.cards for select to authenticated
  using (exists (select 1 from public.boards b where b.id = cards.board_id and b.owner_id = (select auth.uid())));
create policy cards_insert on public.cards for insert to authenticated
  with check (created_by = (select auth.uid())
    and exists (select 1 from public.boards b where b.id = cards.board_id and b.owner_id = (select auth.uid())));
create policy cards_update on public.cards for update to authenticated
  using (exists (select 1 from public.boards b where b.id = cards.board_id and b.owner_id = (select auth.uid())))
  with check (exists (select 1 from public.boards b where b.id = cards.board_id and b.owner_id = (select auth.uid())));
create policy cards_delete on public.cards for delete to authenticated
  using (exists (select 1 from public.boards b where b.id = cards.board_id and b.owner_id = (select auth.uid())));

-- Least-privilege grants (migration: harden_boards_cards_privileges).
-- Signed-in users get read/create/delete, and may only edit the listed columns.
-- TRUNCATE/TRIGGER/REFERENCES are removed (TRUNCATE ignores RLS); signed-out users get nothing.
revoke truncate, trigger, references on public.boards, public.cards from authenticated;
revoke all on public.boards, public.cards from anon;
revoke update on public.boards from authenticated;
grant  update (name) on public.boards to authenticated;
revoke update on public.cards from authenticated;
grant  update (title, description, priority, due_date, column_id) on public.cards to authenticated;
