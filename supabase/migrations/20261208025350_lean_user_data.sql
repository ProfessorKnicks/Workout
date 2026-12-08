create table if not exists public.lean_user_data (
  user_id uuid primary key references auth.users (id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.lean_user_data enable row level security;

grant select, insert, update, delete on public.lean_user_data to authenticated;

create policy "Users can read their own LEAN data"
  on public.lean_user_data for select
  to authenticated
  using ((select auth.uid()) = user_id);

create policy "Users can create their own LEAN data"
  on public.lean_user_data for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Users can update their own LEAN data"
  on public.lean_user_data for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Users can delete their own LEAN data"
  on public.lean_user_data for delete
  to authenticated
  using ((select auth.uid()) = user_id);
