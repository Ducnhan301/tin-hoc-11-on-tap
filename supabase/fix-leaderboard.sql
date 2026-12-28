-- Chạy sau schema.sql hiện tại. Không sửa hay xóa lượt cũ.
-- Nếu cài lại schema.sql, chạy lại tệp này ngay sau đó để khôi phục bộ lọc xếp hạng.
begin;

-- Đối chiếu với danh mục đề, không dùng tổng số câu do trình duyệt khai làm trần.
-- Khi thêm đề, cập nhật số câu theo thứ tự trắc nghiệm, đúng/sai, ngắn, tự luận.
create or replace function quiz_private.valid_attempt(a public.quiz_attempts)
returns boolean language plpgsql immutable security invoker set search_path = ''
as $$
declare
  counts integer[];
  n integer;
  tf integer;
  c integer := a.correct_count;
  mcq_right integer;
  partial_slots integer;
  ramp integer;
  ceiling_score integer;
begin
  if a.semester <> 1 then return false; end if;
  counts := case
    when a.subject = 'Sinh học' and a.exam_id in ('sinh-hoc-hk1-01','sinh-hoc-hk1-01-random') then array[60,5,39,0]
    when a.subject = 'Tin học' and
      (a.exam_id ~ '^tin-[1-5]$' or a.exam_id = 'tin-1-random') then array[16,3,0,3]
    when a.subject = 'Toán' and
      (a.exam_id ~ '^toan-hk1-(0[1-9]|10)$' or a.exam_id = 'toan-hk1-01-random') then array[12,4,6,0]
    when a.subject = 'Toán' and a.exam_id = 'toan-hk1-11' then array[30,7,13,16]
    when a.subject = 'Lịch sử' and a.exam_id = 'lich-su-hk1-01' then array[11,0,0,0]
    when a.subject = 'Lịch sử' and a.exam_id = 'lich-su-hk1-02' then array[0,6,0,0]
    when a.subject = 'Lịch sử' and a.exam_id = 'lich-su-hk1-03' then array[24,0,0,0]
    when a.subject = 'Lịch sử' and a.exam_id = 'lich-su-hk1-01-random' then array[35,6,0,0]
    when a.subject = 'Hóa học' and a.exam_id in ('hoa-hoc-hk1-01','hoa-hoc-hk1-01-random') then array[58,5,22,0]
    when a.subject = 'Tiếng Anh' and a.exam_id in ('tieng-anh-hk1-01','tieng-anh-hk1-01-random') then array[36,0,0,0]
    when a.subject = 'Địa lí' and a.exam_id in ('dia-li-hk1-01','dia-li-hk1-01-random') then array[60,10,1,0]
    when a.subject = 'GDKT&PL' and a.exam_id in ('gdktpl-hk1-01','gdktpl-hk1-01-random') then array[62,13,0,0]
  end;
  if counts is null then return false; end if;
  n := case a.section
    when 'all' then counts[1] + counts[2] + counts[3] + counts[4]
    when 'mcq' then counts[1] when 'tf' then counts[2]
    when 'short' then counts[3] when 'essay' then counts[4] else 0 end;
  -- Ít nhất nửa giây mỗi câu, làm tròn lên. Mốc này áp dụng cho cả chế độ tự chuyển.
  if n <= 0 or a.total_count <> n or c not between 0 and n
     or a.duration_seconds < (n + 1) / 2 then return false; end if;

  tf := case when a.section in ('all','tf') then counts[2] else 0 end;
  partial_slots := least(tf, n - c);
  -- Lượt cũ có thể thiếu tỉ lệ trắc nghiệm. Nếu có, phải suy ra được số câu
  -- trắc nghiệm đúng nguyên và phù hợp tổng số câu đúng của lượt đó.
  if a.mcq_pct is not null then
    if a.section <> 'all' or counts[1] = 0 or a.mcq_pct not between 0 and 100 then return false; end if;
    mcq_right := round(a.mcq_pct * counts[1] / 100);
    if abs(a.mcq_pct * counts[1] - 100 * mcq_right) > 0.00001
       or c - mcq_right not between 0 and n - counts[1] then return false; end if;
    partial_slots := least(tf, n - counts[1] - (c - mcq_right));
  end if;

  -- recordResult: chuỗi dài nhất khi c câu đúng liên tiếp. Thưởng theo chuỗi
  -- TRƯỚC câu hiện tại: 0, 10, 20, 30, 40, 50, 50,... Đúng/sai chưa đủ
  -- 4 ý không tăng c nhưng có thể nhận 0, 10, 25 hoặc 50 điểm.
  ramp := least(c, 5);
  ceiling_score := 100*c + 5*ramp*(ramp-1) + 50*(c-ramp) + 50*partial_slots;
  return a.score between 100*c and ceiling_score
    and a.score % (case when partial_slots > 0 then 5 else 10 end) = 0
    and (c <> n or a.score = ceiling_score);
end;
$$;
revoke all on function quiz_private.valid_attempt(public.quiz_attempts) from public, anon, authenticated;

create or replace function quiz_private.guard_attempt()
returns trigger language plpgsql security definer set search_path = ''
as $$
begin
  if auth.uid() is null or auth.uid() is distinct from new.user_id
     or (auth.jwt()->>'is_anonymous') is distinct from 'false' then
    raise sqlstate 'PT403' using message = 'quiz_attempt_login';
  end if;
  if quiz_private.valid_attempt(new) is not true then
    raise sqlstate 'PT422' using message = 'quiz_attempt_invalid';
  end if;
  -- Tuần tự hóa các tab cùng tài khoản. Đo cửa sổ 60 giây sau khi lấy khóa.
  perform pg_advisory_xact_lock(hashtextextended('quiz_attempts:' || new.user_id::text, 0));
  new.completed_at := clock_timestamp();
  -- Gửi lại cùng mã sau khi mất mạng vẫn được đi tới ON CONFLICT DO NOTHING.
  if (select count(*) from public.quiz_attempts a
      where a.user_id = new.user_id and a.completed_at > new.completed_at - interval '1 minute'
        and a.completed_at <= new.completed_at) >= 20
     and not exists (select 1 from public.quiz_attempts a
                     where a.user_id = new.user_id and a.attempt_id = new.attempt_id) then
    raise sqlstate 'PT429' using message = 'quiz_attempt_limit';
  end if;
  return new;
end;
$$;
revoke all on function quiz_private.guard_attempt() from public, anon, authenticated;
create or replace trigger guard_quiz_attempt
  before insert on public.quiz_attempts
  for each row execute function quiz_private.guard_attempt();

-- Loại lượt cũ không hợp lệ trước khi chọn lượt tốt nhất. Lịch sử cá nhân vẫn nguyên.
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
      and a.section = 'all' and a.subject = p_subject
      and a.completed_at <= now() and quiz_private.valid_attempt(a)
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

commit;
