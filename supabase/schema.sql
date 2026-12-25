-- Chạy trong SQL Editor của dự án Supabase. Có thể chạy lại khi cài đặt.
begin;

create table if not exists public.quiz_profiles (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  nickname text not null check (
    char_length(nickname) between 1 and 24
    and nickname = btrim(nickname) and nickname ~ '[^[:space:]]'
    and nickname !~ '[[:cntrl:]]'
  )
);

create table if not exists public.quiz_attempts (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  attempt_id uuid not null default gen_random_uuid(),
  exam_id text not null check (char_length(exam_id) between 1 and 100),
  exam_title text not null check (char_length(exam_title) between 1 and 100),
  subject text not null check (char_length(subject) between 1 and 60),
  semester smallint not null check (semester in (1, 2)),
  section text not null check (section in ('all', 'mcq', 'tf', 'short', 'essay')),
  score integer not null check (score >= 0),
  total_count integer not null check (total_count > 0),
  correct_count integer not null check (correct_count between 0 and total_count),
  duration_seconds integer not null check (duration_seconds >= 0),
  completed_at timestamptz not null default now(),
  primary key (user_id, attempt_id)
);

create index if not exists quiz_attempts_history
  on public.quiz_attempts (user_id, completed_at desc, attempt_id desc);

alter table public.quiz_profiles enable row level security;
alter table public.quiz_attempts enable row level security;

-- Khách không có quyền trên hai bảng. Chỉ được đổi biệt danh, không sửa điểm đã lưu.
revoke all on public.quiz_profiles, public.quiz_attempts from public, anon, authenticated;
grant select, insert, update (nickname) on public.quiz_profiles to authenticated;
grant select, insert on public.quiz_attempts to authenticated;

drop policy if exists quiz_profiles_read_own on public.quiz_profiles;
create policy quiz_profiles_read_own on public.quiz_profiles
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists quiz_profiles_create_own on public.quiz_profiles;
create policy quiz_profiles_create_own on public.quiz_profiles
  for insert to authenticated with check (user_id = (select auth.uid()));

drop policy if exists quiz_profiles_edit_own on public.quiz_profiles;
create policy quiz_profiles_edit_own on public.quiz_profiles
  for update to authenticated using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists quiz_attempts_read_own on public.quiz_attempts;
create policy quiz_attempts_read_own on public.quiz_attempts
  for select to authenticated using (user_id = (select auth.uid()));

drop policy if exists quiz_attempts_create_own on public.quiz_attempts;
create policy quiz_attempts_create_own on public.quiz_attempts
  for insert to authenticated with check (user_id = (select auth.uid()));

commit;
