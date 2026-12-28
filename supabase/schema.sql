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

create unique index if not exists quiz_profiles_nickname_ci on public.quiz_profiles (lower(btrim(nickname)));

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

alter table public.quiz_attempts add column if not exists responses jsonb;
alter table public.quiz_attempts add column if not exists verified boolean;

create index if not exists quiz_attempts_history
  on public.quiz_attempts (user_id, completed_at desc, attempt_id desc);

-- Lượt cũ không có thống kê trắc nghiệm riêng vẫn được tính điểm.
alter table public.quiz_attempts add column if not exists mcq_pct numeric
  check (mcq_pct between 0 and 100);

create index if not exists quiz_attempts_ranking
  on public.quiz_attempts (subject, exam_id, user_id, score desc, duration_seconds)
  where section = 'all';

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

-- Supabase cũng cấp role authenticated cho tài khoản ẩn danh.
-- Chính sách restrictive bắt buộc đồng thời với các chính sách sở hữu dòng ở trên.
drop policy if exists quiz_profiles_permanent on public.quiz_profiles;
create policy quiz_profiles_permanent on public.quiz_profiles
  as restrictive for all to authenticated
  using ((select auth.jwt()->>'is_anonymous') = 'false')
  with check ((select auth.jwt()->>'is_anonymous') = 'false');

drop policy if exists quiz_attempts_permanent on public.quiz_attempts;
create policy quiz_attempts_permanent on public.quiz_attempts
  as restrictive for all to authenticated
  using ((select auth.jwt()->>'is_anonymous') = 'false')
  with check ((select auth.jwt()->>'is_anonymous') = 'false');

-- Chỉ công bố kết quả xếp hạng cho người đã đăng nhập. Giữ nguyên RLS
-- trên hồ sơ và lịch sử, không trả mã người dùng hoặc chi tiết từng lượt.
create schema if not exists quiz_private;
revoke all on schema quiz_private from public, anon;
grant usage on schema quiz_private to authenticated;

create or replace function quiz_private.leaderboard(
  p_subject text, p_exam_ids text[], p_exam_id text, p_fastest boolean
) returns jsonb
language sql stable security definer set search_path = ''
as $$
  with best as (
    -- Ưu tiên lượt nhanh nhất đạt 80%. Nếu chưa đạt thì lấy lượt tốt
    -- nhất để hiển thị tiến độ cá nhân, giao diện loại khỏi bảng tốc độ.
    select distinct on (a.user_id, a.exam_id)
      a.user_id, a.score, a.duration_seconds, a.mcq_pct
    from public.quiz_attempts a
    where (select auth.uid()) is not null
      and (select auth.jwt()->>'is_anonymous') = 'false'
      and a.verified is not false and a.section = 'all' and a.subject = p_subject
      and a.exam_id = any (p_exam_ids) and a.exam_id not like '%-random'
      and (p_exam_id = 'all' or a.exam_id = p_exam_id)
      and (not p_fastest or p_exam_id <> 'all')
    order by a.user_id, a.exam_id,
      case when p_fastest and a.mcq_pct >= 80 then a.duration_seconds end nulls last,
      a.score desc, a.duration_seconds, a.completed_at, a.attempt_id
  ), totals as (
    select user_id, sum(score) as points, sum(duration_seconds) as seconds,
           count(*) as done, max(mcq_pct) as pct
    from best group by user_id
  )
  select coalesce(jsonb_agg(
    jsonb_build_object(
      'name', p.nickname, 'score', t.points, 'timeSec', t.seconds,
      'isYou', t.user_id = (select auth.uid())
    ) || case when p_exam_id = 'all'
      then jsonb_build_object('examsDone', t.done, 'totalExams', cardinality(p_exam_ids))
      else jsonb_build_object('mcqPct', t.pct) end
    order by case when p_fastest then t.seconds end,
             t.points desc, t.seconds, p.nickname, t.user_id
  ), '[]'::jsonb)
  from totals t join public.quiz_profiles p on p.user_id = t.user_id;
$$;

revoke all on function quiz_private.leaderboard(text, text[], text, boolean) from public, anon;
grant execute on function quiz_private.leaderboard(text, text[], text, boolean) to authenticated;

create or replace function public.quiz_leaderboard(
  p_subject text, p_exam_ids text[], p_exam_id text, p_fastest boolean default false
) returns jsonb
language sql stable security invoker set search_path = ''
as $$
  select quiz_private.leaderboard(p_subject, p_exam_ids, p_exam_id, p_fastest);
$$;

revoke all on function public.quiz_leaderboard(text, text[], text, boolean) from public, anon;
grant execute on function public.quiz_leaderboard(text, text[], text, boolean) to authenticated;

commit;
