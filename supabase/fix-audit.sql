-- Nâng cấp riêng cho dự án đã cài đủ bốn tệp V1 tại b485244, có hoặc chưa có bản vá Sinh.
-- Sao lưu và kiểm tra bản sao trước. Chạy cả tệp trong một lần ở SQL Editor.
-- Cài mới dùng bốn tệp gốc theo README. Không dùng bản vá V1 để ghi đè ngân hàng đời sau.
begin;
set local lock_timeout = '5s';

-- Dừng nếu dự án chưa có đầy đủ các chức năng cần nâng cấp.
do $audit$
begin
  if to_regprocedure('quiz_private.valid_attempt(public.quiz_attempts)') is null
     or to_regprocedure('quiz_private.guard_attempt()') is null
     or to_regprocedure('quiz_private.leaderboard(text,text[],text,boolean)') is null
     or to_regprocedure('quiz_private.weekly_bank_v1(text)') is null
     or to_regprocedure('quiz_private.weekly_start(text,date,text[])') is null
     or to_regprocedure('quiz_private.weekly_finish(uuid,text[])') is null
     or to_regprocedure('quiz_private.weekly_board(text,boolean,uuid)') is null
     or to_regprocedure('quiz_duels.bank_v1(text)') is null
     or to_regprocedure('quiz_duels.preview(uuid)') is null
     or to_regprocedure('quiz_duels.play(text,jsonb)') is null then
    raise exception 'Thiếu hàm V1. Kiểm tra lại các tệp đã cài theo README.';
  end if;
end;
$audit$;

-- Chỉ thay ràng buộc của V1. Tên khác dự kiến sẽ gây lỗi và hủy toàn giao dịch.
-- Không xóa trận. Khi xóa chủ trận, mã chủ và liên kết đến lượt tuần được bỏ độc lập.
-- Cả hai thứ tự xóa hồ sơ và lượt tuần đều phải hợp lệ.
alter table quiz_duels.matches
  drop constraint matches_host_fkey,
  drop constraint matches_source_run_fkey,
  drop constraint matches_check,
  alter column host drop not null,
  add constraint matches_host_fkey foreign key (host)
    references public.quiz_profiles(user_id) on delete set null,
  add constraint matches_source_run_fkey foreign key (source_run)
    references quiz_private.weekly_runs(run_id) on delete set null,
  add constraint matches_check check ((exam is not null and monday is null and source_run is null) or
                                      (exam is null and monday is not null));

-- Chỉ xóa lượt tham gia của hồ sơ bị xóa. Không đụng tới người chơi khác.
alter table quiz_duels.players
  drop constraint players_player_fkey,
  add constraint players_player_fkey foreign key (player)
    references public.quiz_profiles(user_id) on delete cascade;


create unique index if not exists quiz_profiles_nickname_ci on public.quiz_profiles (lower(btrim(nickname)));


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



-- Vé bắt đầu theo giờ máy chủ. Giới hạn tối đa 20 vé gần nhất mỗi tài khoản.
alter table public.quiz_attempts add column if not exists responses jsonb;
alter table public.quiz_attempts add column if not exists verified boolean;
create table if not exists quiz_private.practice_clocks (
  owner_id uuid not null references auth.users(id) on delete cascade,
  slot integer not null check(slot between 0 and 19),
  attempt_id uuid not null, exam text not null, started_at timestamptz not null,
  primary key(owner_id, slot)
);
alter table quiz_private.practice_clocks enable row level security;
revoke all on quiz_private.practice_clocks from public,anon,authenticated;

create or replace function quiz_private.practice_start(p_exam text)
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  ticket uuid := gen_random_uuid();
  pos integer;
begin
  if uid is null or (auth.jwt()->>'is_anonymous') is distinct from 'false' then
    raise sqlstate 'PT403' using message='quiz_attempt_login';
  end if;
  if p_exam is null or p_exam !~ '^[a-z0-9-]{1,80}$' then raise exception 'invalid_exam'; end if;
  perform pg_advisory_xact_lock(hashtextextended('quiz_attempts:' || uid::text, 0));
  if (select count(*) from quiz_private.practice_clocks where owner_id=uid and started_at>clock_timestamp()-interval '1 minute')>=20 then
    raise sqlstate 'PT429' using message='quiz_attempt_limit';
  end if;
  select g into pos from generate_series(0,19) g
    left join quiz_private.practice_clocks c on c.owner_id=uid and c.slot=g
    order by c.started_at nulls first,g limit 1;
  insert into quiz_private.practice_clocks(owner_id,slot,attempt_id,exam,started_at)
    values(uid,pos,ticket,p_exam,clock_timestamp())
    on conflict(owner_id,slot) do update set attempt_id=excluded.attempt_id,exam=excluded.exam,started_at=excluded.started_at;
  return ticket;
end;
$$;
revoke all on function quiz_private.practice_start(text) from public,anon,authenticated;
grant execute on function quiz_private.practice_start(text) to authenticated;
create or replace function public.quiz_practice_start(p_exam text)
returns uuid language sql security invoker set search_path = ''
as $$select quiz_private.practice_start(p_exam)$$;
revoke all on function public.quiz_practice_start(text) from public,anon,authenticated;
grant execute on function public.quiz_practice_start(text) to authenticated;

-- Khóa gốc do scripts/practice-bank.cjs sinh. Không lưu bài tự luận hoặc lựa chọn của học sinh.
create or replace function quiz_private.practice_bank(p_exam text)
returns jsonb language sql immutable security invoker set search_path = ''
as $$
  select case p_exam
    -- BEGIN PRACTICE
    when 'tin-1' then $practice${"subject":"Tin học","shape":[16,3,0,3],"keys":{"m1":"m1","m2":"m2","m3":"m0","m4":"m0","m5":"m1","m6":"m1","m7":"m1","m8":"m2","m9":"m0","m10":"m2","m11":"m1","m12":"m2","m13":"m0","m14":"m1","m15":"m0","m16":"m0","t1":"t1101","t2":"t1101","t3":"t1011","e1":"e","e2":"e","e3":"e"}}$practice$::jsonb
    when 'tin-2' then $practice${"subject":"Tin học","shape":[16,3,0,3],"keys":{"tin-2-mc-01":"m2","tin-2-mc-02":"m0","tin-2-mc-03":"m1","tin-2-mc-04":"m1","tin-2-mc-05":"m3","tin-2-mc-06":"m0","tin-2-mc-07":"m1","tin-2-mc-08":"m2","tin-2-mc-09":"m0","tin-2-mc-10":"m3","tin-2-mc-11":"m2","tin-2-mc-12":"m1","tin-2-mc-13":"m0","tin-2-mc-14":"m3","tin-2-mc-15":"m2","tin-2-mc-16":"m1","tin-2-tf-01":"t1100","tin-2-tf-02":"t1101","tin-2-tf-03":"t1010","tin-2-essay-01":"e","tin-2-essay-02":"e","tin-2-essay-03":"e"}}$practice$::jsonb
    when 'tin-3' then $practice${"subject":"Tin học","shape":[16,3,0,3],"keys":{"tin-3-mc-01":"m2","tin-3-mc-02":"m0","tin-3-mc-03":"m1","tin-3-mc-04":"m2","tin-3-mc-05":"m3","tin-3-mc-06":"m1","tin-3-mc-07":"m0","tin-3-mc-08":"m3","tin-3-mc-09":"m1","tin-3-mc-10":"m0","tin-3-mc-11":"m2","tin-3-mc-12":"m1","tin-3-mc-13":"m3","tin-3-mc-14":"m0","tin-3-mc-15":"m2","tin-3-mc-16":"m1","tin-3-tf-01":"t1011","tin-3-tf-02":"t1011","tin-3-tf-03":"t1010","tin-3-essay-01":"e","tin-3-essay-02":"e","tin-3-essay-03":"e"}}$practice$::jsonb
    when 'tin-4' then $practice${"subject":"Tin học","shape":[16,3,0,3],"keys":{"tin-4-mc-01":"m1","tin-4-mc-02":"m0","tin-4-mc-03":"m1","tin-4-mc-04":"m3","tin-4-mc-05":"m2","tin-4-mc-06":"m0","tin-4-mc-07":"m1","tin-4-mc-08":"m0","tin-4-mc-09":"m1","tin-4-mc-10":"m2","tin-4-mc-11":"m3","tin-4-mc-12":"m2","tin-4-mc-13":"m0","tin-4-mc-14":"m3","tin-4-mc-15":"m1","tin-4-mc-16":"m2","tin-4-tf-01":"t1100","tin-4-tf-02":"t1010","tin-4-tf-03":"t1011","tin-4-essay-01":"e","tin-4-essay-02":"e","tin-4-essay-03":"e"}}$practice$::jsonb
    when 'tin-5' then $practice${"subject":"Tin học","shape":[16,3,0,3],"keys":{"tin-5-mc-01":"m1","tin-5-mc-02":"m0","tin-5-mc-03":"m0","tin-5-mc-04":"m1","tin-5-mc-05":"m2","tin-5-mc-06":"m1","tin-5-mc-07":"m1","tin-5-mc-08":"m1","tin-5-mc-09":"m2","tin-5-mc-10":"m0","tin-5-mc-11":"m1","tin-5-mc-12":"m1","tin-5-mc-13":"m2","tin-5-mc-14":"m0","tin-5-mc-15":"m2","tin-5-mc-16":"m3","tin-5-tf-01":"t1011","tin-5-tf-02":"t1011","tin-5-tf-03":"t1011","tin-5-essay-01":"e","tin-5-essay-02":"e","tin-5-essay-03":"e"}}$practice$::jsonb
    when 'toan-hk1-01' then $practice${"subject":"Toán","shape":[12,4,6,0],"keys":{"toan-01-1-1":"m1","toan-01-1-2":"m1","toan-01-1-3":"m3","toan-01-1-4":"m3","toan-01-1-5":"m0","toan-01-1-6":"m0","toan-01-1-7":"m1","toan-01-1-8":"m2","toan-01-1-9":"m2","toan-01-1-10":"m0","toan-01-1-11":"m2","toan-01-1-12":"m1","toan-01-2-1":"t0110","toan-01-2-2":"t1100","toan-01-2-3":"t0110","toan-01-2-4":"t1101","toan-01-3-1":"s25/1","toan-01-3-2":"s23/1","toan-01-3-3":"s207/100","toan-01-3-4":"s5/1","toan-01-3-5":"s40/1","toan-01-3-6":"s208/1"}}$practice$::jsonb
    when 'toan-hk1-02' then $practice${"subject":"Toán","shape":[12,4,6,0],"keys":{"toan-02-1-1":"m1","toan-02-1-2":"m2","toan-02-1-3":"m3","toan-02-1-4":"m0","toan-02-1-5":"m2","toan-02-1-6":"m0","toan-02-1-7":"m3","toan-02-1-8":"m1","toan-02-1-9":"m0","toan-02-1-10":"m3","toan-02-1-11":"m1","toan-02-1-12":"m2","toan-02-2-1":"t1101","toan-02-2-2":"t0111","toan-02-2-3":"t1101","toan-02-2-4":"t1010","toan-02-3-1":"s49/25","toan-02-3-2":"s-119/1","toan-02-3-3":"s43/1","toan-02-3-4":"s40/1","toan-02-3-5":"s4/1","toan-02-3-6":"s24/1"}}$practice$::jsonb
    when 'toan-hk1-03' then $practice${"subject":"Toán","shape":[12,4,6,0],"keys":{"toan-03-1-1":"m3","toan-03-1-2":"m1","toan-03-1-3":"m2","toan-03-1-4":"m0","toan-03-1-5":"m2","toan-03-1-6":"m3","toan-03-1-7":"m0","toan-03-1-8":"m1","toan-03-1-9":"m0","toan-03-1-10":"m1","toan-03-1-11":"m1","toan-03-1-12":"m2","toan-03-2-1":"t1101","toan-03-2-2":"t1100","toan-03-2-3":"t0101","toan-03-2-4":"t1110","toan-03-3-1":"s51/50","toan-03-3-2":"s15/2","toan-03-3-3":"s6/1","toan-03-3-4":"s2/1","toan-03-3-5":"s32/1","toan-03-3-6":"s89/50"}}$practice$::jsonb
    when 'toan-hk1-04' then $practice${"subject":"Toán","shape":[12,4,6,0],"keys":{"toan-04-1-1":"m2","toan-04-1-2":"m3","toan-04-1-3":"m3","toan-04-1-4":"m3","toan-04-1-5":"m3","toan-04-1-6":"m0","toan-04-1-7":"m3","toan-04-1-8":"m2","toan-04-1-9":"m1","toan-04-1-10":"m3","toan-04-1-11":"m0","toan-04-1-12":"m1","toan-04-2-1":"t1110","toan-04-2-2":"t0101","toan-04-2-3":"t1001","toan-04-2-4":"t1010","toan-04-3-1":"s25/1","toan-04-3-2":"s11/1","toan-04-3-3":"s8/1","toan-04-3-4":"s251/10","toan-04-3-5":"s8/1","toan-04-3-6":"s110/1"}}$practice$::jsonb
    when 'toan-hk1-05' then $practice${"subject":"Toán","shape":[12,4,6,0],"keys":{"toan-05-1-1":"m0","toan-05-1-2":"m0","toan-05-1-3":"m2","toan-05-1-4":"m1","toan-05-1-5":"m2","toan-05-1-6":"m0","toan-05-1-7":"m3","toan-05-1-8":"m0","toan-05-1-9":"m1","toan-05-1-10":"m3","toan-05-1-11":"m3","toan-05-1-12":"m1","toan-05-2-1":"t1101","toan-05-2-2":"t1110","toan-05-2-3":"t0011","toan-05-2-4":"t1101","toan-05-3-1":"s500/1","toan-05-3-2":"s3/25","toan-05-3-3":"s55/1","toan-05-3-4":"s45/1","toan-05-3-5":"s144/5","toan-05-3-6":"s13/25"}}$practice$::jsonb
    when 'toan-hk1-06' then $practice${"subject":"Toán","shape":[12,4,6,0],"keys":{"toan-06-1-1":"m0","toan-06-1-2":"m3","toan-06-1-3":"m3","toan-06-1-4":"m0","toan-06-1-5":"m0","toan-06-1-6":"m1","toan-06-1-7":"m0","toan-06-1-8":"m1","toan-06-1-9":"m2","toan-06-1-10":"m2","toan-06-1-11":"m0","toan-06-1-12":"m0","toan-06-2-1":"t0100","toan-06-2-2":"t1001","toan-06-2-3":"t1001","toan-06-2-4":"t1101","toan-06-3-1":"s20/1","toan-06-3-2":"s14/1","toan-06-3-3":"s17/5","toan-06-3-4":"s21/5","toan-06-3-5":"s56/1","toan-06-3-6":"s17/5"}}$practice$::jsonb
    when 'toan-hk1-07' then $practice${"subject":"Toán","shape":[12,4,6,0],"keys":{"toan-07-1-1":"m1","toan-07-1-2":"m2","toan-07-1-3":"m0","toan-07-1-4":"m1","toan-07-1-5":"m3","toan-07-1-6":"m2","toan-07-1-7":"m0","toan-07-1-8":"m2","toan-07-1-9":"m3","toan-07-1-10":"m0","toan-07-1-11":"m2","toan-07-1-12":"m3","toan-07-2-1":"t1100","toan-07-2-2":"t0101","toan-07-2-3":"t1110","toan-07-2-4":"t1100","toan-07-3-1":"s-7/2","toan-07-3-2":"s2/1","toan-07-3-3":"s182/5","toan-07-3-4":"s300/1","toan-07-3-5":"s234/5","toan-07-3-6":"s22/5"}}$practice$::jsonb
    when 'toan-hk1-08' then $practice${"subject":"Toán","shape":[12,4,6,0],"keys":{"toan-08-1-1":"m0","toan-08-1-2":"m0","toan-08-1-3":"m2","toan-08-1-4":"m1","toan-08-1-5":"m2","toan-08-1-6":"m1","toan-08-1-7":"m3","toan-08-1-8":"m3","toan-08-1-9":"m0","toan-08-1-10":"m1","toan-08-1-11":"m3","toan-08-1-12":"m1","toan-08-2-1":"t0101","toan-08-2-2":"t1100","toan-08-2-3":"t0011","toan-08-2-4":"t0111","toan-08-3-1":"s15/1","toan-08-3-2":"s20/1","toan-08-3-3":"s3/1","toan-08-3-4":"s5/4","toan-08-3-5":"s933/1","toan-08-3-6":"s28/1"}}$practice$::jsonb
    when 'toan-hk1-09' then $practice${"subject":"Toán","shape":[12,4,6,0],"keys":{"toan-09-1-1":"m2","toan-09-1-2":"m1","toan-09-1-3":"m2","toan-09-1-4":"m3","toan-09-1-5":"m3","toan-09-1-6":"m1","toan-09-1-7":"m2","toan-09-1-8":"m3","toan-09-1-9":"m0","toan-09-1-10":"m1","toan-09-1-11":"m0","toan-09-1-12":"m2","toan-09-2-1":"t1110","toan-09-2-2":"t0101","toan-09-2-3":"t0111","toan-09-2-4":"t1011","toan-09-3-1":"s55/1","toan-09-3-2":"s471/1","toan-09-3-3":"s8/1","toan-09-3-4":"s59/50","toan-09-3-5":"s30/1","toan-09-3-6":"s49/10"}}$practice$::jsonb
    when 'toan-hk1-10' then $practice${"subject":"Toán","shape":[12,4,6,0],"keys":{"toan-10-1-1":"m1","toan-10-1-2":"m0","toan-10-1-3":"m2","toan-10-1-4":"m0","toan-10-1-5":"m1","toan-10-1-6":"m3","toan-10-1-7":"m0","toan-10-1-8":"m2","toan-10-1-9":"m0","toan-10-1-10":"m0","toan-10-1-11":"m1","toan-10-1-12":"m1","toan-10-2-1":"t1100","toan-10-2-2":"t0110","toan-10-2-3":"t1000","toan-10-2-4":"t0110","toan-10-3-1":"s52/5","toan-10-3-2":"s671/100","toan-10-3-3":"s10/1","toan-10-3-4":"s3/10","toan-10-3-5":"s6/1","toan-10-3-6":"s84/1"}}$practice$::jsonb
    when 'toan-hk1-11' then $practice${"subject":"Toán","shape":[30,7,13,16],"keys":{"toan-11-1-1":"m1","toan-11-1-2":"m1","toan-11-1-3":"m0","toan-11-1-4":"m2","toan-11-1-5":"m2","toan-11-1-6":"m2","toan-11-1-7":"m1","toan-11-1-8":"m0","toan-11-1-9":"m1","toan-11-1-10":"m2","toan-11-1-11":"m3","toan-11-1-12":"m3","toan-11-1-13":"m1","toan-11-1-14":"m1","toan-11-1-15":"m23","toan-11-1-16":"m2","toan-11-1-17":"m0","toan-11-1-18":"m0","toan-11-1-19":"m1","toan-11-1-20":"m3","toan-11-1-21":"m2","toan-11-1-22":"m1","toan-11-1-23":"m0","toan-11-1-24":"m2","toan-11-1-25":"m3","toan-11-1-26":"m0","toan-11-1-27":"m0","toan-11-1-28":"m1","toan-11-1-29":"m3","toan-11-1-30":"m2","toan-11-2-1":"t1011","toan-11-2-2":"t1011","toan-11-2-3":"t1011","toan-11-2-4":"t1001","toan-11-2-5":"t1011","toan-11-2-6":"t1011","toan-11-2-7":"t1110","toan-11-3-1":"s-1/2","toan-11-3-2":"s-1/2","toan-11-3-3":"s15/23","toan-11-3-4":"s24/1","toan-11-3-5":"s32/1","toan-11-3-6":"s558/1","toan-11-3-7":"s7/1","toan-11-3-8":"s10/1","toan-11-3-9":"s-1/1","toan-11-3-10":"s2/1","toan-11-3-11":"s2/1","toan-11-3-12":"s1/3","toan-11-3-13":"s1/4","toan-11-4-1":"e","toan-11-4-2":"e","toan-11-4-3":"e","toan-11-4-4":"e","toan-11-4-5":"e","toan-11-4-6":"e","toan-11-4-7":"e","toan-11-4-8":"e","toan-11-4-9":"e","toan-11-4-10":"e","toan-11-4-11":"e","toan-11-4-12":"e","toan-11-4-14":"e","toan-11-4-15":"e","toan-11-4-16":"e","toan-11-4-17":"e"}}$practice$::jsonb
    when 'lich-su-hk1-01' then $practice${"subject":"Lịch sử","shape":[11,0,0,0],"keys":{"lich-su-hk1-01-01":"m3","lich-su-hk1-01-02":"m0","lich-su-hk1-01-03":"m0","lich-su-hk1-01-04":"m2","lich-su-hk1-01-05":"m0","lich-su-hk1-01-06":"m3","lich-su-hk1-01-07":"m1","lich-su-hk1-01-08":"m0","lich-su-hk1-01-09":"m2","lich-su-hk1-01-10":"m2","lich-su-hk1-01-11":"m2"}}$practice$::jsonb
    when 'lich-su-hk1-02' then $practice${"subject":"Lịch sử","shape":[0,6,0,0],"keys":{"lich-su-hk1-02-01":"t0110","lich-su-hk1-02-02":"t1010","lich-su-hk1-02-03":"t1001","lich-su-hk1-02-04":"t1011","lich-su-hk1-02-05":"t1101","lich-su-hk1-02-06":"t1011"}}$practice$::jsonb
    when 'lich-su-hk1-03' then $practice${"subject":"Lịch sử","shape":[24,0,0,0],"keys":{"lich-su-hk1-03-01":"m0","lich-su-hk1-03-02":"m0","lich-su-hk1-03-03":"m0","lich-su-hk1-03-04":"m0","lich-su-hk1-03-05":"m3","lich-su-hk1-03-06":"m0","lich-su-hk1-03-07":"m0","lich-su-hk1-03-08":"m0","lich-su-hk1-03-09":"m0","lich-su-hk1-03-10":"m0","lich-su-hk1-03-11":"m0","lich-su-hk1-03-12":"m2","lich-su-hk1-03-13":"m0","lich-su-hk1-03-14":"m0","lich-su-hk1-03-15":"m3","lich-su-hk1-03-16":"m3","lich-su-hk1-03-17":"m1","lich-su-hk1-03-18":"m2","lich-su-hk1-03-19":"m0","lich-su-hk1-03-20":"m0","lich-su-hk1-03-21":"m0","lich-su-hk1-03-22":"m0","lich-su-hk1-03-23":"m2","lich-su-hk1-03-24":"m2"}}$practice$::jsonb
    when 'lich-su-hk1-04' then $practice${"subject":"Lịch sử","shape":[32,18,0,0],"keys":{"lich-su-hk1-04-01":"m0","lich-su-hk1-04-02":"m3","lich-su-hk1-04-03":"m3","lich-su-hk1-04-04":"m2","lich-su-hk1-04-05":"m3","lich-su-hk1-04-06":"m0","lich-su-hk1-04-07":"m2","lich-su-hk1-04-08":"m1","lich-su-hk1-04-09":"m2","lich-su-hk1-04-10":"m0","lich-su-hk1-04-11":"m3","lich-su-hk1-04-12":"m1","lich-su-hk1-04-13":"m0","lich-su-hk1-04-14":"m0","lich-su-hk1-04-15":"m1","lich-su-hk1-04-16":"m1","lich-su-hk1-04-17":"m0","lich-su-hk1-04-18":"m1","lich-su-hk1-04-19":"m2","lich-su-hk1-04-20":"m2","lich-su-hk1-04-21":"m1","lich-su-hk1-04-22":"m2","lich-su-hk1-04-23":"m3","lich-su-hk1-04-24":"m0","lich-su-hk1-04-25":"m3","lich-su-hk1-04-26":"m1","lich-su-hk1-04-27":"m2","lich-su-hk1-04-28":"m3","lich-su-hk1-04-29":"m0","lich-su-hk1-04-30":"m1","lich-su-hk1-04-31":"m1","lich-su-hk1-04-32":"m1","lich-su-hk1-04-33":"t0111","lich-su-hk1-04-34":"t1010","lich-su-hk1-04-35":"t1000","lich-su-hk1-04-36":"t0100","lich-su-hk1-04-37":"t0011","lich-su-hk1-04-38":"t1110","lich-su-hk1-04-39":"t1110","lich-su-hk1-04-40":"t0101","lich-su-hk1-04-41":"t1001","lich-su-hk1-04-42":"t0101","lich-su-hk1-04-43":"t1000","lich-su-hk1-04-44":"t1001","lich-su-hk1-04-45":"t1010","lich-su-hk1-04-46":"t0010","lich-su-hk1-04-47":"t1011","lich-su-hk1-04-48":"t1001","lich-su-hk1-04-49":"t0110","lich-su-hk1-04-50":"t1010"}}$practice$::jsonb
    when 'hoa-hoc-hk1-01' then $practice${"subject":"Hóa học","shape":[58,5,22,0],"keys":{"hoa-hoc-hk1-01-01":"m2","hoa-hoc-hk1-01-02":"m0","hoa-hoc-hk1-01-03":"m3","hoa-hoc-hk1-01-04":"m1","hoa-hoc-hk1-01-05":"m0","hoa-hoc-hk1-01-06":"m0","hoa-hoc-hk1-01-07":"m3","hoa-hoc-hk1-01-08":"m3","hoa-hoc-hk1-01-09":"m2","hoa-hoc-hk1-01-10":"m0","hoa-hoc-hk1-01-11":"m0","hoa-hoc-hk1-01-12":"m3","hoa-hoc-hk1-01-13":"m3","hoa-hoc-hk1-01-14":"m1","hoa-hoc-hk1-01-15":"m2","hoa-hoc-hk1-01-16":"m2","hoa-hoc-hk1-01-17":"m0","hoa-hoc-hk1-01-18":"m0","hoa-hoc-hk1-01-19":"m2","hoa-hoc-hk1-01-20":"m3","hoa-hoc-hk1-01-21":"m1","hoa-hoc-hk1-01-22":"m0","hoa-hoc-hk1-01-23":"m0","hoa-hoc-hk1-01-24":"m3","hoa-hoc-hk1-01-25":"m0","hoa-hoc-hk1-01-26":"m0","hoa-hoc-hk1-01-27":"m0","hoa-hoc-hk1-01-28":"m2","hoa-hoc-hk1-01-29":"m1","hoa-hoc-hk1-01-30":"m2","hoa-hoc-hk1-01-31":"m3","hoa-hoc-hk1-01-32":"m1","hoa-hoc-hk1-01-33":"m0","hoa-hoc-hk1-01-34":"m2","hoa-hoc-hk1-01-35":"m0","hoa-hoc-hk1-01-36":"m1","hoa-hoc-hk1-01-37":"m1","hoa-hoc-hk1-01-38":"m0","hoa-hoc-hk1-01-39":"m0","hoa-hoc-hk1-01-40":"m2","hoa-hoc-hk1-01-41":"m1","hoa-hoc-hk1-01-42":"m0","hoa-hoc-hk1-01-43":"m0","hoa-hoc-hk1-01-44":"m2","hoa-hoc-hk1-01-45":"m1","hoa-hoc-hk1-01-46":"m0","hoa-hoc-hk1-01-47":"m0","hoa-hoc-hk1-01-48":"m2","hoa-hoc-hk1-01-49":"m3","hoa-hoc-hk1-01-50":"m1","hoa-hoc-hk1-01-51":"m1","hoa-hoc-hk1-01-52":"m2","hoa-hoc-hk1-01-53":"m1","hoa-hoc-hk1-01-54":"m1","hoa-hoc-hk1-01-55":"m2","hoa-hoc-hk1-01-56":"m2","hoa-hoc-hk1-01-57":"m0","hoa-hoc-hk1-01-58":"m3","hoa-hoc-hk1-01-59":"t0011","hoa-hoc-hk1-01-60":"t0110","hoa-hoc-hk1-01-61":"t1101","hoa-hoc-hk1-01-62":"t0110","hoa-hoc-hk1-01-63":"t1100","hoa-hoc-hk1-01-64":"s5/1;2/1","hoa-hoc-hk1-01-65":"s4/1;2/1","hoa-hoc-hk1-01-66":"s2/1;3/1;3/1;2/1;3/1","hoa-hoc-hk1-01-67":"s11/1","hoa-hoc-hk1-01-68":"s12/1","hoa-hoc-hk1-01-69":"s3/1","hoa-hoc-hk1-01-70":"s2/1","hoa-hoc-hk1-01-71":"s1/10000000000","hoa-hoc-hk1-01-72":"s581/50","hoa-hoc-hk1-01-73":"s103/10","hoa-hoc-hk1-01-74":"s6/1","hoa-hoc-hk1-01-75":"s779/10","hoa-hoc-hk1-01-76":"s319/50","hoa-hoc-hk1-01-77":"s287/50","hoa-hoc-hk1-01-78":"s427/10","hoa-hoc-hk1-01-79":"sH2SO4.2SO3","hoa-hoc-hk1-01-80":"sH2SO4.4SO3","hoa-hoc-hk1-01-81":"s226/5","hoa-hoc-hk1-01-82":"s1107/10","hoa-hoc-hk1-01-83":"s145/1","hoa-hoc-hk1-01-84":"s235/1","hoa-hoc-hk1-01-85":"s56/1;74/1;68/1;100/1;128/1;68/1"}}$practice$::jsonb
    when 'tieng-anh-hk1-01' then $practice${"subject":"Tiếng Anh","shape":[36,0,0,0],"keys":{"tieng-anh-hk1-01-01":"m1","tieng-anh-hk1-01-02":"m0","tieng-anh-hk1-01-03":"m2","tieng-anh-hk1-01-04":"m3","tieng-anh-hk1-01-05":"m3","tieng-anh-hk1-01-06":"m0","tieng-anh-hk1-01-07":"m2","tieng-anh-hk1-01-08":"m1","tieng-anh-hk1-01-09":"m0","tieng-anh-hk1-01-10":"m3","tieng-anh-hk1-01-11":"m1","tieng-anh-hk1-01-12":"m0","tieng-anh-hk1-01-13":"m2","tieng-anh-hk1-01-14":"m3","tieng-anh-hk1-01-15":"m2","tieng-anh-hk1-01-16":"m0","tieng-anh-hk1-01-17":"m2","tieng-anh-hk1-01-18":"m0","tieng-anh-hk1-01-19":"m1","tieng-anh-hk1-01-20":"m2","tieng-anh-hk1-01-21":"m1","tieng-anh-hk1-01-22":"m0","tieng-anh-hk1-01-23":"m1","tieng-anh-hk1-01-24":"m2","tieng-anh-hk1-01-25":"m1","tieng-anh-hk1-01-26":"m3","tieng-anh-hk1-01-27":"m2","tieng-anh-hk1-01-28":"m0","tieng-anh-hk1-01-29":"m1","tieng-anh-hk1-01-30":"m2","tieng-anh-hk1-01-31":"m0","tieng-anh-hk1-01-32":"m2","tieng-anh-hk1-01-33":"m2","tieng-anh-hk1-01-34":"m3","tieng-anh-hk1-01-35":"m3","tieng-anh-hk1-01-36":"m1"}}$practice$::jsonb
    when 'tieng-anh-hk1-02' then $practice${"subject":"Tiếng Anh","shape":[27,0,0,8],"keys":{"tieng-anh-hk1-02-01":"m0","tieng-anh-hk1-02-02":"m0","tieng-anh-hk1-02-03":"m2","tieng-anh-hk1-02-04":"m0","tieng-anh-hk1-02-05":"m0","tieng-anh-hk1-02-06":"m2","tieng-anh-hk1-02-07":"m0","tieng-anh-hk1-02-08":"m2","tieng-anh-hk1-02-09":"m3","tieng-anh-hk1-02-10":"m1","tieng-anh-hk1-02-11":"m0","tieng-anh-hk1-02-12":"m2","tieng-anh-hk1-02-13":"m3","tieng-anh-hk1-02-14":"m1","tieng-anh-hk1-02-15":"m3","tieng-anh-hk1-02-16":"m1","tieng-anh-hk1-02-17":"m1","tieng-anh-hk1-02-18":"m0","tieng-anh-hk1-02-19":"m0","tieng-anh-hk1-02-20":"m0","tieng-anh-hk1-02-21":"m0","tieng-anh-hk1-02-22":"m1","tieng-anh-hk1-02-23":"m2","tieng-anh-hk1-02-24":"m1","tieng-anh-hk1-02-25":"m3","tieng-anh-hk1-02-26":"e","tieng-anh-hk1-02-27":"e","tieng-anh-hk1-02-28":"m1","tieng-anh-hk1-02-29":"m2","tieng-anh-hk1-02-30":"e","tieng-anh-hk1-02-31":"e","tieng-anh-hk1-02-32":"e","tieng-anh-hk1-02-33":"e","tieng-anh-hk1-02-34":"e","tieng-anh-hk1-02-35":"e"}}$practice$::jsonb
    when 'dia-li-hk1-01' then $practice${"subject":"Địa lí","shape":[60,10,1,0],"keys":{"dia-li-hk1-01-01":"m0","dia-li-hk1-01-02":"m2","dia-li-hk1-01-03":"m0","dia-li-hk1-01-04":"m3","dia-li-hk1-01-05":"m0","dia-li-hk1-01-06":"m1","dia-li-hk1-01-07":"m2","dia-li-hk1-01-08":"m3","dia-li-hk1-01-09":"m1","dia-li-hk1-01-10":"m3","dia-li-hk1-01-11":"m3","dia-li-hk1-01-12":"m2","dia-li-hk1-01-13":"m3","dia-li-hk1-01-14":"m0","dia-li-hk1-01-15":"m1","dia-li-hk1-01-16":"m3","dia-li-hk1-01-17":"m2","dia-li-hk1-01-18":"m3","dia-li-hk1-01-19":"m3","dia-li-hk1-01-20":"m0","dia-li-hk1-01-21":"m1","dia-li-hk1-01-22":"m3","dia-li-hk1-01-23":"m0","dia-li-hk1-01-24":"m0","dia-li-hk1-01-25":"m0","dia-li-hk1-01-26":"m2","dia-li-hk1-01-27":"m3","dia-li-hk1-01-28":"m2","dia-li-hk1-01-29":"m3","dia-li-hk1-01-30":"m3","dia-li-hk1-01-31":"m0","dia-li-hk1-01-32":"m1","dia-li-hk1-01-33":"m2","dia-li-hk1-01-34":"m1","dia-li-hk1-01-35":"m0","dia-li-hk1-01-36":"m1","dia-li-hk1-01-37":"m3","dia-li-hk1-01-38":"m3","dia-li-hk1-01-39":"m1","dia-li-hk1-01-40":"m1","dia-li-hk1-01-41":"m0","dia-li-hk1-01-42":"m1","dia-li-hk1-01-43":"m0","dia-li-hk1-01-44":"m0","dia-li-hk1-01-45":"m1","dia-li-hk1-01-46":"m3","dia-li-hk1-01-47":"m1","dia-li-hk1-01-48":"m1","dia-li-hk1-01-49":"m2","dia-li-hk1-01-50":"m1","dia-li-hk1-01-51":"m0","dia-li-hk1-01-52":"m0","dia-li-hk1-01-53":"m3","dia-li-hk1-01-54":"m3","dia-li-hk1-01-55":"m3","dia-li-hk1-01-56":"m0","dia-li-hk1-01-57":"m3","dia-li-hk1-01-58":"m1","dia-li-hk1-01-59":"m2","dia-li-hk1-01-60":"m0","dia-li-hk1-01-61":"t1000","dia-li-hk1-01-62":"t0010","dia-li-hk1-01-63":"t0111","dia-li-hk1-01-64":"t1001","dia-li-hk1-01-65":"t1100","dia-li-hk1-01-66":"t0100","dia-li-hk1-01-67":"t1001","dia-li-hk1-01-68":"t1010","dia-li-hk1-01-69":"t1011","dia-li-hk1-01-70":"t0101","dia-li-hk1-01-71":"s162/5"}}$practice$::jsonb
    when 'gdktpl-hk1-01' then $practice${"subject":"GDKT&PL","shape":[62,13,0,0],"keys":{"gdktpl-hk1-01-01":"m0","gdktpl-hk1-01-02":"m2","gdktpl-hk1-01-03":"m0","gdktpl-hk1-01-04":"m1","gdktpl-hk1-01-05":"m2","gdktpl-hk1-01-06":"m0","gdktpl-hk1-01-07":"m3","gdktpl-hk1-01-08":"m1","gdktpl-hk1-01-09":"m1","gdktpl-hk1-01-10":"m3","gdktpl-hk1-01-11":"m0","gdktpl-hk1-01-12":"m1","gdktpl-hk1-01-13":"m2","gdktpl-hk1-01-14":"m3","gdktpl-hk1-01-15":"m0","gdktpl-hk1-01-16":"m1","gdktpl-hk1-01-17":"m2","gdktpl-hk1-01-18":"m0","gdktpl-hk1-01-19":"m1","gdktpl-hk1-01-20":"m1","gdktpl-hk1-01-21":"m2","gdktpl-hk1-01-22":"m0","gdktpl-hk1-01-23":"m1","gdktpl-hk1-01-24":"m2","gdktpl-hk1-01-25":"m2","gdktpl-hk1-01-26":"m0","gdktpl-hk1-01-27":"m1","gdktpl-hk1-01-28":"m1","gdktpl-hk1-01-29":"m1","gdktpl-hk1-01-30":"m0","gdktpl-hk1-01-31":"m2","gdktpl-hk1-01-32":"m3","gdktpl-hk1-01-33":"m0","gdktpl-hk1-01-34":"m1","gdktpl-hk1-01-35":"m1","gdktpl-hk1-01-36":"m2","gdktpl-hk1-01-37":"m0","gdktpl-hk1-01-38":"m1","gdktpl-hk1-01-39":"m2","gdktpl-hk1-01-40":"m3","gdktpl-hk1-01-41":"m0","gdktpl-hk1-01-42":"m1","gdktpl-hk1-01-43":"m1","gdktpl-hk1-01-44":"m3","gdktpl-hk1-01-45":"m0","gdktpl-hk1-01-46":"m2","gdktpl-hk1-01-47":"m3","gdktpl-hk1-01-48":"m0","gdktpl-hk1-01-49":"m0","gdktpl-hk1-01-50":"m1","gdktpl-hk1-01-51":"m0","gdktpl-hk1-01-52":"m0","gdktpl-hk1-01-53":"m2","gdktpl-hk1-01-54":"m1","gdktpl-hk1-01-55":"m0","gdktpl-hk1-01-56":"m0","gdktpl-hk1-01-57":"m0","gdktpl-hk1-01-58":"m3","gdktpl-hk1-01-59":"m1","gdktpl-hk1-01-60":"m2","gdktpl-hk1-01-61":"m1","gdktpl-hk1-01-62":"m1","gdktpl-hk1-01-63":"t1111","gdktpl-hk1-01-64":"t0100","gdktpl-hk1-01-65":"t0110","gdktpl-hk1-01-66":"t1110","gdktpl-hk1-01-67":"t0110","gdktpl-hk1-01-68":"t0010","gdktpl-hk1-01-69":"t1011","gdktpl-hk1-01-70":"t1010","gdktpl-hk1-01-71":"t1010","gdktpl-hk1-01-72":"t1111","gdktpl-hk1-01-73":"t1110","gdktpl-hk1-01-74":"t1101","gdktpl-hk1-01-75":"t1101"}}$practice$::jsonb
    when 'sinh-hoc-hk1-01' then $practice${"subject":"Sinh học","shape":[60,5,39,0],"keys":{"sinh-hoc-hk1-01-001":"m2","sinh-hoc-hk1-01-002":"m3","sinh-hoc-hk1-01-003":"m0","sinh-hoc-hk1-01-004":"m0","sinh-hoc-hk1-01-005":"m1","sinh-hoc-hk1-01-006":"m2","sinh-hoc-hk1-01-007":"m2","sinh-hoc-hk1-01-008":"m2","sinh-hoc-hk1-01-009":"m1","sinh-hoc-hk1-01-010":"m1","sinh-hoc-hk1-01-011":"m0","sinh-hoc-hk1-01-012":"m0","sinh-hoc-hk1-01-013":"m0","sinh-hoc-hk1-01-014":"m0","sinh-hoc-hk1-01-015":"m2","sinh-hoc-hk1-01-016":"m3","sinh-hoc-hk1-01-017":"m1","sinh-hoc-hk1-01-018":"m2","sinh-hoc-hk1-01-019":"m0","sinh-hoc-hk1-01-020":"m2","sinh-hoc-hk1-01-021":"m0","sinh-hoc-hk1-01-022":"m0","sinh-hoc-hk1-01-023":"m0","sinh-hoc-hk1-01-024":"m3","sinh-hoc-hk1-01-025":"m0","sinh-hoc-hk1-01-026":"m2","sinh-hoc-hk1-01-027":"m3","sinh-hoc-hk1-01-028":"m1","sinh-hoc-hk1-01-029":"m1","sinh-hoc-hk1-01-030":"m1","sinh-hoc-hk1-01-031":"m2","sinh-hoc-hk1-01-032":"m2","sinh-hoc-hk1-01-033":"m0","sinh-hoc-hk1-01-034":"m2","sinh-hoc-hk1-01-035":"m1","sinh-hoc-hk1-01-036":"m3","sinh-hoc-hk1-01-037":"m1","sinh-hoc-hk1-01-038":"m1","sinh-hoc-hk1-01-039":"m0","sinh-hoc-hk1-01-040":"m1","sinh-hoc-hk1-01-041":"m1","sinh-hoc-hk1-01-042":"m3","sinh-hoc-hk1-01-043":"m3","sinh-hoc-hk1-01-044":"m1","sinh-hoc-hk1-01-045":"m1","sinh-hoc-hk1-01-046":"m1","sinh-hoc-hk1-01-047":"m2","sinh-hoc-hk1-01-048":"m3","sinh-hoc-hk1-01-049":"m1","sinh-hoc-hk1-01-050":"m1","sinh-hoc-hk1-01-051":"m1","sinh-hoc-hk1-01-052":"m0","sinh-hoc-hk1-01-053":"m2","sinh-hoc-hk1-01-054":"m0","sinh-hoc-hk1-01-055":"m0","sinh-hoc-hk1-01-056":"m2","sinh-hoc-hk1-01-057":"m1","sinh-hoc-hk1-01-058":"m3","sinh-hoc-hk1-01-059":"m3","sinh-hoc-hk1-01-060":"m0","sinh-hoc-hk1-01-061":"t1111","sinh-hoc-hk1-01-062":"t1101","sinh-hoc-hk1-01-063":"t1111","sinh-hoc-hk1-01-064":"t1111","sinh-hoc-hk1-01-065":"t1001","sinh-hoc-hk1-01-066":"s4/1","sinh-hoc-hk1-01-067":"s2/1","sinh-hoc-hk1-01-068":"s2/1","sinh-hoc-hk1-01-069":"s123/1","sinh-hoc-hk1-01-070":"s4/1","sinh-hoc-hk1-01-071":"s3/1","sinh-hoc-hk1-01-072":"s1234/1","sinh-hoc-hk1-01-073":"s4/1","sinh-hoc-hk1-01-074":"s3/1","sinh-hoc-hk1-01-075":"s1/1","sinh-hoc-hk1-01-076":"s3/1","sinh-hoc-hk1-01-077":"s1/1","sinh-hoc-hk1-01-078":"s2/1","sinh-hoc-hk1-01-079":"s2/1","sinh-hoc-hk1-01-080":"s1/1","sinh-hoc-hk1-01-081":"s4/1","sinh-hoc-hk1-01-082":"s3/1","sinh-hoc-hk1-01-083":"s1/1","sinh-hoc-hk1-01-084":"s1/1","sinh-hoc-hk1-01-085":"s1234/1","sinh-hoc-hk1-01-086":"s2/1","sinh-hoc-hk1-01-087":"s2/1","sinh-hoc-hk1-01-088":"s3/1","sinh-hoc-hk1-01-089":"s1/1","sinh-hoc-hk1-01-090":"s4132/1","sinh-hoc-hk1-01-091":"s2/1","sinh-hoc-hk1-01-092":"s234/1","sinh-hoc-hk1-01-093":"s4/1","sinh-hoc-hk1-01-094":"s3/1","sinh-hoc-hk1-01-095":"s3/1","sinh-hoc-hk1-01-096":"s4/1","sinh-hoc-hk1-01-097":"s135/1","sinh-hoc-hk1-01-098":"s14/1","sinh-hoc-hk1-01-099":"s124/1","sinh-hoc-hk1-01-100":"s3/25","sinh-hoc-hk1-01-101":"s27/100","sinh-hoc-hk1-01-102":"s30/1","sinh-hoc-hk1-01-103":"s31/100","sinh-hoc-hk1-01-104":"s7/50"}}$practice$::jsonb
    when 'vat-ly-hk1-01' then $practice${"subject":"Vật lý","shape":[12,2,8,0],"keys":{"vat-ly-hk1-01-001":"m1","vat-ly-hk1-01-002":"m3","vat-ly-hk1-01-003":"m3","vat-ly-hk1-01-004":"m3","vat-ly-hk1-01-005":"m3","vat-ly-hk1-01-006":"m3","vat-ly-hk1-01-007":"m2","vat-ly-hk1-01-008":"m2","vat-ly-hk1-01-009":"m0","vat-ly-hk1-01-010":"m3","vat-ly-hk1-01-011":"m1","vat-ly-hk1-01-012":"m1","vat-ly-hk1-01-013":"t1111","vat-ly-hk1-01-014":"t1111","vat-ly-hk1-01-015":"s1/25","vat-ly-hk1-01-016":"s50/1","vat-ly-hk1-01-017":"s48/1","vat-ly-hk1-01-018":"s3/1","vat-ly-hk1-01-019":"s1/1","vat-ly-hk1-01-020":"s500/1","vat-ly-hk1-01-021":"s30/1","vat-ly-hk1-01-022":"s500/1"}}$practice$::jsonb
    when 'tin-1-random' then $practice${"subject":"Tin học","shape":[16,3,0,3],"keys":{"m1":"m1","m2":"m2","m3":"m0","m4":"m0","m5":"m1","m6":"m1","m7":"m1","m8":"m2","m9":"m0","m10":"m2","m11":"m1","m12":"m2","m13":"m0","m14":"m1","m15":"m0","m16":"m0","t1":"t1101","t2":"t1101","t3":"t1011","e1":"e","e2":"e","e3":"e","tin-2-mc-01":"m2","tin-2-mc-02":"m0","tin-2-mc-03":"m1","tin-2-mc-04":"m1","tin-2-mc-05":"m3","tin-2-mc-06":"m0","tin-2-mc-07":"m1","tin-2-mc-08":"m2","tin-2-mc-09":"m0","tin-2-mc-10":"m3","tin-2-mc-11":"m2","tin-2-mc-12":"m1","tin-2-mc-13":"m0","tin-2-mc-14":"m3","tin-2-mc-15":"m2","tin-2-mc-16":"m1","tin-2-tf-01":"t1100","tin-2-tf-02":"t1101","tin-2-tf-03":"t1010","tin-2-essay-01":"e","tin-2-essay-02":"e","tin-2-essay-03":"e","tin-3-mc-01":"m2","tin-3-mc-02":"m0","tin-3-mc-03":"m1","tin-3-mc-04":"m2","tin-3-mc-05":"m3","tin-3-mc-06":"m1","tin-3-mc-07":"m0","tin-3-mc-08":"m3","tin-3-mc-09":"m1","tin-3-mc-10":"m0","tin-3-mc-11":"m2","tin-3-mc-12":"m1","tin-3-mc-13":"m3","tin-3-mc-14":"m0","tin-3-mc-15":"m2","tin-3-mc-16":"m1","tin-3-tf-01":"t1011","tin-3-tf-02":"t1011","tin-3-tf-03":"t1010","tin-3-essay-01":"e","tin-3-essay-02":"e","tin-3-essay-03":"e","tin-4-mc-01":"m1","tin-4-mc-02":"m0","tin-4-mc-03":"m1","tin-4-mc-04":"m3","tin-4-mc-05":"m2","tin-4-mc-06":"m0","tin-4-mc-07":"m1","tin-4-mc-08":"m0","tin-4-mc-09":"m1","tin-4-mc-10":"m2","tin-4-mc-11":"m3","tin-4-mc-12":"m2","tin-4-mc-13":"m0","tin-4-mc-14":"m3","tin-4-mc-15":"m1","tin-4-mc-16":"m2","tin-4-tf-01":"t1100","tin-4-tf-02":"t1010","tin-4-tf-03":"t1011","tin-4-essay-01":"e","tin-4-essay-02":"e","tin-4-essay-03":"e","tin-5-mc-01":"m1","tin-5-mc-02":"m0","tin-5-mc-03":"m0","tin-5-mc-04":"m1","tin-5-mc-05":"m2","tin-5-mc-06":"m1","tin-5-mc-07":"m1","tin-5-mc-08":"m1","tin-5-mc-09":"m2","tin-5-mc-10":"m0","tin-5-mc-11":"m1","tin-5-mc-12":"m1","tin-5-mc-13":"m2","tin-5-mc-14":"m0","tin-5-mc-15":"m2","tin-5-mc-16":"m3","tin-5-tf-01":"t1011","tin-5-tf-02":"t1011","tin-5-tf-03":"t1011","tin-5-essay-01":"e","tin-5-essay-02":"e","tin-5-essay-03":"e"}}$practice$::jsonb
    when 'toan-hk1-01-v2-random' then $practice${"subject":"Toán","shape":[12,4,6,1],"keys":{"toan-01-1-1":"m1","toan-01-1-2":"m1","toan-01-1-3":"m3","toan-01-1-4":"m3","toan-01-1-5":"m0","toan-01-1-6":"m0","toan-01-1-7":"m1","toan-01-1-8":"m2","toan-01-1-9":"m2","toan-01-1-10":"m0","toan-01-1-11":"m2","toan-01-1-12":"m1","toan-01-2-1":"t0110","toan-01-2-2":"t1100","toan-01-2-3":"t0110","toan-01-2-4":"t1101","toan-01-3-1":"s25/1","toan-01-3-2":"s23/1","toan-01-3-3":"s207/100","toan-01-3-4":"s5/1","toan-01-3-5":"s40/1","toan-01-3-6":"s208/1","toan-02-1-1":"m1","toan-02-1-2":"m2","toan-02-1-3":"m3","toan-02-1-4":"m0","toan-02-1-5":"m2","toan-02-1-6":"m0","toan-02-1-7":"m3","toan-02-1-8":"m1","toan-02-1-9":"m0","toan-02-1-10":"m3","toan-02-1-11":"m1","toan-02-1-12":"m2","toan-02-2-1":"t1101","toan-02-2-2":"t0111","toan-02-2-3":"t1101","toan-02-2-4":"t1010","toan-02-3-1":"s49/25","toan-02-3-2":"s-119/1","toan-02-3-3":"s43/1","toan-02-3-4":"s40/1","toan-02-3-5":"s4/1","toan-02-3-6":"s24/1","toan-03-1-1":"m3","toan-03-1-2":"m1","toan-03-1-3":"m2","toan-03-1-4":"m0","toan-03-1-5":"m2","toan-03-1-6":"m3","toan-03-1-7":"m0","toan-03-1-8":"m1","toan-03-1-9":"m0","toan-03-1-10":"m1","toan-03-1-11":"m1","toan-03-1-12":"m2","toan-03-2-1":"t1101","toan-03-2-2":"t1100","toan-03-2-3":"t0101","toan-03-2-4":"t1110","toan-03-3-1":"s51/50","toan-03-3-2":"s15/2","toan-03-3-3":"s6/1","toan-03-3-4":"s2/1","toan-03-3-5":"s32/1","toan-03-3-6":"s89/50","toan-04-1-1":"m2","toan-04-1-2":"m3","toan-04-1-3":"m3","toan-04-1-4":"m3","toan-04-1-5":"m3","toan-04-1-6":"m0","toan-04-1-7":"m3","toan-04-1-8":"m2","toan-04-1-9":"m1","toan-04-1-10":"m3","toan-04-1-11":"m0","toan-04-1-12":"m1","toan-04-2-1":"t1110","toan-04-2-2":"t0101","toan-04-2-3":"t1001","toan-04-2-4":"t1010","toan-04-3-1":"s25/1","toan-04-3-2":"s11/1","toan-04-3-3":"s8/1","toan-04-3-4":"s251/10","toan-04-3-5":"s8/1","toan-04-3-6":"s110/1","toan-05-1-1":"m0","toan-05-1-2":"m0","toan-05-1-3":"m2","toan-05-1-4":"m1","toan-05-1-5":"m2","toan-05-1-6":"m0","toan-05-1-7":"m3","toan-05-1-8":"m0","toan-05-1-9":"m1","toan-05-1-10":"m3","toan-05-1-11":"m3","toan-05-1-12":"m1","toan-05-2-1":"t1101","toan-05-2-2":"t1110","toan-05-2-3":"t0011","toan-05-2-4":"t1101","toan-05-3-1":"s500/1","toan-05-3-2":"s3/25","toan-05-3-3":"s55/1","toan-05-3-4":"s45/1","toan-05-3-5":"s144/5","toan-05-3-6":"s13/25","toan-06-1-1":"m0","toan-06-1-2":"m3","toan-06-1-3":"m3","toan-06-1-4":"m0","toan-06-1-5":"m0","toan-06-1-6":"m1","toan-06-1-7":"m0","toan-06-1-8":"m1","toan-06-1-9":"m2","toan-06-1-10":"m2","toan-06-1-11":"m0","toan-06-1-12":"m0","toan-06-2-1":"t0100","toan-06-2-2":"t1001","toan-06-2-3":"t1001","toan-06-2-4":"t1101","toan-06-3-1":"s20/1","toan-06-3-2":"s14/1","toan-06-3-3":"s17/5","toan-06-3-4":"s21/5","toan-06-3-5":"s56/1","toan-06-3-6":"s17/5","toan-07-1-1":"m1","toan-07-1-2":"m2","toan-07-1-3":"m0","toan-07-1-4":"m1","toan-07-1-5":"m3","toan-07-1-6":"m2","toan-07-1-7":"m0","toan-07-1-8":"m2","toan-07-1-9":"m3","toan-07-1-10":"m0","toan-07-1-11":"m2","toan-07-1-12":"m3","toan-07-2-1":"t1100","toan-07-2-2":"t0101","toan-07-2-3":"t1110","toan-07-2-4":"t1100","toan-07-3-1":"s-7/2","toan-07-3-2":"s2/1","toan-07-3-3":"s182/5","toan-07-3-4":"s300/1","toan-07-3-5":"s234/5","toan-07-3-6":"s22/5","toan-08-1-1":"m0","toan-08-1-2":"m0","toan-08-1-3":"m2","toan-08-1-4":"m1","toan-08-1-5":"m2","toan-08-1-6":"m1","toan-08-1-7":"m3","toan-08-1-8":"m3","toan-08-1-9":"m0","toan-08-1-10":"m1","toan-08-1-11":"m3","toan-08-1-12":"m1","toan-08-2-1":"t0101","toan-08-2-2":"t1100","toan-08-2-3":"t0011","toan-08-2-4":"t0111","toan-08-3-1":"s15/1","toan-08-3-2":"s20/1","toan-08-3-3":"s3/1","toan-08-3-4":"s5/4","toan-08-3-5":"s933/1","toan-08-3-6":"s28/1","toan-09-1-1":"m2","toan-09-1-2":"m1","toan-09-1-3":"m2","toan-09-1-4":"m3","toan-09-1-5":"m3","toan-09-1-6":"m1","toan-09-1-7":"m2","toan-09-1-8":"m3","toan-09-1-9":"m0","toan-09-1-10":"m1","toan-09-1-11":"m0","toan-09-1-12":"m2","toan-09-2-1":"t1110","toan-09-2-2":"t0101","toan-09-2-3":"t0111","toan-09-2-4":"t1011","toan-09-3-1":"s55/1","toan-09-3-2":"s471/1","toan-09-3-3":"s8/1","toan-09-3-4":"s59/50","toan-09-3-5":"s30/1","toan-09-3-6":"s49/10","toan-10-1-1":"m1","toan-10-1-2":"m0","toan-10-1-3":"m2","toan-10-1-4":"m0","toan-10-1-5":"m1","toan-10-1-6":"m3","toan-10-1-7":"m0","toan-10-1-8":"m2","toan-10-1-9":"m0","toan-10-1-10":"m0","toan-10-1-11":"m1","toan-10-1-12":"m1","toan-10-2-1":"t1100","toan-10-2-2":"t0110","toan-10-2-3":"t1000","toan-10-2-4":"t0110","toan-10-3-1":"s52/5","toan-10-3-2":"s671/100","toan-10-3-3":"s10/1","toan-10-3-4":"s3/10","toan-10-3-5":"s6/1","toan-10-3-6":"s84/1","toan-11-1-1":"m1","toan-11-1-2":"m1","toan-11-1-3":"m0","toan-11-1-4":"m2","toan-11-1-5":"m2","toan-11-1-6":"m2","toan-11-1-7":"m1","toan-11-1-8":"m0","toan-11-1-9":"m1","toan-11-1-10":"m2","toan-11-1-11":"m3","toan-11-1-12":"m3","toan-11-1-13":"m1","toan-11-1-14":"m1","toan-11-1-15":"m23","toan-11-1-16":"m2","toan-11-1-17":"m0","toan-11-1-18":"m0","toan-11-1-19":"m1","toan-11-1-20":"m3","toan-11-1-21":"m2","toan-11-1-22":"m1","toan-11-1-23":"m0","toan-11-1-24":"m2","toan-11-1-25":"m3","toan-11-1-26":"m0","toan-11-1-27":"m0","toan-11-1-28":"m1","toan-11-1-29":"m3","toan-11-1-30":"m2","toan-11-2-1":"t1011","toan-11-2-2":"t1011","toan-11-2-3":"t1011","toan-11-2-4":"t1001","toan-11-2-5":"t1011","toan-11-2-6":"t1011","toan-11-2-7":"t1110","toan-11-3-1":"s-1/2","toan-11-3-2":"s-1/2","toan-11-3-3":"s15/23","toan-11-3-4":"s24/1","toan-11-3-5":"s32/1","toan-11-3-6":"s558/1","toan-11-3-7":"s7/1","toan-11-3-8":"s10/1","toan-11-3-9":"s-1/1","toan-11-3-10":"s2/1","toan-11-3-11":"s2/1","toan-11-3-12":"s1/3","toan-11-3-13":"s1/4","toan-11-4-1":"e","toan-11-4-2":"e","toan-11-4-3":"e","toan-11-4-4":"e","toan-11-4-5":"e","toan-11-4-6":"e","toan-11-4-7":"e","toan-11-4-8":"e","toan-11-4-9":"e","toan-11-4-10":"e","toan-11-4-11":"e","toan-11-4-12":"e","toan-11-4-14":"e","toan-11-4-15":"e","toan-11-4-16":"e","toan-11-4-17":"e"}}$practice$::jsonb
    when 'lich-su-hk1-01-v2-random' then $practice${"subject":"Lịch sử","shape":[67,24,0,0],"keys":{"lich-su-hk1-01-01":"m3","lich-su-hk1-01-02":"m0","lich-su-hk1-01-03":"m0","lich-su-hk1-01-04":"m2","lich-su-hk1-01-05":"m0","lich-su-hk1-01-06":"m3","lich-su-hk1-01-07":"m1","lich-su-hk1-01-08":"m0","lich-su-hk1-01-09":"m2","lich-su-hk1-01-10":"m2","lich-su-hk1-01-11":"m2","lich-su-hk1-02-01":"t0110","lich-su-hk1-02-02":"t1010","lich-su-hk1-02-03":"t1001","lich-su-hk1-02-04":"t1011","lich-su-hk1-02-05":"t1101","lich-su-hk1-02-06":"t1011","lich-su-hk1-03-01":"m0","lich-su-hk1-03-02":"m0","lich-su-hk1-03-03":"m0","lich-su-hk1-03-04":"m0","lich-su-hk1-03-05":"m3","lich-su-hk1-03-06":"m0","lich-su-hk1-03-07":"m0","lich-su-hk1-03-08":"m0","lich-su-hk1-03-09":"m0","lich-su-hk1-03-10":"m0","lich-su-hk1-03-11":"m0","lich-su-hk1-03-12":"m2","lich-su-hk1-03-13":"m0","lich-su-hk1-03-14":"m0","lich-su-hk1-03-15":"m3","lich-su-hk1-03-16":"m3","lich-su-hk1-03-17":"m1","lich-su-hk1-03-18":"m2","lich-su-hk1-03-19":"m0","lich-su-hk1-03-20":"m0","lich-su-hk1-03-21":"m0","lich-su-hk1-03-22":"m0","lich-su-hk1-03-23":"m2","lich-su-hk1-03-24":"m2","lich-su-hk1-04-01":"m0","lich-su-hk1-04-02":"m3","lich-su-hk1-04-03":"m3","lich-su-hk1-04-04":"m2","lich-su-hk1-04-05":"m3","lich-su-hk1-04-06":"m0","lich-su-hk1-04-07":"m2","lich-su-hk1-04-08":"m1","lich-su-hk1-04-09":"m2","lich-su-hk1-04-10":"m0","lich-su-hk1-04-11":"m3","lich-su-hk1-04-12":"m1","lich-su-hk1-04-13":"m0","lich-su-hk1-04-14":"m0","lich-su-hk1-04-15":"m1","lich-su-hk1-04-16":"m1","lich-su-hk1-04-17":"m0","lich-su-hk1-04-18":"m1","lich-su-hk1-04-19":"m2","lich-su-hk1-04-20":"m2","lich-su-hk1-04-21":"m1","lich-su-hk1-04-22":"m2","lich-su-hk1-04-23":"m3","lich-su-hk1-04-24":"m0","lich-su-hk1-04-25":"m3","lich-su-hk1-04-26":"m1","lich-su-hk1-04-27":"m2","lich-su-hk1-04-28":"m3","lich-su-hk1-04-29":"m0","lich-su-hk1-04-30":"m1","lich-su-hk1-04-31":"m1","lich-su-hk1-04-32":"m1","lich-su-hk1-04-33":"t0111","lich-su-hk1-04-34":"t1010","lich-su-hk1-04-35":"t1000","lich-su-hk1-04-36":"t0100","lich-su-hk1-04-37":"t0011","lich-su-hk1-04-38":"t1110","lich-su-hk1-04-39":"t1110","lich-su-hk1-04-40":"t0101","lich-su-hk1-04-41":"t1001","lich-su-hk1-04-42":"t0101","lich-su-hk1-04-43":"t1000","lich-su-hk1-04-44":"t1001","lich-su-hk1-04-45":"t1010","lich-su-hk1-04-46":"t0010","lich-su-hk1-04-47":"t1011","lich-su-hk1-04-48":"t1001","lich-su-hk1-04-49":"t0110","lich-su-hk1-04-50":"t1010"}}$practice$::jsonb
    when 'hoa-hoc-hk1-01-random' then $practice${"subject":"Hóa học","shape":[58,5,22,0],"keys":{"hoa-hoc-hk1-01-01":"m2","hoa-hoc-hk1-01-02":"m0","hoa-hoc-hk1-01-03":"m3","hoa-hoc-hk1-01-04":"m1","hoa-hoc-hk1-01-05":"m0","hoa-hoc-hk1-01-06":"m0","hoa-hoc-hk1-01-07":"m3","hoa-hoc-hk1-01-08":"m3","hoa-hoc-hk1-01-09":"m2","hoa-hoc-hk1-01-10":"m0","hoa-hoc-hk1-01-11":"m0","hoa-hoc-hk1-01-12":"m3","hoa-hoc-hk1-01-13":"m3","hoa-hoc-hk1-01-14":"m1","hoa-hoc-hk1-01-15":"m2","hoa-hoc-hk1-01-16":"m2","hoa-hoc-hk1-01-17":"m0","hoa-hoc-hk1-01-18":"m0","hoa-hoc-hk1-01-19":"m2","hoa-hoc-hk1-01-20":"m3","hoa-hoc-hk1-01-21":"m1","hoa-hoc-hk1-01-22":"m0","hoa-hoc-hk1-01-23":"m0","hoa-hoc-hk1-01-24":"m3","hoa-hoc-hk1-01-25":"m0","hoa-hoc-hk1-01-26":"m0","hoa-hoc-hk1-01-27":"m0","hoa-hoc-hk1-01-28":"m2","hoa-hoc-hk1-01-29":"m1","hoa-hoc-hk1-01-30":"m2","hoa-hoc-hk1-01-31":"m3","hoa-hoc-hk1-01-32":"m1","hoa-hoc-hk1-01-33":"m0","hoa-hoc-hk1-01-34":"m2","hoa-hoc-hk1-01-35":"m0","hoa-hoc-hk1-01-36":"m1","hoa-hoc-hk1-01-37":"m1","hoa-hoc-hk1-01-38":"m0","hoa-hoc-hk1-01-39":"m0","hoa-hoc-hk1-01-40":"m2","hoa-hoc-hk1-01-41":"m1","hoa-hoc-hk1-01-42":"m0","hoa-hoc-hk1-01-43":"m0","hoa-hoc-hk1-01-44":"m2","hoa-hoc-hk1-01-45":"m1","hoa-hoc-hk1-01-46":"m0","hoa-hoc-hk1-01-47":"m0","hoa-hoc-hk1-01-48":"m2","hoa-hoc-hk1-01-49":"m3","hoa-hoc-hk1-01-50":"m1","hoa-hoc-hk1-01-51":"m1","hoa-hoc-hk1-01-52":"m2","hoa-hoc-hk1-01-53":"m1","hoa-hoc-hk1-01-54":"m1","hoa-hoc-hk1-01-55":"m2","hoa-hoc-hk1-01-56":"m2","hoa-hoc-hk1-01-57":"m0","hoa-hoc-hk1-01-58":"m3","hoa-hoc-hk1-01-59":"t0011","hoa-hoc-hk1-01-60":"t0110","hoa-hoc-hk1-01-61":"t1101","hoa-hoc-hk1-01-62":"t0110","hoa-hoc-hk1-01-63":"t1100","hoa-hoc-hk1-01-64":"s5/1;2/1","hoa-hoc-hk1-01-65":"s4/1;2/1","hoa-hoc-hk1-01-66":"s2/1;3/1;3/1;2/1;3/1","hoa-hoc-hk1-01-67":"s11/1","hoa-hoc-hk1-01-68":"s12/1","hoa-hoc-hk1-01-69":"s3/1","hoa-hoc-hk1-01-70":"s2/1","hoa-hoc-hk1-01-71":"s1/10000000000","hoa-hoc-hk1-01-72":"s581/50","hoa-hoc-hk1-01-73":"s103/10","hoa-hoc-hk1-01-74":"s6/1","hoa-hoc-hk1-01-75":"s779/10","hoa-hoc-hk1-01-76":"s319/50","hoa-hoc-hk1-01-77":"s287/50","hoa-hoc-hk1-01-78":"s427/10","hoa-hoc-hk1-01-79":"sH2SO4.2SO3","hoa-hoc-hk1-01-80":"sH2SO4.4SO3","hoa-hoc-hk1-01-81":"s226/5","hoa-hoc-hk1-01-82":"s1107/10","hoa-hoc-hk1-01-83":"s145/1","hoa-hoc-hk1-01-84":"s235/1","hoa-hoc-hk1-01-85":"s56/1;74/1;68/1;100/1;128/1;68/1"}}$practice$::jsonb
    when 'tieng-anh-hk1-01-random' then $practice${"subject":"Tiếng Anh","shape":[36,0,0,0],"keys":{"tieng-anh-hk1-01-01":"m1","tieng-anh-hk1-01-02":"m0","tieng-anh-hk1-01-03":"m2","tieng-anh-hk1-01-04":"m3","tieng-anh-hk1-01-05":"m3","tieng-anh-hk1-01-06":"m0","tieng-anh-hk1-01-07":"m2","tieng-anh-hk1-01-08":"m1","tieng-anh-hk1-01-09":"m0","tieng-anh-hk1-01-10":"m3","tieng-anh-hk1-01-11":"m1","tieng-anh-hk1-01-12":"m0","tieng-anh-hk1-01-13":"m2","tieng-anh-hk1-01-14":"m3","tieng-anh-hk1-01-15":"m2","tieng-anh-hk1-01-16":"m0","tieng-anh-hk1-01-17":"m2","tieng-anh-hk1-01-18":"m0","tieng-anh-hk1-01-19":"m1","tieng-anh-hk1-01-20":"m2","tieng-anh-hk1-01-21":"m1","tieng-anh-hk1-01-22":"m0","tieng-anh-hk1-01-23":"m1","tieng-anh-hk1-01-24":"m2","tieng-anh-hk1-01-25":"m1","tieng-anh-hk1-01-26":"m3","tieng-anh-hk1-01-27":"m2","tieng-anh-hk1-01-28":"m0","tieng-anh-hk1-01-29":"m1","tieng-anh-hk1-01-30":"m2","tieng-anh-hk1-01-31":"m0","tieng-anh-hk1-01-32":"m2","tieng-anh-hk1-01-33":"m2","tieng-anh-hk1-01-34":"m3","tieng-anh-hk1-01-35":"m3","tieng-anh-hk1-01-36":"m1","tieng-anh-hk1-02-01":"m0","tieng-anh-hk1-02-02":"m0","tieng-anh-hk1-02-03":"m2","tieng-anh-hk1-02-04":"m0","tieng-anh-hk1-02-05":"m0","tieng-anh-hk1-02-06":"m2","tieng-anh-hk1-02-07":"m0","tieng-anh-hk1-02-08":"m2","tieng-anh-hk1-02-09":"m3","tieng-anh-hk1-02-10":"m1","tieng-anh-hk1-02-11":"m0","tieng-anh-hk1-02-12":"m2","tieng-anh-hk1-02-13":"m3","tieng-anh-hk1-02-14":"m1","tieng-anh-hk1-02-15":"m3","tieng-anh-hk1-02-16":"m1","tieng-anh-hk1-02-17":"m1","tieng-anh-hk1-02-18":"m0","tieng-anh-hk1-02-19":"m0","tieng-anh-hk1-02-20":"m0","tieng-anh-hk1-02-21":"m0","tieng-anh-hk1-02-22":"m1","tieng-anh-hk1-02-23":"m2","tieng-anh-hk1-02-24":"m1","tieng-anh-hk1-02-25":"m3","tieng-anh-hk1-02-26":"e","tieng-anh-hk1-02-27":"e","tieng-anh-hk1-02-28":"m1","tieng-anh-hk1-02-29":"m2","tieng-anh-hk1-02-30":"e","tieng-anh-hk1-02-31":"e","tieng-anh-hk1-02-32":"e","tieng-anh-hk1-02-33":"e","tieng-anh-hk1-02-34":"e","tieng-anh-hk1-02-35":"e"}}$practice$::jsonb
    when 'dia-li-hk1-01-random' then $practice${"subject":"Địa lí","shape":[60,10,1,0],"keys":{"dia-li-hk1-01-01":"m0","dia-li-hk1-01-02":"m2","dia-li-hk1-01-03":"m0","dia-li-hk1-01-04":"m3","dia-li-hk1-01-05":"m0","dia-li-hk1-01-06":"m1","dia-li-hk1-01-07":"m2","dia-li-hk1-01-08":"m3","dia-li-hk1-01-09":"m1","dia-li-hk1-01-10":"m3","dia-li-hk1-01-11":"m3","dia-li-hk1-01-12":"m2","dia-li-hk1-01-13":"m3","dia-li-hk1-01-14":"m0","dia-li-hk1-01-15":"m1","dia-li-hk1-01-16":"m3","dia-li-hk1-01-17":"m2","dia-li-hk1-01-18":"m3","dia-li-hk1-01-19":"m3","dia-li-hk1-01-20":"m0","dia-li-hk1-01-21":"m1","dia-li-hk1-01-22":"m3","dia-li-hk1-01-23":"m0","dia-li-hk1-01-24":"m0","dia-li-hk1-01-25":"m0","dia-li-hk1-01-26":"m2","dia-li-hk1-01-27":"m3","dia-li-hk1-01-28":"m2","dia-li-hk1-01-29":"m3","dia-li-hk1-01-30":"m3","dia-li-hk1-01-31":"m0","dia-li-hk1-01-32":"m1","dia-li-hk1-01-33":"m2","dia-li-hk1-01-34":"m1","dia-li-hk1-01-35":"m0","dia-li-hk1-01-36":"m1","dia-li-hk1-01-37":"m3","dia-li-hk1-01-38":"m3","dia-li-hk1-01-39":"m1","dia-li-hk1-01-40":"m1","dia-li-hk1-01-41":"m0","dia-li-hk1-01-42":"m1","dia-li-hk1-01-43":"m0","dia-li-hk1-01-44":"m0","dia-li-hk1-01-45":"m1","dia-li-hk1-01-46":"m3","dia-li-hk1-01-47":"m1","dia-li-hk1-01-48":"m1","dia-li-hk1-01-49":"m2","dia-li-hk1-01-50":"m1","dia-li-hk1-01-51":"m0","dia-li-hk1-01-52":"m0","dia-li-hk1-01-53":"m3","dia-li-hk1-01-54":"m3","dia-li-hk1-01-55":"m3","dia-li-hk1-01-56":"m0","dia-li-hk1-01-57":"m3","dia-li-hk1-01-58":"m1","dia-li-hk1-01-59":"m2","dia-li-hk1-01-60":"m0","dia-li-hk1-01-61":"t1000","dia-li-hk1-01-62":"t0010","dia-li-hk1-01-63":"t0111","dia-li-hk1-01-64":"t1001","dia-li-hk1-01-65":"t1100","dia-li-hk1-01-66":"t0100","dia-li-hk1-01-67":"t1001","dia-li-hk1-01-68":"t1010","dia-li-hk1-01-69":"t1011","dia-li-hk1-01-70":"t0101","dia-li-hk1-01-71":"s162/5"}}$practice$::jsonb
    when 'gdktpl-hk1-01-random' then $practice${"subject":"GDKT&PL","shape":[62,13,0,0],"keys":{"gdktpl-hk1-01-01":"m0","gdktpl-hk1-01-02":"m2","gdktpl-hk1-01-03":"m0","gdktpl-hk1-01-04":"m1","gdktpl-hk1-01-05":"m2","gdktpl-hk1-01-06":"m0","gdktpl-hk1-01-07":"m3","gdktpl-hk1-01-08":"m1","gdktpl-hk1-01-09":"m1","gdktpl-hk1-01-10":"m3","gdktpl-hk1-01-11":"m0","gdktpl-hk1-01-12":"m1","gdktpl-hk1-01-13":"m2","gdktpl-hk1-01-14":"m3","gdktpl-hk1-01-15":"m0","gdktpl-hk1-01-16":"m1","gdktpl-hk1-01-17":"m2","gdktpl-hk1-01-18":"m0","gdktpl-hk1-01-19":"m1","gdktpl-hk1-01-20":"m1","gdktpl-hk1-01-21":"m2","gdktpl-hk1-01-22":"m0","gdktpl-hk1-01-23":"m1","gdktpl-hk1-01-24":"m2","gdktpl-hk1-01-25":"m2","gdktpl-hk1-01-26":"m0","gdktpl-hk1-01-27":"m1","gdktpl-hk1-01-28":"m1","gdktpl-hk1-01-29":"m1","gdktpl-hk1-01-30":"m0","gdktpl-hk1-01-31":"m2","gdktpl-hk1-01-32":"m3","gdktpl-hk1-01-33":"m0","gdktpl-hk1-01-34":"m1","gdktpl-hk1-01-35":"m1","gdktpl-hk1-01-36":"m2","gdktpl-hk1-01-37":"m0","gdktpl-hk1-01-38":"m1","gdktpl-hk1-01-39":"m2","gdktpl-hk1-01-40":"m3","gdktpl-hk1-01-41":"m0","gdktpl-hk1-01-42":"m1","gdktpl-hk1-01-43":"m1","gdktpl-hk1-01-44":"m3","gdktpl-hk1-01-45":"m0","gdktpl-hk1-01-46":"m2","gdktpl-hk1-01-47":"m3","gdktpl-hk1-01-48":"m0","gdktpl-hk1-01-49":"m0","gdktpl-hk1-01-50":"m1","gdktpl-hk1-01-51":"m0","gdktpl-hk1-01-52":"m0","gdktpl-hk1-01-53":"m2","gdktpl-hk1-01-54":"m1","gdktpl-hk1-01-55":"m0","gdktpl-hk1-01-56":"m0","gdktpl-hk1-01-57":"m0","gdktpl-hk1-01-58":"m3","gdktpl-hk1-01-59":"m1","gdktpl-hk1-01-60":"m2","gdktpl-hk1-01-61":"m1","gdktpl-hk1-01-62":"m1","gdktpl-hk1-01-63":"t1111","gdktpl-hk1-01-64":"t0100","gdktpl-hk1-01-65":"t0110","gdktpl-hk1-01-66":"t1110","gdktpl-hk1-01-67":"t0110","gdktpl-hk1-01-68":"t0010","gdktpl-hk1-01-69":"t1011","gdktpl-hk1-01-70":"t1010","gdktpl-hk1-01-71":"t1010","gdktpl-hk1-01-72":"t1111","gdktpl-hk1-01-73":"t1110","gdktpl-hk1-01-74":"t1101","gdktpl-hk1-01-75":"t1101"}}$practice$::jsonb
    when 'sinh-hoc-hk1-01-random' then $practice${"subject":"Sinh học","shape":[60,5,39,0],"keys":{"sinh-hoc-hk1-01-001":"m2","sinh-hoc-hk1-01-002":"m3","sinh-hoc-hk1-01-003":"m0","sinh-hoc-hk1-01-004":"m0","sinh-hoc-hk1-01-005":"m1","sinh-hoc-hk1-01-006":"m2","sinh-hoc-hk1-01-007":"m2","sinh-hoc-hk1-01-008":"m2","sinh-hoc-hk1-01-009":"m1","sinh-hoc-hk1-01-010":"m1","sinh-hoc-hk1-01-011":"m0","sinh-hoc-hk1-01-012":"m0","sinh-hoc-hk1-01-013":"m0","sinh-hoc-hk1-01-014":"m0","sinh-hoc-hk1-01-015":"m2","sinh-hoc-hk1-01-016":"m3","sinh-hoc-hk1-01-017":"m1","sinh-hoc-hk1-01-018":"m2","sinh-hoc-hk1-01-019":"m0","sinh-hoc-hk1-01-020":"m2","sinh-hoc-hk1-01-021":"m0","sinh-hoc-hk1-01-022":"m0","sinh-hoc-hk1-01-023":"m0","sinh-hoc-hk1-01-024":"m3","sinh-hoc-hk1-01-025":"m0","sinh-hoc-hk1-01-026":"m2","sinh-hoc-hk1-01-027":"m3","sinh-hoc-hk1-01-028":"m1","sinh-hoc-hk1-01-029":"m1","sinh-hoc-hk1-01-030":"m1","sinh-hoc-hk1-01-031":"m2","sinh-hoc-hk1-01-032":"m2","sinh-hoc-hk1-01-033":"m0","sinh-hoc-hk1-01-034":"m2","sinh-hoc-hk1-01-035":"m1","sinh-hoc-hk1-01-036":"m3","sinh-hoc-hk1-01-037":"m1","sinh-hoc-hk1-01-038":"m1","sinh-hoc-hk1-01-039":"m0","sinh-hoc-hk1-01-040":"m1","sinh-hoc-hk1-01-041":"m1","sinh-hoc-hk1-01-042":"m3","sinh-hoc-hk1-01-043":"m3","sinh-hoc-hk1-01-044":"m1","sinh-hoc-hk1-01-045":"m1","sinh-hoc-hk1-01-046":"m1","sinh-hoc-hk1-01-047":"m2","sinh-hoc-hk1-01-048":"m3","sinh-hoc-hk1-01-049":"m1","sinh-hoc-hk1-01-050":"m1","sinh-hoc-hk1-01-051":"m1","sinh-hoc-hk1-01-052":"m0","sinh-hoc-hk1-01-053":"m2","sinh-hoc-hk1-01-054":"m0","sinh-hoc-hk1-01-055":"m0","sinh-hoc-hk1-01-056":"m2","sinh-hoc-hk1-01-057":"m1","sinh-hoc-hk1-01-058":"m3","sinh-hoc-hk1-01-059":"m3","sinh-hoc-hk1-01-060":"m0","sinh-hoc-hk1-01-061":"t1111","sinh-hoc-hk1-01-062":"t1101","sinh-hoc-hk1-01-063":"t1111","sinh-hoc-hk1-01-064":"t1111","sinh-hoc-hk1-01-065":"t1001","sinh-hoc-hk1-01-066":"s4/1","sinh-hoc-hk1-01-067":"s2/1","sinh-hoc-hk1-01-068":"s2/1","sinh-hoc-hk1-01-069":"s123/1","sinh-hoc-hk1-01-070":"s4/1","sinh-hoc-hk1-01-071":"s3/1","sinh-hoc-hk1-01-072":"s1234/1","sinh-hoc-hk1-01-073":"s4/1","sinh-hoc-hk1-01-074":"s3/1","sinh-hoc-hk1-01-075":"s1/1","sinh-hoc-hk1-01-076":"s3/1","sinh-hoc-hk1-01-077":"s1/1","sinh-hoc-hk1-01-078":"s2/1","sinh-hoc-hk1-01-079":"s2/1","sinh-hoc-hk1-01-080":"s1/1","sinh-hoc-hk1-01-081":"s4/1","sinh-hoc-hk1-01-082":"s3/1","sinh-hoc-hk1-01-083":"s1/1","sinh-hoc-hk1-01-084":"s1/1","sinh-hoc-hk1-01-085":"s1234/1","sinh-hoc-hk1-01-086":"s2/1","sinh-hoc-hk1-01-087":"s2/1","sinh-hoc-hk1-01-088":"s3/1","sinh-hoc-hk1-01-089":"s1/1","sinh-hoc-hk1-01-090":"s4132/1","sinh-hoc-hk1-01-091":"s2/1","sinh-hoc-hk1-01-092":"s234/1","sinh-hoc-hk1-01-093":"s4/1","sinh-hoc-hk1-01-094":"s3/1","sinh-hoc-hk1-01-095":"s3/1","sinh-hoc-hk1-01-096":"s4/1","sinh-hoc-hk1-01-097":"s135/1","sinh-hoc-hk1-01-098":"s14/1","sinh-hoc-hk1-01-099":"s124/1","sinh-hoc-hk1-01-100":"s3/25","sinh-hoc-hk1-01-101":"s27/100","sinh-hoc-hk1-01-102":"s30/1","sinh-hoc-hk1-01-103":"s31/100","sinh-hoc-hk1-01-104":"s7/50"}}$practice$::jsonb
    when 'vat-ly-hk1-01-random' then $practice${"subject":"Vật lý","shape":[12,2,8,0],"keys":{"vat-ly-hk1-01-001":"m1","vat-ly-hk1-01-002":"m3","vat-ly-hk1-01-003":"m3","vat-ly-hk1-01-004":"m3","vat-ly-hk1-01-005":"m3","vat-ly-hk1-01-006":"m3","vat-ly-hk1-01-007":"m2","vat-ly-hk1-01-008":"m2","vat-ly-hk1-01-009":"m0","vat-ly-hk1-01-010":"m3","vat-ly-hk1-01-011":"m1","vat-ly-hk1-01-012":"m1","vat-ly-hk1-01-013":"t1111","vat-ly-hk1-01-014":"t1111","vat-ly-hk1-01-015":"s1/25","vat-ly-hk1-01-016":"s50/1","vat-ly-hk1-01-017":"s48/1","vat-ly-hk1-01-018":"s3/1","vat-ly-hk1-01-019":"s1/1","vat-ly-hk1-01-020":"s500/1","vat-ly-hk1-01-021":"s30/1","vat-ly-hk1-01-022":"s500/1"}}$practice$::jsonb
    -- END PRACTICE
  end
$$;
revoke all on function quiz_private.practice_bank(text) from public,anon,authenticated;

create or replace function quiz_private.grade_practice()
returns trigger language plpgsql security definer set search_path = ''
as $$
declare
  bank jsonb;
  expected jsonb := '[]';
  given jsonb := '[]';
  item jsonb;
  label text;
  answer text;
  k text;
  scorecard jsonb;
  tn integer := 0;
  tn_right integer := 0;
  shape integer[] := array[0,0,0,0];
  position_type integer;
  started timestamptz;
begin
  if auth.uid() is distinct from new.user_id or (auth.jwt()->>'is_anonymous') is distinct from 'false' then
    raise sqlstate 'PT403' using message='quiz_attempt_login';
  end if;
  new.verified := false;
  -- Hàng đợi từ phiên bản cũ thiếu đáp án chỉ được vào lịch sử riêng.
  if new.responses is null then return new; end if;
  if jsonb_typeof(new.responses) is distinct from 'array' or new.total_count not between 1 and 500
    or jsonb_array_length(new.responses) <> new.total_count or pg_column_size(new.responses)>131072 then
    raise sqlstate 'PT422' using message='quiz_attempt_invalid';
  end if;
  bank := quiz_private.practice_bank(new.exam_id);
  if bank is null or bank->>'subject' is distinct from new.subject then
    raise sqlstate 'PT422' using message='quiz_attempt_invalid';
  end if;
  for item in select value from jsonb_array_elements(new.responses) loop
    label := item->>0;
    answer := item->>1;
    k := bank->'keys'->>label;
    position_type := strpos('mtse',left(k,1));
    if k is null or jsonb_typeof(item)<>'array' or jsonb_array_length(item)<>2 or length(answer)>128
      or (new.section<>'all' and new.section<>(array['mcq','tf','short','essay'])[position_type]) then
      raise sqlstate 'PT422' using message='quiz_attempt_invalid';
    end if;
    bank := bank #- array['keys',label];
    shape[position_type] := shape[position_type]+1;
    if position_type=1 then
      tn := tn+1;
      if answer ~ '^[0-3]$' and strpos(substr(k,2),answer)>0 then tn_right:=tn_right+1; end if;
    end if;
    -- Tự luận vẫn do người học đánh dấu Đã nhớ (1) hoặc Cần ôn lại (0).
    expected := expected || jsonb_build_array(jsonb_build_array(label,case when k='e' then 'm1' else k end));
    given := given || jsonb_build_array(answer);
  end loop;
  if new.section='all' and to_jsonb(shape) is distinct from bank->'shape' then
    raise sqlstate 'PT422' using message='quiz_attempt_invalid';
  end if;
  begin
    scorecard := quiz_duels.grade(expected,given);
  exception when raise_exception then
    raise sqlstate 'PT422' using message='quiz_attempt_invalid';
  end;
  new.score := (scorecard->>'points')::integer;
  new.correct_count := (scorecard->>'correct')::integer;
  new.mcq_pct := case when new.section='all' and tn>0 then 100.0*tn_right/tn end;
  new.responses := null;
  select started_at into started from quiz_private.practice_clocks
    where owner_id=new.user_id and attempt_id=new.attempt_id and exam=new.exam_id;
  if started is not null then
    new.duration_seconds := round(extract(epoch from clock_timestamp()-started))::integer;
    new.verified := true;
  end if;
  return new;
end;
$$;
revoke all on function quiz_private.grade_practice() from public, anon, authenticated;
-- PostgreSQL chạy check_quiz_responses trước guard_quiz_attempt theo tên.
create or replace trigger check_quiz_responses before insert on public.quiz_attempts
  for each row execute function quiz_private.grade_practice();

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
    when a.subject = 'Vật lý' and a.exam_id in ('vat-ly-hk1-01','vat-ly-hk1-01-random') then array[12,2,8,0]
    when a.subject = 'Sinh học' and a.exam_id in ('sinh-hoc-hk1-01','sinh-hoc-hk1-01-random') then array[60,5,39,0]
    when a.subject = 'Tin học' and
      (a.exam_id ~ '^tin-[1-5]$' or a.exam_id = 'tin-1-random') then array[16,3,0,3]
    when a.subject = 'Toán' and
      (a.exam_id ~ '^toan-hk1-(0[1-9]|10)$' or a.exam_id = 'toan-hk1-01-random') then array[12,4,6,0]
    when a.subject = 'Toán' and a.exam_id = 'toan-hk1-11' then array[30,7,13,16]
    when a.subject = 'Toán' and a.exam_id = 'toan-hk1-01-v2-random' then array[12,4,6,1]
    when a.subject = 'Lịch sử' and a.exam_id = 'lich-su-hk1-04' then array[32,18,0,0]
    when a.subject = 'Lịch sử' and a.exam_id = 'lich-su-hk1-01-v2-random' then array[67,24,0,0]
    when a.subject = 'Lịch sử' and a.exam_id = 'lich-su-hk1-01' then array[11,0,0,0]
    when a.subject = 'Lịch sử' and a.exam_id = 'lich-su-hk1-02' then array[0,6,0,0]
    when a.subject = 'Lịch sử' and a.exam_id = 'lich-su-hk1-03' then array[24,0,0,0]
    when a.subject = 'Lịch sử' and a.exam_id = 'lich-su-hk1-01-random' then array[35,6,0,0]
    when a.subject = 'Hóa học' and a.exam_id in ('hoa-hoc-hk1-01','hoa-hoc-hk1-01-random') then array[58,5,22,0]
    when a.subject = 'Tiếng Anh' and a.exam_id in ('tieng-anh-hk1-01','tieng-anh-hk1-01-random') then array[36,0,0,0]
    when a.subject = 'Tiếng Anh' and a.exam_id = 'tieng-anh-hk1-02' then array[27,0,0,8]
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
      and a.verified is not false and a.section = 'all' and a.subject = p_subject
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


-- Ảnh chụp khóa đáp án V1. m = vị trí gốc, t = bốn ý, s = đáp số chuẩn hóa.
-- Không gửi đáp án này về trình duyệt qua RPC. Đối chiếu bằng node scripts/weekly-bank.cjs.
create or replace function quiz_private.weekly_bank_v1(p_subject text)
returns jsonb language sql immutable security invoker set search_path = ''
as $$
  select case p_subject
    -- BEGIN V1 KEYS
    when 'toan' then $keys$[
      ["toan-01-1-1","m1"], ["toan-01-1-10","m0"], ["toan-01-1-11","m2"], ["toan-01-1-12","m1"],
      ["toan-01-1-2","m1"], ["toan-01-1-3","m3"], ["toan-01-1-4","m3"], ["toan-01-1-5","m0"],
      ["toan-01-1-6","m0"], ["toan-01-1-7","m1"], ["toan-01-1-8","m2"], ["toan-01-1-9","m2"],
      ["toan-01-2-1","t0110"], ["toan-01-2-2","t1100"], ["toan-01-2-3","t0110"], ["toan-01-2-4","t1101"],
      ["toan-01-3-1","s25/1"], ["toan-01-3-2","s23/1"], ["toan-01-3-3","s207/100"], ["toan-01-3-4","s5/1"],
      ["toan-01-3-5","s40/1"], ["toan-01-3-6","s208/1"], ["toan-02-1-1","m1"], ["toan-02-1-10","m3"],
      ["toan-02-1-11","m1"], ["toan-02-1-12","m2"], ["toan-02-1-2","m2"], ["toan-02-1-3","m3"],
      ["toan-02-1-4","m0"], ["toan-02-1-5","m2"], ["toan-02-1-6","m0"], ["toan-02-1-7","m3"],
      ["toan-02-1-8","m1"], ["toan-02-1-9","m0"], ["toan-02-2-1","t1101"], ["toan-02-2-2","t0111"],
      ["toan-02-2-3","t1101"], ["toan-02-2-4","t1010"], ["toan-02-3-1","s49/25"], ["toan-02-3-2","s-119/1"],
      ["toan-02-3-3","s43/1"], ["toan-02-3-4","s40/1"], ["toan-02-3-5","s4/1"], ["toan-02-3-6","s24/1"],
      ["toan-03-1-1","m3"], ["toan-03-1-10","m1"], ["toan-03-1-11","m1"], ["toan-03-1-12","m2"],
      ["toan-03-1-2","m1"], ["toan-03-1-3","m2"], ["toan-03-1-4","m0"], ["toan-03-1-5","m2"],
      ["toan-03-1-6","m3"], ["toan-03-1-7","m0"], ["toan-03-1-8","m1"], ["toan-03-1-9","m0"],
      ["toan-03-2-1","t1101"], ["toan-03-2-2","t1100"], ["toan-03-2-3","t0101"], ["toan-03-2-4","t1110"],
      ["toan-03-3-1","s51/50"], ["toan-03-3-2","s15/2"], ["toan-03-3-3","s6/1"], ["toan-03-3-4","s2/1"],
      ["toan-03-3-5","s32/1"], ["toan-03-3-6","s89/50"], ["toan-04-1-1","m2"], ["toan-04-1-10","m3"],
      ["toan-04-1-11","m0"], ["toan-04-1-12","m1"], ["toan-04-1-2","m3"], ["toan-04-1-3","m3"],
      ["toan-04-1-4","m3"], ["toan-04-1-5","m3"], ["toan-04-1-6","m0"], ["toan-04-1-7","m3"],
      ["toan-04-1-8","m2"], ["toan-04-1-9","m1"], ["toan-04-2-1","t1110"], ["toan-04-2-2","t0101"],
      ["toan-04-2-3","t1001"], ["toan-04-2-4","t1010"], ["toan-04-3-1","s25/1"], ["toan-04-3-2","s11/1"],
      ["toan-04-3-3","s8/1"], ["toan-04-3-4","s251/10"], ["toan-04-3-5","s8/1"], ["toan-04-3-6","s110/1"],
      ["toan-05-1-1","m0"], ["toan-05-1-10","m3"], ["toan-05-1-11","m3"], ["toan-05-1-12","m1"],
      ["toan-05-1-2","m0"], ["toan-05-1-3","m2"], ["toan-05-1-4","m1"], ["toan-05-1-5","m2"],
      ["toan-05-1-6","m0"], ["toan-05-1-7","m3"], ["toan-05-1-8","m0"], ["toan-05-1-9","m1"],
      ["toan-05-2-1","t1101"], ["toan-05-2-2","t1110"], ["toan-05-2-3","t0011"], ["toan-05-2-4","t1101"],
      ["toan-05-3-1","s500/1"], ["toan-05-3-2","s3/25"], ["toan-05-3-3","s55/1"], ["toan-05-3-4","s45/1"],
      ["toan-05-3-5","s144/5"], ["toan-05-3-6","s13/25"], ["toan-06-1-1","m0"], ["toan-06-1-10","m2"],
      ["toan-06-1-11","m0"], ["toan-06-1-12","m0"], ["toan-06-1-2","m3"], ["toan-06-1-3","m3"],
      ["toan-06-1-4","m0"], ["toan-06-1-5","m0"], ["toan-06-1-6","m1"], ["toan-06-1-7","m0"],
      ["toan-06-1-8","m1"], ["toan-06-1-9","m2"], ["toan-06-2-1","t0100"], ["toan-06-2-2","t1001"],
      ["toan-06-2-3","t1001"], ["toan-06-2-4","t1101"], ["toan-06-3-1","s20/1"], ["toan-06-3-2","s14/1"],
      ["toan-06-3-3","s17/5"], ["toan-06-3-4","s21/5"], ["toan-06-3-5","s56/1"], ["toan-06-3-6","s17/5"],
      ["toan-07-1-1","m1"], ["toan-07-1-10","m0"], ["toan-07-1-11","m2"], ["toan-07-1-12","m3"],
      ["toan-07-1-2","m2"], ["toan-07-1-3","m0"], ["toan-07-1-4","m1"], ["toan-07-1-5","m3"],
      ["toan-07-1-6","m2"], ["toan-07-1-7","m0"], ["toan-07-1-8","m2"], ["toan-07-1-9","m3"],
      ["toan-07-2-1","t1100"], ["toan-07-2-2","t0101"], ["toan-07-2-3","t1110"], ["toan-07-2-4","t1100"],
      ["toan-07-3-1","s-7/2"], ["toan-07-3-2","s2/1"], ["toan-07-3-3","s182/5"], ["toan-07-3-4","s300/1"],
      ["toan-07-3-5","s234/5"], ["toan-07-3-6","s22/5"], ["toan-08-1-1","m0"], ["toan-08-1-10","m1"],
      ["toan-08-1-11","m3"], ["toan-08-1-12","m1"], ["toan-08-1-2","m0"], ["toan-08-1-3","m2"],
      ["toan-08-1-4","m1"], ["toan-08-1-5","m2"], ["toan-08-1-6","m1"], ["toan-08-1-7","m3"],
      ["toan-08-1-8","m3"], ["toan-08-1-9","m0"], ["toan-08-2-1","t0101"], ["toan-08-2-2","t1100"],
      ["toan-08-2-3","t0011"], ["toan-08-2-4","t0111"], ["toan-08-3-1","s15/1"], ["toan-08-3-2","s20/1"],
      ["toan-08-3-3","s3/1"], ["toan-08-3-4","s5/4"], ["toan-08-3-5","s933/1"], ["toan-08-3-6","s28/1"],
      ["toan-09-1-1","m2"], ["toan-09-1-10","m1"], ["toan-09-1-11","m0"], ["toan-09-1-12","m2"],
      ["toan-09-1-2","m1"], ["toan-09-1-3","m2"], ["toan-09-1-4","m3"], ["toan-09-1-5","m3"],
      ["toan-09-1-6","m1"], ["toan-09-1-7","m2"], ["toan-09-1-8","m3"], ["toan-09-1-9","m0"],
      ["toan-09-2-1","t1110"], ["toan-09-2-2","t0101"], ["toan-09-2-3","t0111"], ["toan-09-2-4","t1011"],
      ["toan-09-3-1","s55/1"], ["toan-09-3-2","s471/1"], ["toan-09-3-3","s8/1"], ["toan-09-3-4","s59/50"],
      ["toan-09-3-5","s30/1"], ["toan-09-3-6","s49/10"], ["toan-10-1-1","m1"], ["toan-10-1-10","m0"],
      ["toan-10-1-11","m1"], ["toan-10-1-12","m1"], ["toan-10-1-2","m0"], ["toan-10-1-3","m2"],
      ["toan-10-1-4","m0"], ["toan-10-1-5","m1"], ["toan-10-1-6","m3"], ["toan-10-1-7","m0"],
      ["toan-10-1-8","m2"], ["toan-10-1-9","m0"], ["toan-10-2-1","t1100"], ["toan-10-2-2","t0110"],
      ["toan-10-2-3","t1000"], ["toan-10-2-4","t0110"], ["toan-10-3-1","s52/5"], ["toan-10-3-2","s671/100"],
      ["toan-10-3-3","s10/1"], ["toan-10-3-4","s3/10"], ["toan-10-3-5","s6/1"], ["toan-10-3-6","s84/1"],
      ["toan-11-1-1","m1"], ["toan-11-1-10","m2"], ["toan-11-1-11","m3"], ["toan-11-1-12","m3"],
      ["toan-11-1-13","m1"], ["toan-11-1-14","m1"], ["toan-11-1-15","m23"], ["toan-11-1-16","m2"],
      ["toan-11-1-17","m0"], ["toan-11-1-18","m0"], ["toan-11-1-19","m1"], ["toan-11-1-2","m1"],
      ["toan-11-1-20","m3"], ["toan-11-1-21","m2"], ["toan-11-1-22","m1"], ["toan-11-1-23","m0"],
      ["toan-11-1-24","m2"], ["toan-11-1-25","m3"], ["toan-11-1-26","m0"], ["toan-11-1-27","m0"],
      ["toan-11-1-28","m1"], ["toan-11-1-29","m3"], ["toan-11-1-3","m0"], ["toan-11-1-30","m2"],
      ["toan-11-1-4","m2"], ["toan-11-1-5","m2"], ["toan-11-1-6","m2"], ["toan-11-1-7","m1"],
      ["toan-11-1-8","m0"], ["toan-11-1-9","m1"], ["toan-11-2-1","t1011"], ["toan-11-2-2","t1011"],
      ["toan-11-2-3","t1011"], ["toan-11-2-4","t1001"], ["toan-11-2-5","t1011"], ["toan-11-2-6","t1011"],
      ["toan-11-2-7","t1110"], ["toan-11-3-1","s-1/2"], ["toan-11-3-10","s2/1"], ["toan-11-3-11","s2/1"],
      ["toan-11-3-12","s1/3"], ["toan-11-3-13","s1/4"], ["toan-11-3-2","s-1/2"], ["toan-11-3-3","s15/23"],
      ["toan-11-3-4","s24/1"], ["toan-11-3-5","s32/1"], ["toan-11-3-6","s558/1"], ["toan-11-3-7","s7/1"],
      ["toan-11-3-8","s10/1"], ["toan-11-3-9","s-1/1"]
    ]$keys$::jsonb
    when 'tin-hoc' then $keys$[
      ["m1","m1"], ["m10","m2"], ["m11","m1"], ["m12","m2"],
      ["m13","m0"], ["m14","m1"], ["m15","m0"], ["m16","m0"],
      ["m2","m2"], ["m3","m0"], ["m4","m0"], ["m5","m1"],
      ["m6","m1"], ["m7","m1"], ["m8","m2"], ["m9","m0"],
      ["t1","t1101"], ["t2","t1101"], ["t3","t1011"], ["tin-2-mc-01","m2"],
      ["tin-2-mc-02","m0"], ["tin-2-mc-03","m1"], ["tin-2-mc-04","m1"], ["tin-2-mc-05","m3"],
      ["tin-2-mc-06","m0"], ["tin-2-mc-07","m1"], ["tin-2-mc-08","m2"], ["tin-2-mc-09","m0"],
      ["tin-2-mc-10","m3"], ["tin-2-mc-11","m2"], ["tin-2-mc-12","m1"], ["tin-2-mc-13","m0"],
      ["tin-2-mc-14","m3"], ["tin-2-mc-15","m2"], ["tin-2-mc-16","m1"], ["tin-2-tf-01","t1100"],
      ["tin-2-tf-02","t1101"], ["tin-2-tf-03","t1010"], ["tin-3-mc-01","m2"], ["tin-3-mc-02","m0"],
      ["tin-3-mc-03","m1"], ["tin-3-mc-04","m2"], ["tin-3-mc-05","m3"], ["tin-3-mc-06","m1"],
      ["tin-3-mc-07","m0"], ["tin-3-mc-08","m3"], ["tin-3-mc-09","m1"], ["tin-3-mc-10","m0"],
      ["tin-3-mc-11","m2"], ["tin-3-mc-12","m1"], ["tin-3-mc-13","m3"], ["tin-3-mc-14","m0"],
      ["tin-3-mc-15","m2"], ["tin-3-mc-16","m1"], ["tin-3-tf-01","t1011"], ["tin-3-tf-02","t1011"],
      ["tin-3-tf-03","t1010"], ["tin-4-mc-01","m1"], ["tin-4-mc-02","m0"], ["tin-4-mc-03","m1"],
      ["tin-4-mc-04","m3"], ["tin-4-mc-05","m2"], ["tin-4-mc-06","m0"], ["tin-4-mc-07","m1"],
      ["tin-4-mc-08","m0"], ["tin-4-mc-09","m1"], ["tin-4-mc-10","m2"], ["tin-4-mc-11","m3"],
      ["tin-4-mc-12","m2"], ["tin-4-mc-13","m0"], ["tin-4-mc-14","m3"], ["tin-4-mc-15","m1"],
      ["tin-4-mc-16","m2"], ["tin-4-tf-01","t1100"], ["tin-4-tf-02","t1010"], ["tin-4-tf-03","t1011"],
      ["tin-5-mc-01","m1"], ["tin-5-mc-02","m0"], ["tin-5-mc-03","m0"], ["tin-5-mc-04","m1"],
      ["tin-5-mc-05","m2"], ["tin-5-mc-06","m1"], ["tin-5-mc-07","m1"], ["tin-5-mc-08","m1"],
      ["tin-5-mc-09","m2"], ["tin-5-mc-10","m0"], ["tin-5-mc-11","m1"], ["tin-5-mc-12","m1"],
      ["tin-5-mc-13","m2"], ["tin-5-mc-14","m0"], ["tin-5-mc-15","m2"], ["tin-5-mc-16","m3"],
      ["tin-5-tf-01","t1011"], ["tin-5-tf-02","t1011"], ["tin-5-tf-03","t1011"]
    ]$keys$::jsonb
    when 'lich-su' then $keys$[
      ["lich-su-hk1-01-01","m3"], ["lich-su-hk1-01-02","m0"], ["lich-su-hk1-01-03","m0"], ["lich-su-hk1-01-04","m2"],
      ["lich-su-hk1-01-05","m0"], ["lich-su-hk1-01-06","m3"], ["lich-su-hk1-01-07","m1"], ["lich-su-hk1-01-08","m0"],
      ["lich-su-hk1-01-09","m2"], ["lich-su-hk1-01-10","m2"], ["lich-su-hk1-01-11","m2"], ["lich-su-hk1-02-01","t0110"],
      ["lich-su-hk1-02-02","t1010"], ["lich-su-hk1-02-03","t1001"], ["lich-su-hk1-02-04","t1011"], ["lich-su-hk1-02-05","t1101"],
      ["lich-su-hk1-02-06","t1011"], ["lich-su-hk1-03-01","m0"], ["lich-su-hk1-03-02","m0"], ["lich-su-hk1-03-03","m0"],
      ["lich-su-hk1-03-04","m0"], ["lich-su-hk1-03-05","m3"], ["lich-su-hk1-03-06","m0"], ["lich-su-hk1-03-07","m0"],
      ["lich-su-hk1-03-08","m0"], ["lich-su-hk1-03-09","m0"], ["lich-su-hk1-03-10","m0"], ["lich-su-hk1-03-12","m2"],
      ["lich-su-hk1-03-13","m0"], ["lich-su-hk1-03-14","m0"], ["lich-su-hk1-03-15","m3"], ["lich-su-hk1-03-16","m3"],
      ["lich-su-hk1-03-17","m1"], ["lich-su-hk1-03-18","m2"], ["lich-su-hk1-03-19","m0"], ["lich-su-hk1-03-20","m0"],
      ["lich-su-hk1-03-21","m0"], ["lich-su-hk1-03-22","m0"], ["lich-su-hk1-03-23","m2"], ["lich-su-hk1-03-24","m2"]
    ]$keys$::jsonb
    when 'hoa-hoc' then $keys$[
      ["hoa-hoc-hk1-01-01","m2"], ["hoa-hoc-hk1-01-02","m0"], ["hoa-hoc-hk1-01-03","m3"], ["hoa-hoc-hk1-01-04","m1"],
      ["hoa-hoc-hk1-01-05","m0"], ["hoa-hoc-hk1-01-06","m0"], ["hoa-hoc-hk1-01-07","m3"], ["hoa-hoc-hk1-01-08","m3"],
      ["hoa-hoc-hk1-01-09","m2"], ["hoa-hoc-hk1-01-10","m0"], ["hoa-hoc-hk1-01-11","m0"], ["hoa-hoc-hk1-01-12","m3"],
      ["hoa-hoc-hk1-01-13","m3"], ["hoa-hoc-hk1-01-14","m1"], ["hoa-hoc-hk1-01-15","m2"], ["hoa-hoc-hk1-01-16","m2"],
      ["hoa-hoc-hk1-01-17","m0"], ["hoa-hoc-hk1-01-18","m0"], ["hoa-hoc-hk1-01-19","m2"], ["hoa-hoc-hk1-01-20","m3"],
      ["hoa-hoc-hk1-01-21","m1"], ["hoa-hoc-hk1-01-22","m0"], ["hoa-hoc-hk1-01-23","m0"], ["hoa-hoc-hk1-01-24","m3"],
      ["hoa-hoc-hk1-01-25","m0"], ["hoa-hoc-hk1-01-26","m0"], ["hoa-hoc-hk1-01-27","m0"], ["hoa-hoc-hk1-01-28","m2"],
      ["hoa-hoc-hk1-01-29","m1"], ["hoa-hoc-hk1-01-30","m2"], ["hoa-hoc-hk1-01-31","m3"], ["hoa-hoc-hk1-01-32","m1"],
      ["hoa-hoc-hk1-01-33","m0"], ["hoa-hoc-hk1-01-34","m2"], ["hoa-hoc-hk1-01-35","m0"], ["hoa-hoc-hk1-01-36","m1"],
      ["hoa-hoc-hk1-01-37","m1"], ["hoa-hoc-hk1-01-38","m0"], ["hoa-hoc-hk1-01-39","m0"], ["hoa-hoc-hk1-01-40","m2"],
      ["hoa-hoc-hk1-01-41","m1"], ["hoa-hoc-hk1-01-42","m0"], ["hoa-hoc-hk1-01-43","m0"], ["hoa-hoc-hk1-01-44","m2"],
      ["hoa-hoc-hk1-01-45","m1"], ["hoa-hoc-hk1-01-46","m0"], ["hoa-hoc-hk1-01-47","m0"], ["hoa-hoc-hk1-01-48","m2"],
      ["hoa-hoc-hk1-01-49","m3"], ["hoa-hoc-hk1-01-50","m1"], ["hoa-hoc-hk1-01-51","m1"], ["hoa-hoc-hk1-01-52","m2"],
      ["hoa-hoc-hk1-01-53","m1"], ["hoa-hoc-hk1-01-54","m1"], ["hoa-hoc-hk1-01-55","m2"], ["hoa-hoc-hk1-01-56","m2"],
      ["hoa-hoc-hk1-01-57","m0"], ["hoa-hoc-hk1-01-58","m3"], ["hoa-hoc-hk1-01-59","t0011"], ["hoa-hoc-hk1-01-60","t0110"],
      ["hoa-hoc-hk1-01-61","t1101"], ["hoa-hoc-hk1-01-62","t0110"], ["hoa-hoc-hk1-01-63","t1100"], ["hoa-hoc-hk1-01-64","s5/1;2/1"],
      ["hoa-hoc-hk1-01-65","s4/1;2/1"], ["hoa-hoc-hk1-01-66","s2/1;3/1;3/1;2/1;3/1"], ["hoa-hoc-hk1-01-67","s11/1"], ["hoa-hoc-hk1-01-68","s12/1"],
      ["hoa-hoc-hk1-01-69","s3/1"], ["hoa-hoc-hk1-01-70","s2/1"], ["hoa-hoc-hk1-01-71","s1/10000000000"], ["hoa-hoc-hk1-01-72","s581/50"],
      ["hoa-hoc-hk1-01-73","s103/10"], ["hoa-hoc-hk1-01-74","s6/1"], ["hoa-hoc-hk1-01-75","s779/10"], ["hoa-hoc-hk1-01-76","s319/50"],
      ["hoa-hoc-hk1-01-77","s287/50"], ["hoa-hoc-hk1-01-78","s427/10"], ["hoa-hoc-hk1-01-79","sH2SO4.2SO3"], ["hoa-hoc-hk1-01-80","sH2SO4.4SO3"],
      ["hoa-hoc-hk1-01-81","s226/5"], ["hoa-hoc-hk1-01-82","s1107/10"], ["hoa-hoc-hk1-01-83","s145/1"], ["hoa-hoc-hk1-01-84","s235/1"],
      ["hoa-hoc-hk1-01-85","s56/1;74/1;68/1;100/1;128/1;68/1"]
    ]$keys$::jsonb
    when 'tieng-anh' then $keys$[
      ["tieng-anh-hk1-01-01","m1"], ["tieng-anh-hk1-01-02","m0"], ["tieng-anh-hk1-01-03","m2"], ["tieng-anh-hk1-01-04","m3"],
      ["tieng-anh-hk1-01-05","m3"], ["tieng-anh-hk1-01-06","m0"], ["tieng-anh-hk1-01-07","m2"], ["tieng-anh-hk1-01-08","m1"],
      ["tieng-anh-hk1-01-09","m0"], ["tieng-anh-hk1-01-10","m3"], ["tieng-anh-hk1-01-11","m1"], ["tieng-anh-hk1-01-12","m0"],
      ["tieng-anh-hk1-01-13","m2"], ["tieng-anh-hk1-01-14","m3"], ["tieng-anh-hk1-01-15","m2"], ["tieng-anh-hk1-01-16","m0"],
      ["tieng-anh-hk1-01-17","m2"], ["tieng-anh-hk1-01-18","m0"], ["tieng-anh-hk1-01-19","m1"], ["tieng-anh-hk1-01-20","m2"],
      ["tieng-anh-hk1-01-21","m1"], ["tieng-anh-hk1-01-22","m0"], ["tieng-anh-hk1-01-23","m1"], ["tieng-anh-hk1-01-24","m2"],
      ["tieng-anh-hk1-01-25","m1"], ["tieng-anh-hk1-01-26","m3"], ["tieng-anh-hk1-01-27","m2"], ["tieng-anh-hk1-01-28","m0"],
      ["tieng-anh-hk1-01-29","m1"], ["tieng-anh-hk1-01-30","m2"], ["tieng-anh-hk1-01-31","m0"], ["tieng-anh-hk1-01-32","m2"],
      ["tieng-anh-hk1-01-33","m2"], ["tieng-anh-hk1-01-34","m3"], ["tieng-anh-hk1-01-35","m3"], ["tieng-anh-hk1-01-36","m1"]
    ]$keys$::jsonb
    when 'dia-li' then $keys$[
      ["dia-li-hk1-01-01","m0"], ["dia-li-hk1-01-02","m2"], ["dia-li-hk1-01-03","m0"], ["dia-li-hk1-01-04","m3"],
      ["dia-li-hk1-01-05","m0"], ["dia-li-hk1-01-06","m1"], ["dia-li-hk1-01-07","m2"], ["dia-li-hk1-01-08","m3"],
      ["dia-li-hk1-01-09","m1"], ["dia-li-hk1-01-10","m3"], ["dia-li-hk1-01-11","m3"], ["dia-li-hk1-01-12","m2"],
      ["dia-li-hk1-01-13","m3"], ["dia-li-hk1-01-14","m0"], ["dia-li-hk1-01-15","m1"], ["dia-li-hk1-01-16","m3"],
      ["dia-li-hk1-01-17","m2"], ["dia-li-hk1-01-18","m3"], ["dia-li-hk1-01-19","m3"], ["dia-li-hk1-01-20","m0"],
      ["dia-li-hk1-01-21","m1"], ["dia-li-hk1-01-22","m3"], ["dia-li-hk1-01-23","m0"], ["dia-li-hk1-01-24","m0"],
      ["dia-li-hk1-01-25","m0"], ["dia-li-hk1-01-26","m2"], ["dia-li-hk1-01-27","m3"], ["dia-li-hk1-01-28","m2"],
      ["dia-li-hk1-01-29","m3"], ["dia-li-hk1-01-30","m3"], ["dia-li-hk1-01-31","m0"], ["dia-li-hk1-01-32","m1"],
      ["dia-li-hk1-01-33","m2"], ["dia-li-hk1-01-34","m1"], ["dia-li-hk1-01-35","m0"], ["dia-li-hk1-01-36","m1"],
      ["dia-li-hk1-01-37","m3"], ["dia-li-hk1-01-38","m3"], ["dia-li-hk1-01-39","m1"], ["dia-li-hk1-01-40","m1"],
      ["dia-li-hk1-01-41","m0"], ["dia-li-hk1-01-42","m1"], ["dia-li-hk1-01-43","m0"], ["dia-li-hk1-01-44","m0"],
      ["dia-li-hk1-01-45","m1"], ["dia-li-hk1-01-46","m3"], ["dia-li-hk1-01-47","m1"], ["dia-li-hk1-01-48","m1"],
      ["dia-li-hk1-01-49","m2"], ["dia-li-hk1-01-50","m1"], ["dia-li-hk1-01-51","m0"], ["dia-li-hk1-01-52","m0"],
      ["dia-li-hk1-01-53","m3"], ["dia-li-hk1-01-54","m3"], ["dia-li-hk1-01-55","m3"], ["dia-li-hk1-01-56","m0"],
      ["dia-li-hk1-01-57","m3"], ["dia-li-hk1-01-58","m1"], ["dia-li-hk1-01-59","m2"], ["dia-li-hk1-01-60","m0"],
      ["dia-li-hk1-01-61","t1000"], ["dia-li-hk1-01-62","t0010"], ["dia-li-hk1-01-63","t0111"], ["dia-li-hk1-01-64","t1001"],
      ["dia-li-hk1-01-65","t1100"], ["dia-li-hk1-01-66","t0100"], ["dia-li-hk1-01-67","t1001"], ["dia-li-hk1-01-68","t1010"],
      ["dia-li-hk1-01-69","t1011"], ["dia-li-hk1-01-70","t0101"], ["dia-li-hk1-01-71","s162/5"]
    ]$keys$::jsonb
    when 'gdktpl' then $keys$[
      ["gdktpl-hk1-01-01","m0"], ["gdktpl-hk1-01-02","m2"], ["gdktpl-hk1-01-03","m0"], ["gdktpl-hk1-01-04","m1"],
      ["gdktpl-hk1-01-05","m2"], ["gdktpl-hk1-01-06","m0"], ["gdktpl-hk1-01-07","m3"], ["gdktpl-hk1-01-08","m1"],
      ["gdktpl-hk1-01-09","m1"], ["gdktpl-hk1-01-10","m3"], ["gdktpl-hk1-01-11","m0"], ["gdktpl-hk1-01-12","m1"],
      ["gdktpl-hk1-01-13","m2"], ["gdktpl-hk1-01-14","m3"], ["gdktpl-hk1-01-15","m0"], ["gdktpl-hk1-01-16","m1"],
      ["gdktpl-hk1-01-17","m2"], ["gdktpl-hk1-01-18","m0"], ["gdktpl-hk1-01-19","m1"], ["gdktpl-hk1-01-20","m1"],
      ["gdktpl-hk1-01-21","m2"], ["gdktpl-hk1-01-22","m0"], ["gdktpl-hk1-01-23","m1"], ["gdktpl-hk1-01-24","m2"],
      ["gdktpl-hk1-01-25","m2"], ["gdktpl-hk1-01-26","m0"], ["gdktpl-hk1-01-27","m1"], ["gdktpl-hk1-01-28","m1"],
      ["gdktpl-hk1-01-29","m1"], ["gdktpl-hk1-01-30","m0"], ["gdktpl-hk1-01-31","m2"], ["gdktpl-hk1-01-32","m3"],
      ["gdktpl-hk1-01-33","m0"], ["gdktpl-hk1-01-34","m1"], ["gdktpl-hk1-01-35","m1"], ["gdktpl-hk1-01-36","m2"],
      ["gdktpl-hk1-01-37","m0"], ["gdktpl-hk1-01-38","m1"], ["gdktpl-hk1-01-39","m2"], ["gdktpl-hk1-01-40","m3"],
      ["gdktpl-hk1-01-41","m0"], ["gdktpl-hk1-01-42","m1"], ["gdktpl-hk1-01-43","m1"], ["gdktpl-hk1-01-44","m3"],
      ["gdktpl-hk1-01-45","m0"], ["gdktpl-hk1-01-46","m2"], ["gdktpl-hk1-01-47","m3"], ["gdktpl-hk1-01-48","m0"],
      ["gdktpl-hk1-01-49","m0"], ["gdktpl-hk1-01-50","m1"], ["gdktpl-hk1-01-51","m0"], ["gdktpl-hk1-01-52","m0"],
      ["gdktpl-hk1-01-53","m2"], ["gdktpl-hk1-01-54","m1"], ["gdktpl-hk1-01-55","m0"], ["gdktpl-hk1-01-56","m0"],
      ["gdktpl-hk1-01-57","m0"], ["gdktpl-hk1-01-58","m3"], ["gdktpl-hk1-01-59","m1"], ["gdktpl-hk1-01-60","m2"],
      ["gdktpl-hk1-01-61","m1"], ["gdktpl-hk1-01-62","m1"], ["gdktpl-hk1-01-63","t1111"], ["gdktpl-hk1-01-64","t0100"],
      ["gdktpl-hk1-01-65","t0110"], ["gdktpl-hk1-01-66","t1110"], ["gdktpl-hk1-01-67","t0110"], ["gdktpl-hk1-01-68","t0010"],
      ["gdktpl-hk1-01-69","t1011"], ["gdktpl-hk1-01-70","t1010"], ["gdktpl-hk1-01-71","t1010"], ["gdktpl-hk1-01-72","t1111"],
      ["gdktpl-hk1-01-73","t1110"], ["gdktpl-hk1-01-74","t1101"], ["gdktpl-hk1-01-75","t1101"]
    ]$keys$::jsonb
    when 'sinh-hoc' then $keys$[
      ["sinh-hoc-hk1-01-001","m2"], ["sinh-hoc-hk1-01-002","m3"], ["sinh-hoc-hk1-01-003","m0"], ["sinh-hoc-hk1-01-004","m0"],
      ["sinh-hoc-hk1-01-005","m1"], ["sinh-hoc-hk1-01-006","m2"], ["sinh-hoc-hk1-01-007","m2"], ["sinh-hoc-hk1-01-008","m2"],
      ["sinh-hoc-hk1-01-009","m1"], ["sinh-hoc-hk1-01-010","m1"], ["sinh-hoc-hk1-01-011","m0"], ["sinh-hoc-hk1-01-012","m0"],
      ["sinh-hoc-hk1-01-013","m0"], ["sinh-hoc-hk1-01-014","m0"], ["sinh-hoc-hk1-01-015","m2"], ["sinh-hoc-hk1-01-016","m3"],
      ["sinh-hoc-hk1-01-017","m1"], ["sinh-hoc-hk1-01-018","m2"], ["sinh-hoc-hk1-01-019","m0"], ["sinh-hoc-hk1-01-020","m2"],
      ["sinh-hoc-hk1-01-021","m0"], ["sinh-hoc-hk1-01-022","m0"], ["sinh-hoc-hk1-01-023","m0"], ["sinh-hoc-hk1-01-024","m3"],
      ["sinh-hoc-hk1-01-025","m0"], ["sinh-hoc-hk1-01-026","m2"], ["sinh-hoc-hk1-01-027","m3"], ["sinh-hoc-hk1-01-028","m1"],
      ["sinh-hoc-hk1-01-029","m1"], ["sinh-hoc-hk1-01-030","m1"], ["sinh-hoc-hk1-01-031","m2"], ["sinh-hoc-hk1-01-032","m2"],
      ["sinh-hoc-hk1-01-033","m0"], ["sinh-hoc-hk1-01-034","m2"], ["sinh-hoc-hk1-01-035","m1"], ["sinh-hoc-hk1-01-036","m3"],
      ["sinh-hoc-hk1-01-037","m1"], ["sinh-hoc-hk1-01-038","m1"], ["sinh-hoc-hk1-01-039","m0"], ["sinh-hoc-hk1-01-040","m1"],
      ["sinh-hoc-hk1-01-041","m1"], ["sinh-hoc-hk1-01-042","m3"], ["sinh-hoc-hk1-01-043","m3"], ["sinh-hoc-hk1-01-044","m1"],
      ["sinh-hoc-hk1-01-045","m1"], ["sinh-hoc-hk1-01-046","m1"], ["sinh-hoc-hk1-01-047","m2"], ["sinh-hoc-hk1-01-048","m3"],
      ["sinh-hoc-hk1-01-049","m1"], ["sinh-hoc-hk1-01-050","m1"], ["sinh-hoc-hk1-01-051","m1"], ["sinh-hoc-hk1-01-052","m0"],
      ["sinh-hoc-hk1-01-053","m2"], ["sinh-hoc-hk1-01-054","m0"], ["sinh-hoc-hk1-01-055","m0"], ["sinh-hoc-hk1-01-056","m2"],
      ["sinh-hoc-hk1-01-057","m1"], ["sinh-hoc-hk1-01-058","m3"], ["sinh-hoc-hk1-01-059","m3"], ["sinh-hoc-hk1-01-060","m0"],
      ["sinh-hoc-hk1-01-061","t1111"], ["sinh-hoc-hk1-01-062","t1101"], ["sinh-hoc-hk1-01-063","t1111"], ["sinh-hoc-hk1-01-064","t1111"],
      ["sinh-hoc-hk1-01-065","t1001"], ["sinh-hoc-hk1-01-066","s4/1"], ["sinh-hoc-hk1-01-067","s2/1"], ["sinh-hoc-hk1-01-068","s2/1"],
      ["sinh-hoc-hk1-01-069","s123/1"], ["sinh-hoc-hk1-01-070","s4/1"], ["sinh-hoc-hk1-01-071","s3/1"], ["sinh-hoc-hk1-01-072","s1234/1"],
      ["sinh-hoc-hk1-01-073","s4/1"], ["sinh-hoc-hk1-01-074","s3/1"], ["sinh-hoc-hk1-01-075","s1/1"], ["sinh-hoc-hk1-01-076","s3/1"],
      ["sinh-hoc-hk1-01-077","s1/1"], ["sinh-hoc-hk1-01-078","s2/1"], ["sinh-hoc-hk1-01-079","s2/1"], ["sinh-hoc-hk1-01-080","s1/1"],
      ["sinh-hoc-hk1-01-081","s4/1"], ["sinh-hoc-hk1-01-082","s3/1"], ["sinh-hoc-hk1-01-083","s1/1"], ["sinh-hoc-hk1-01-084","s1/1"],
      ["sinh-hoc-hk1-01-085","s1234/1"], ["sinh-hoc-hk1-01-086","s2/1"], ["sinh-hoc-hk1-01-087","s2/1"], ["sinh-hoc-hk1-01-088","s3/1"],
      ["sinh-hoc-hk1-01-089","s1/1"], ["sinh-hoc-hk1-01-090","s4132/1"], ["sinh-hoc-hk1-01-091","s2/1"], ["sinh-hoc-hk1-01-092","s234/1"],
      ["sinh-hoc-hk1-01-093","s4/1"], ["sinh-hoc-hk1-01-094","s3/1"], ["sinh-hoc-hk1-01-095","s3/1"], ["sinh-hoc-hk1-01-096","s4/1"],
      ["sinh-hoc-hk1-01-097","s135/1"], ["sinh-hoc-hk1-01-098","s14/1"], ["sinh-hoc-hk1-01-099","s124/1"], ["sinh-hoc-hk1-01-100","s3/25"],
      ["sinh-hoc-hk1-01-101","s27/100"], ["sinh-hoc-hk1-01-102","s30/1"], ["sinh-hoc-hk1-01-103","s31/100"], ["sinh-hoc-hk1-01-104","s7/50"]
    ]$keys$::jsonb
    when 'vat-ly' then $keys$[
      ["vat-ly-hk1-01-001","m1"], ["vat-ly-hk1-01-002","m3"], ["vat-ly-hk1-01-003","m3"], ["vat-ly-hk1-01-004","m3"],
      ["vat-ly-hk1-01-005","m3"], ["vat-ly-hk1-01-006","m3"], ["vat-ly-hk1-01-007","m2"], ["vat-ly-hk1-01-008","m2"],
      ["vat-ly-hk1-01-009","m0"], ["vat-ly-hk1-01-010","m3"], ["vat-ly-hk1-01-011","m1"], ["vat-ly-hk1-01-012","m1"],
      ["vat-ly-hk1-01-013","t1111"], ["vat-ly-hk1-01-014","t1111"], ["vat-ly-hk1-01-015","s1/25"], ["vat-ly-hk1-01-016","s50/1"],
      ["vat-ly-hk1-01-017","s48/1"], ["vat-ly-hk1-01-018","s3/1"], ["vat-ly-hk1-01-019","s1/1"], ["vat-ly-hk1-01-020","s500/1"],
      ["vat-ly-hk1-01-021","s30/1"], ["vat-ly-hk1-01-022","s500/1"]
    ]$keys$::jsonb
    -- END V1 KEYS
    else null::jsonb end;
$$;
revoke all on function quiz_private.weekly_bank_v1(text) from public, anon, authenticated;

-- Phép hoán vị giống weekly/core.js. Chỉ số trong mảng JSON bắt đầu từ 0.
create or replace function quiz_private.weekly_draw_v1(p_subject text, p_monday date)
returns jsonb language plpgsql immutable security invoker set search_path = ''
as $$
declare
  bank jsonb := quiz_private.weekly_bank_v1(p_subject);
  n integer;
  seed bigint;
  positions integer[];
  picked jsonb := '[]'::jsonb;
  j integer;
begin
  -- Giữ nguyên bộ câu đã mở, thêm các câu tự chấm từ thứ Hai kế tiếp.
  if p_subject='lich-su' and p_monday >= date '2027-01-04' then
    -- BEGIN HISTORY 04
    bank := bank || $cd4$[["lich-su-hk1-04-01","m0"],["lich-su-hk1-04-02","m3"],["lich-su-hk1-04-03","m3"],["lich-su-hk1-04-04","m2"],["lich-su-hk1-04-05","m3"],["lich-su-hk1-04-06","m0"],["lich-su-hk1-04-07","m2"],["lich-su-hk1-04-08","m1"],["lich-su-hk1-04-09","m2"],["lich-su-hk1-04-10","m0"],["lich-su-hk1-04-11","m3"],["lich-su-hk1-04-12","m1"],["lich-su-hk1-04-13","m0"],["lich-su-hk1-04-14","m0"],["lich-su-hk1-04-15","m1"],["lich-su-hk1-04-16","m1"],["lich-su-hk1-04-17","m0"],["lich-su-hk1-04-18","m1"],["lich-su-hk1-04-19","m2"],["lich-su-hk1-04-20","m2"],["lich-su-hk1-04-21","m1"],["lich-su-hk1-04-22","m2"],["lich-su-hk1-04-23","m3"],["lich-su-hk1-04-24","m0"],["lich-su-hk1-04-25","m3"],["lich-su-hk1-04-26","m1"],["lich-su-hk1-04-27","m2"],["lich-su-hk1-04-28","m3"],["lich-su-hk1-04-29","m0"],["lich-su-hk1-04-30","m1"],["lich-su-hk1-04-31","m1"],["lich-su-hk1-04-32","m1"],["lich-su-hk1-04-33","t0111"],["lich-su-hk1-04-34","t1010"],["lich-su-hk1-04-35","t1000"],["lich-su-hk1-04-36","t0100"],["lich-su-hk1-04-37","t0011"],["lich-su-hk1-04-38","t1110"],["lich-su-hk1-04-39","t1110"],["lich-su-hk1-04-40","t0101"],["lich-su-hk1-04-41","t1001"],["lich-su-hk1-04-42","t0101"],["lich-su-hk1-04-43","t1000"],["lich-su-hk1-04-44","t1001"],["lich-su-hk1-04-45","t1010"],["lich-su-hk1-04-46","t0010"],["lich-su-hk1-04-47","t1011"],["lich-su-hk1-04-48","t1001"],["lich-su-hk1-04-49","t0110"],["lich-su-hk1-04-50","t1010"]]$cd4$::jsonb;
    -- END HISTORY 04
  end if;
  if p_subject='tieng-anh' and p_monday >= date '2027-01-04' then
    -- BEGIN ENGLISH 02
    bank := bank || $ta2$[["tieng-anh-hk1-02-01","m0"],["tieng-anh-hk1-02-02","m0"],["tieng-anh-hk1-02-03","m2"],["tieng-anh-hk1-02-04","m0"],["tieng-anh-hk1-02-05","m0"],["tieng-anh-hk1-02-06","m2"],["tieng-anh-hk1-02-07","m0"],["tieng-anh-hk1-02-08","m2"],["tieng-anh-hk1-02-09","m3"],["tieng-anh-hk1-02-10","m1"],["tieng-anh-hk1-02-11","m0"],["tieng-anh-hk1-02-12","m2"],["tieng-anh-hk1-02-13","m3"],["tieng-anh-hk1-02-14","m1"],["tieng-anh-hk1-02-15","m3"],["tieng-anh-hk1-02-16","m1"],["tieng-anh-hk1-02-17","m1"],["tieng-anh-hk1-02-18","m0"],["tieng-anh-hk1-02-19","m0"],["tieng-anh-hk1-02-20","m0"],["tieng-anh-hk1-02-21","m0"],["tieng-anh-hk1-02-22","m1"],["tieng-anh-hk1-02-23","m2"],["tieng-anh-hk1-02-24","m1"],["tieng-anh-hk1-02-25","m3"],["tieng-anh-hk1-02-28","m1"],["tieng-anh-hk1-02-29","m2"]]$ta2$::jsonb;
    -- END ENGLISH 02
  end if;
  n := jsonb_array_length(bank);
  if n is null or n < 20 or p_monday is null or extract(isodow from p_monday) <> 1 then
    raise sqlstate 'PT422' using message = 'weekly_pool';
  end if;
  seed := (extract(isoyear from p_monday)::bigint * 100 + extract(week from p_monday)::bigint)
          * 1009 + ascii(p_subject) * 31 + length(p_subject);
  positions := array(select generate_series(0, n-1));
  for i in 1..20 loop
    seed := (seed * 48271) % 2147483647;
    j := i + (seed % (n-i+1))::integer;
    picked := picked || jsonb_build_array(bank -> positions[j]);
    positions[j] := positions[i];
  end loop;
  return picked;
end;
$$;
revoke all on function quiz_private.weekly_draw_v1(text,date) from public, anon, authenticated;

-- Cấp mã lượt cho phiên thật, kiểm tra cả 20 mã câu và thứ tự trước khi cho thi.
create or replace function quiz_private.weekly_start(p_subject text, p_monday date, p_ids text[])
returns uuid language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  started timestamptz;
  expected text[];
  ticket uuid;
begin
  if uid is null or (auth.jwt()->>'is_anonymous') is distinct from 'false' then
    raise sqlstate 'PT401' using message = 'weekly_login';
  end if;
  -- Tuần tự hóa thao tác bắt đầu của từng người, không khóa các bạn khác.
  perform 1 from public.quiz_profiles p where p.user_id = uid for update;
  if not found then raise sqlstate 'PT403' using message = 'weekly_profile'; end if;
  started := clock_timestamp();
  if p_monday is distinct from date_trunc('week', started at time zone 'Asia/Ho_Chi_Minh')::date then
    raise sqlstate 'PT409' using message = 'weekly_closed';
  end if;
  if (select count(*) from quiz_private.weekly_runs r
      where r.user_id = uid and r.started_at >= started - interval '1 minute') >= 6 then
    raise sqlstate 'PT429' using message = 'weekly_limit';
  end if;
  select array_agg(item ->> 0 order by ord) into expected
    from jsonb_array_elements(quiz_private.weekly_draw_v1(p_subject, p_monday))
      with ordinality as t(item, ord);
  if p_ids is distinct from expected then
    raise sqlstate 'PT422' using message = 'weekly_mismatch';
  end if;
  insert into quiz_private.weekly_runs (user_id, subject, monday, started_at)
    values (uid, p_subject, p_monday, started) returning run_id into ticket;
  return ticket;
end;
$$;

-- Không nhận điểm, số câu đúng, thời gian hay danh tính từ máy khách.
-- Khóa một lượt khi nộp. Gửi lại sau mất mạng chỉ trả về kết quả đã chốt.
create or replace function quiz_private.weekly_finish(p_run uuid, p_answers text[])
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  ended timestamptz := statement_timestamp();
  attempt quiz_private.weekly_runs%rowtype;
  questions jsonb;
  expected text;
  given text;
  ms integer;
  units integer;
  points integer := 0;
  correct integer := 0;
  streak integer := 0;
begin
  if uid is null or (auth.jwt()->>'is_anonymous') is distinct from 'false' then
    raise sqlstate 'PT401' using message = 'weekly_login';
  end if;
  select * into attempt from quiz_private.weekly_runs r
    where r.run_id = p_run and r.user_id = uid for update;
  if not found then raise sqlstate 'PT404' using message = 'weekly_unknown'; end if;
  if attempt.completed_at is null then
    if attempt.monday <> date_trunc('week', ended at time zone 'Asia/Ho_Chi_Minh')::date then
      raise sqlstate 'PT409' using message = 'weekly_closed';
    end if;
    ms := floor(extract(epoch from (ended-attempt.started_at)) * 1000)::integer;
    if ms < 10000 then raise sqlstate 'PT422' using message = 'weekly_too_fast'; end if;
    if array_ndims(p_answers) is distinct from 1 or array_lower(p_answers,1) is distinct from 1
       or cardinality(p_answers) is distinct from 20 then
      raise sqlstate 'PT422' using message = 'weekly_answers';
    end if;
    questions := quiz_private.weekly_draw_v1(attempt.subject, attempt.monday);
    for i in 1..20 loop
      expected := questions -> (i-1) ->> 1;
      given := p_answers[i];
      units := 0;
      if length(given) > 128 or expected is null then
        raise sqlstate 'PT422' using message = 'weekly_answers';
      end if;
      if given is null then
        units := 0;
      elsif left(expected,1) = 't' and given ~ '^[01]{4}$' then
        for k in 1..4 loop
          if substr(given,k,1) = substr(expected,k+1,1) then units := units + 1; end if;
        end loop;
      elsif left(expected,1) = 'm' and given ~ '^[0-3]$' then
        if strpos(substr(expected,2),given) > 0 then units := 4; end if;
      elsif left(expected,1) = 's' then
        if given = substr(expected,2) then units := 4; end if;
      else
        raise sqlstate 'PT422' using message = 'weekly_answers';
      end if;
      if units = 4 then
        points := points + 100 + least(streak, 5) * 10;
        correct := correct + 1;
        streak := streak + 1;
      else
        points := points + (array[0,10,25,50])[units+1];
        streak := 0;
      end if;
    end loop;
    update quiz_private.weekly_runs
      set completed_at = ended, elapsed_ms = ms, score = points, correct_count = correct
      where run_id = p_run and user_id = uid and completed_at is null
      returning * into attempt;
  end if;
  return jsonb_build_object('score', attempt.score, 'correct', attempt.correct_count,
                            'ms', attempt.elapsed_ms, 'ref', attempt.share_ref);
end;
$$;

-- Chỉ công khai biệt danh và thành tích cho người đã đăng nhập. Không trả user_id.
-- Đối chiếu người thách bằng mã chia sẻ khác với mã lượt, giới hạn cùng môn và tuần.
create or replace function quiz_private.weekly_board(p_subject text, p_previous boolean, p_ref uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  this_week date := date_trunc('week', statement_timestamp() at time zone 'Asia/Ho_Chi_Minh')::date;
  target date := this_week - case when p_previous then 7 else 0 end;
  ranking jsonb;
  rival jsonb;
begin
  if uid is null or (auth.jwt()->>'is_anonymous') is distinct from 'false' then
    raise sqlstate 'PT401' using message = 'weekly_login';
  end if;
  if quiz_private.weekly_bank_v1(p_subject) is null then
    raise sqlstate 'PT422' using message = 'weekly_pool';
  end if;
  with best as (
    select distinct on (r.user_id) r.user_id, r.score, r.elapsed_ms, r.completed_at, r.share_ref
    from quiz_private.weekly_runs r
    where r.monday = target and r.subject = p_subject and r.completed_at is not null
    order by r.user_id, r.score desc, r.elapsed_ms, r.completed_at, r.run_id
  )
  select coalesce(jsonb_agg(
    jsonb_build_object('name', p.nickname, 'score', b.score, 'ms', b.elapsed_ms, 'isYou', b.user_id = uid)
      || case when b.user_id = uid then jsonb_build_object('ref', b.share_ref) else '{}'::jsonb end
    order by b.score desc, b.elapsed_ms, b.completed_at, b.user_id
  ), '[]'::jsonb) into ranking
  from best b join public.quiz_profiles p on p.user_id = b.user_id;
  if p_ref is not null then
    select jsonb_build_object('score', r.score, 'ms', r.elapsed_ms) into rival
      from quiz_private.weekly_runs r
      where r.share_ref = p_ref and r.monday = target and r.subject = p_subject and r.completed_at is not null;
  end if;
  return jsonb_build_object('week', target, 'rows', ranking, 'rival', rival,
    'serverMs', floor(extract(epoch from statement_timestamp()) * 1000)::bigint);
end;
$$;

revoke all on function quiz_private.weekly_start(text,date,text[]),
  quiz_private.weekly_finish(uuid,text[]), quiz_private.weekly_board(text,boolean,uuid)
  from public, anon, authenticated;
grant execute on function quiz_private.weekly_start(text,date,text[]),
  quiz_private.weekly_finish(uuid,text[]), quiz_private.weekly_board(text,boolean,uuid)
  to authenticated;


create or replace function quiz_duels.bank_v1(exam text)
returns jsonb language sql immutable security invoker set search_path = ''
as $$
  select case exam
    -- BEGIN MATCH V1
    when 'tin-1' then $bank${"subject":"tin-hoc","version":"40505ec23d3c051ee8663d544c211a5f091fd6d0c7fb144ec7e0a442d035f1a6","keys":[["m1","m1"],["m2","m2"],["m3","m0"],["m4","m0"],["m5","m1"],["m6","m1"],["m7","m1"],["m8","m2"],["m9","m0"],["m10","m2"],["m11","m1"],["m12","m2"],["m13","m0"],["m14","m1"],["m15","m0"],["m16","m0"],["t1","t1101"],["t2","t1101"],["t3","t1011"]]}$bank$::jsonb
    when 'tin-2' then $bank${"subject":"tin-hoc","version":"2c95ae6c6ccedd3620b9b9899c10220352f140725bbbdee9da53bf5dbdd1d564","keys":[["tin-2-mc-01","m2"],["tin-2-mc-02","m0"],["tin-2-mc-03","m1"],["tin-2-mc-04","m1"],["tin-2-mc-05","m3"],["tin-2-mc-06","m0"],["tin-2-mc-07","m1"],["tin-2-mc-08","m2"],["tin-2-mc-09","m0"],["tin-2-mc-10","m3"],["tin-2-mc-11","m2"],["tin-2-mc-12","m1"],["tin-2-mc-13","m0"],["tin-2-mc-14","m3"],["tin-2-mc-15","m2"],["tin-2-mc-16","m1"],["tin-2-tf-01","t1100"],["tin-2-tf-02","t1101"],["tin-2-tf-03","t1010"]]}$bank$::jsonb
    when 'tin-3' then $bank${"subject":"tin-hoc","version":"0e38d656b722755c40b8ba4fa1fb8af5c6cf28fee056c3e07bff86c971dbff07","keys":[["tin-3-mc-01","m2"],["tin-3-mc-02","m0"],["tin-3-mc-03","m1"],["tin-3-mc-04","m2"],["tin-3-mc-05","m3"],["tin-3-mc-06","m1"],["tin-3-mc-07","m0"],["tin-3-mc-08","m3"],["tin-3-mc-09","m1"],["tin-3-mc-10","m0"],["tin-3-mc-11","m2"],["tin-3-mc-12","m1"],["tin-3-mc-13","m3"],["tin-3-mc-14","m0"],["tin-3-mc-15","m2"],["tin-3-mc-16","m1"],["tin-3-tf-01","t1011"],["tin-3-tf-02","t1011"],["tin-3-tf-03","t1010"]]}$bank$::jsonb
    when 'tin-4' then $bank${"subject":"tin-hoc","version":"06a723b7e2c4759e5bfe98d234d611a52457ed1d07e14b9211465bb12a4a8b56","keys":[["tin-4-mc-01","m1"],["tin-4-mc-02","m0"],["tin-4-mc-03","m1"],["tin-4-mc-04","m3"],["tin-4-mc-05","m2"],["tin-4-mc-06","m0"],["tin-4-mc-07","m1"],["tin-4-mc-08","m0"],["tin-4-mc-09","m1"],["tin-4-mc-10","m2"],["tin-4-mc-11","m3"],["tin-4-mc-12","m2"],["tin-4-mc-13","m0"],["tin-4-mc-14","m3"],["tin-4-mc-15","m1"],["tin-4-mc-16","m2"],["tin-4-tf-01","t1100"],["tin-4-tf-02","t1010"],["tin-4-tf-03","t1011"]]}$bank$::jsonb
    when 'tin-5' then $bank${"subject":"tin-hoc","version":"bd37061fc7852e2f693d9984e4e0d27234e98475aaee803244b4b4745e5d40f7","keys":[["tin-5-mc-01","m1"],["tin-5-mc-02","m0"],["tin-5-mc-03","m0"],["tin-5-mc-04","m1"],["tin-5-mc-05","m2"],["tin-5-mc-06","m1"],["tin-5-mc-07","m1"],["tin-5-mc-08","m1"],["tin-5-mc-09","m2"],["tin-5-mc-10","m0"],["tin-5-mc-11","m1"],["tin-5-mc-12","m1"],["tin-5-mc-13","m2"],["tin-5-mc-14","m0"],["tin-5-mc-15","m2"],["tin-5-mc-16","m3"],["tin-5-tf-01","t1011"],["tin-5-tf-02","t1011"],["tin-5-tf-03","t1011"]]}$bank$::jsonb
    when 'toan-hk1-01' then $bank${"subject":"toan","version":"2d3a9e0076dc4472b9390934e09d74f599206cd93048ba379287d933f7881a3c","keys":[["toan-01-1-1","m1"],["toan-01-1-2","m1"],["toan-01-1-3","m3"],["toan-01-1-4","m3"],["toan-01-1-5","m0"],["toan-01-1-6","m0"],["toan-01-1-7","m1"],["toan-01-1-8","m2"],["toan-01-1-9","m2"],["toan-01-1-10","m0"],["toan-01-1-11","m2"],["toan-01-1-12","m1"],["toan-01-2-1","t0110"],["toan-01-2-2","t1100"],["toan-01-2-3","t0110"],["toan-01-2-4","t1101"],["toan-01-3-1","s25/1"],["toan-01-3-2","s23/1"],["toan-01-3-3","s207/100"],["toan-01-3-4","s5/1"],["toan-01-3-5","s40/1"],["toan-01-3-6","s208/1"]]}$bank$::jsonb
    when 'toan-hk1-02' then $bank${"subject":"toan","version":"e58a03773cfe3c62de11d41f6c1bbf47ef1efc0c16bb181df5316e36fd62f365","keys":[["toan-02-1-1","m1"],["toan-02-1-2","m2"],["toan-02-1-3","m3"],["toan-02-1-4","m0"],["toan-02-1-5","m2"],["toan-02-1-6","m0"],["toan-02-1-7","m3"],["toan-02-1-8","m1"],["toan-02-1-9","m0"],["toan-02-1-10","m3"],["toan-02-1-11","m1"],["toan-02-1-12","m2"],["toan-02-2-1","t1101"],["toan-02-2-2","t0111"],["toan-02-2-3","t1101"],["toan-02-2-4","t1010"],["toan-02-3-1","s49/25"],["toan-02-3-2","s-119/1"],["toan-02-3-3","s43/1"],["toan-02-3-4","s40/1"],["toan-02-3-5","s4/1"],["toan-02-3-6","s24/1"]]}$bank$::jsonb
    when 'toan-hk1-03' then $bank${"subject":"toan","version":"bbf939826a9836d00823b38c6ce131abc6d5ca040ec62b9c32fd9fe7b49ee16a","keys":[["toan-03-1-1","m3"],["toan-03-1-2","m1"],["toan-03-1-3","m2"],["toan-03-1-4","m0"],["toan-03-1-5","m2"],["toan-03-1-6","m3"],["toan-03-1-7","m0"],["toan-03-1-8","m1"],["toan-03-1-9","m0"],["toan-03-1-10","m1"],["toan-03-1-11","m1"],["toan-03-1-12","m2"],["toan-03-2-1","t1101"],["toan-03-2-2","t1100"],["toan-03-2-3","t0101"],["toan-03-2-4","t1110"],["toan-03-3-1","s51/50"],["toan-03-3-2","s15/2"],["toan-03-3-3","s6/1"],["toan-03-3-4","s2/1"],["toan-03-3-5","s32/1"],["toan-03-3-6","s89/50"]]}$bank$::jsonb
    when 'toan-hk1-04' then $bank${"subject":"toan","version":"27adbfb41c70b00c976ae21009627bba5d5fc3e308e3e6cb246df07b1ca1db5f","keys":[["toan-04-1-1","m2"],["toan-04-1-2","m3"],["toan-04-1-3","m3"],["toan-04-1-4","m3"],["toan-04-1-5","m3"],["toan-04-1-6","m0"],["toan-04-1-7","m3"],["toan-04-1-8","m2"],["toan-04-1-9","m1"],["toan-04-1-10","m3"],["toan-04-1-11","m0"],["toan-04-1-12","m1"],["toan-04-2-1","t1110"],["toan-04-2-2","t0101"],["toan-04-2-3","t1001"],["toan-04-2-4","t1010"],["toan-04-3-1","s25/1"],["toan-04-3-2","s11/1"],["toan-04-3-3","s8/1"],["toan-04-3-4","s251/10"],["toan-04-3-5","s8/1"],["toan-04-3-6","s110/1"]]}$bank$::jsonb
    when 'toan-hk1-05' then $bank${"subject":"toan","version":"e84b86f89f62db9dfe543cff9a5ab81ced325582d3625a36f9928154d98af93b","keys":[["toan-05-1-1","m0"],["toan-05-1-2","m0"],["toan-05-1-3","m2"],["toan-05-1-4","m1"],["toan-05-1-5","m2"],["toan-05-1-6","m0"],["toan-05-1-7","m3"],["toan-05-1-8","m0"],["toan-05-1-9","m1"],["toan-05-1-10","m3"],["toan-05-1-11","m3"],["toan-05-1-12","m1"],["toan-05-2-1","t1101"],["toan-05-2-2","t1110"],["toan-05-2-3","t0011"],["toan-05-2-4","t1101"],["toan-05-3-1","s500/1"],["toan-05-3-2","s3/25"],["toan-05-3-3","s55/1"],["toan-05-3-4","s45/1"],["toan-05-3-5","s144/5"],["toan-05-3-6","s13/25"]]}$bank$::jsonb
    when 'toan-hk1-06' then $bank${"subject":"toan","version":"04761b833f86760bf07ccff3c2e76cdb4c64f3de2e0c32f929b061b236ff90cd","keys":[["toan-06-1-1","m0"],["toan-06-1-2","m3"],["toan-06-1-3","m3"],["toan-06-1-4","m0"],["toan-06-1-5","m0"],["toan-06-1-6","m1"],["toan-06-1-7","m0"],["toan-06-1-8","m1"],["toan-06-1-9","m2"],["toan-06-1-10","m2"],["toan-06-1-11","m0"],["toan-06-1-12","m0"],["toan-06-2-1","t0100"],["toan-06-2-2","t1001"],["toan-06-2-3","t1001"],["toan-06-2-4","t1101"],["toan-06-3-1","s20/1"],["toan-06-3-2","s14/1"],["toan-06-3-3","s17/5"],["toan-06-3-4","s21/5"],["toan-06-3-5","s56/1"],["toan-06-3-6","s17/5"]]}$bank$::jsonb
    when 'toan-hk1-07' then $bank${"subject":"toan","version":"5ce1fd012a5cde5dc6056ee3b668f83897559b2402724d22496ceca8fdff60e0","keys":[["toan-07-1-1","m1"],["toan-07-1-2","m2"],["toan-07-1-3","m0"],["toan-07-1-4","m1"],["toan-07-1-5","m3"],["toan-07-1-6","m2"],["toan-07-1-7","m0"],["toan-07-1-8","m2"],["toan-07-1-9","m3"],["toan-07-1-10","m0"],["toan-07-1-11","m2"],["toan-07-1-12","m3"],["toan-07-2-1","t1100"],["toan-07-2-2","t0101"],["toan-07-2-3","t1110"],["toan-07-2-4","t1100"],["toan-07-3-1","s-7/2"],["toan-07-3-2","s2/1"],["toan-07-3-3","s182/5"],["toan-07-3-4","s300/1"],["toan-07-3-5","s234/5"],["toan-07-3-6","s22/5"]]}$bank$::jsonb
    when 'toan-hk1-08' then $bank${"subject":"toan","version":"6aff7df2d6739c31ac7762d09574ab01163568a2c0368fe3bd9208a1d78bcc8d","keys":[["toan-08-1-1","m0"],["toan-08-1-2","m0"],["toan-08-1-3","m2"],["toan-08-1-4","m1"],["toan-08-1-5","m2"],["toan-08-1-6","m1"],["toan-08-1-7","m3"],["toan-08-1-8","m3"],["toan-08-1-9","m0"],["toan-08-1-10","m1"],["toan-08-1-11","m3"],["toan-08-1-12","m1"],["toan-08-2-1","t0101"],["toan-08-2-2","t1100"],["toan-08-2-3","t0011"],["toan-08-2-4","t0111"],["toan-08-3-1","s15/1"],["toan-08-3-2","s20/1"],["toan-08-3-3","s3/1"],["toan-08-3-4","s5/4"],["toan-08-3-5","s933/1"],["toan-08-3-6","s28/1"]]}$bank$::jsonb
    when 'toan-hk1-09' then $bank${"subject":"toan","version":"83d29cbc164658fb58831f0f1a8ab696fb06f383cf1eb2e736392f8c79886a79","keys":[["toan-09-1-1","m2"],["toan-09-1-2","m1"],["toan-09-1-3","m2"],["toan-09-1-4","m3"],["toan-09-1-5","m3"],["toan-09-1-6","m1"],["toan-09-1-7","m2"],["toan-09-1-8","m3"],["toan-09-1-9","m0"],["toan-09-1-10","m1"],["toan-09-1-11","m0"],["toan-09-1-12","m2"],["toan-09-2-1","t1110"],["toan-09-2-2","t0101"],["toan-09-2-3","t0111"],["toan-09-2-4","t1011"],["toan-09-3-1","s55/1"],["toan-09-3-2","s471/1"],["toan-09-3-3","s8/1"],["toan-09-3-4","s59/50"],["toan-09-3-5","s30/1"],["toan-09-3-6","s49/10"]]}$bank$::jsonb
    when 'toan-hk1-10' then $bank${"subject":"toan","version":"26f6b848ce0921db7febed302586c3f05976d77d67771f67a1a8667e75590900","keys":[["toan-10-1-1","m1"],["toan-10-1-2","m0"],["toan-10-1-3","m2"],["toan-10-1-4","m0"],["toan-10-1-5","m1"],["toan-10-1-6","m3"],["toan-10-1-7","m0"],["toan-10-1-8","m2"],["toan-10-1-9","m0"],["toan-10-1-10","m0"],["toan-10-1-11","m1"],["toan-10-1-12","m1"],["toan-10-2-1","t1100"],["toan-10-2-2","t0110"],["toan-10-2-3","t1000"],["toan-10-2-4","t0110"],["toan-10-3-1","s52/5"],["toan-10-3-2","s671/100"],["toan-10-3-3","s10/1"],["toan-10-3-4","s3/10"],["toan-10-3-5","s6/1"],["toan-10-3-6","s84/1"]]}$bank$::jsonb
    when 'toan-hk1-11' then $bank${"subject":"toan","version":"5005d2fc0714c92fcc51f091f2288c920fce77e15cc62d8ea6ae03bf4e9ba447","keys":[["toan-11-1-1","m1"],["toan-11-1-2","m1"],["toan-11-1-3","m0"],["toan-11-1-4","m2"],["toan-11-1-5","m2"],["toan-11-1-6","m2"],["toan-11-1-7","m1"],["toan-11-1-8","m0"],["toan-11-1-9","m1"],["toan-11-1-10","m2"],["toan-11-1-11","m3"],["toan-11-1-12","m3"],["toan-11-1-13","m1"],["toan-11-1-14","m1"],["toan-11-1-15","m23"],["toan-11-1-16","m2"],["toan-11-1-17","m0"],["toan-11-1-18","m0"],["toan-11-1-19","m1"],["toan-11-1-20","m3"],["toan-11-1-21","m2"],["toan-11-1-22","m1"],["toan-11-1-23","m0"],["toan-11-1-24","m2"],["toan-11-1-25","m3"],["toan-11-1-26","m0"],["toan-11-1-27","m0"],["toan-11-1-28","m1"],["toan-11-1-29","m3"],["toan-11-1-30","m2"],["toan-11-2-1","t1011"],["toan-11-2-2","t1011"],["toan-11-2-3","t1011"],["toan-11-2-4","t1001"],["toan-11-2-5","t1011"],["toan-11-2-6","t1011"],["toan-11-2-7","t1110"],["toan-11-3-1","s-1/2"],["toan-11-3-2","s-1/2"],["toan-11-3-3","s15/23"],["toan-11-3-4","s24/1"],["toan-11-3-5","s32/1"],["toan-11-3-6","s558/1"],["toan-11-3-7","s7/1"],["toan-11-3-8","s10/1"],["toan-11-3-9","s-1/1"],["toan-11-3-10","s2/1"],["toan-11-3-11","s2/1"],["toan-11-3-12","s1/3"],["toan-11-3-13","s1/4"]]}$bank$::jsonb
    when 'lich-su-hk1-01' then $bank${"subject":"lich-su","version":"92e3d776da0d11388c22801fb5a29cbdbd31461eab61fa6e9ced942a2fbd2f93","keys":[["lich-su-hk1-01-01","m3"],["lich-su-hk1-01-02","m0"],["lich-su-hk1-01-03","m0"],["lich-su-hk1-01-04","m2"],["lich-su-hk1-01-05","m0"],["lich-su-hk1-01-06","m3"],["lich-su-hk1-01-07","m1"],["lich-su-hk1-01-08","m0"],["lich-su-hk1-01-09","m2"],["lich-su-hk1-01-10","m2"],["lich-su-hk1-01-11","m2"]]}$bank$::jsonb
    when 'lich-su-hk1-02' then $bank${"subject":"lich-su","version":"755d5a1a23e8e787aa42e15eeb7e2e3e12aa427124dd178a0e60fd2284869d60","keys":[["lich-su-hk1-02-01","t0110"],["lich-su-hk1-02-02","t1010"],["lich-su-hk1-02-03","t1001"],["lich-su-hk1-02-04","t1011"],["lich-su-hk1-02-05","t1101"],["lich-su-hk1-02-06","t1011"]]}$bank$::jsonb
    when 'lich-su-hk1-03' then $bank${"subject":"lich-su","version":"c71bdd047b6bcab2eeebb74a95eb4bcb5c644479270a411d979817f9ec86004d","keys":[["lich-su-hk1-03-01","m0"],["lich-su-hk1-03-02","m0"],["lich-su-hk1-03-03","m0"],["lich-su-hk1-03-04","m0"],["lich-su-hk1-03-05","m3"],["lich-su-hk1-03-06","m0"],["lich-su-hk1-03-07","m0"],["lich-su-hk1-03-08","m0"],["lich-su-hk1-03-09","m0"],["lich-su-hk1-03-10","m0"],["lich-su-hk1-03-11","m0"],["lich-su-hk1-03-12","m2"],["lich-su-hk1-03-13","m0"],["lich-su-hk1-03-14","m0"],["lich-su-hk1-03-15","m3"],["lich-su-hk1-03-16","m3"],["lich-su-hk1-03-17","m1"],["lich-su-hk1-03-18","m2"],["lich-su-hk1-03-19","m0"],["lich-su-hk1-03-20","m0"],["lich-su-hk1-03-21","m0"],["lich-su-hk1-03-22","m0"],["lich-su-hk1-03-23","m2"],["lich-su-hk1-03-24","m2"]]}$bank$::jsonb
    when 'lich-su-hk1-04' then $bank${"subject":"lich-su","version":"36d976a6ca5da4662a08cbc75ae44637ef769fe07cff197ab76fec02bc07a015","keys":[["lich-su-hk1-04-01","m0"],["lich-su-hk1-04-02","m3"],["lich-su-hk1-04-03","m3"],["lich-su-hk1-04-04","m2"],["lich-su-hk1-04-05","m3"],["lich-su-hk1-04-06","m0"],["lich-su-hk1-04-07","m2"],["lich-su-hk1-04-08","m1"],["lich-su-hk1-04-09","m2"],["lich-su-hk1-04-10","m0"],["lich-su-hk1-04-11","m3"],["lich-su-hk1-04-12","m1"],["lich-su-hk1-04-13","m0"],["lich-su-hk1-04-14","m0"],["lich-su-hk1-04-15","m1"],["lich-su-hk1-04-16","m1"],["lich-su-hk1-04-17","m0"],["lich-su-hk1-04-18","m1"],["lich-su-hk1-04-19","m2"],["lich-su-hk1-04-20","m2"],["lich-su-hk1-04-21","m1"],["lich-su-hk1-04-22","m2"],["lich-su-hk1-04-23","m3"],["lich-su-hk1-04-24","m0"],["lich-su-hk1-04-25","m3"],["lich-su-hk1-04-26","m1"],["lich-su-hk1-04-27","m2"],["lich-su-hk1-04-28","m3"],["lich-su-hk1-04-29","m0"],["lich-su-hk1-04-30","m1"],["lich-su-hk1-04-31","m1"],["lich-su-hk1-04-32","m1"],["lich-su-hk1-04-33","t0111"],["lich-su-hk1-04-34","t1010"],["lich-su-hk1-04-35","t1000"],["lich-su-hk1-04-36","t0100"],["lich-su-hk1-04-37","t0011"],["lich-su-hk1-04-38","t1110"],["lich-su-hk1-04-39","t1110"],["lich-su-hk1-04-40","t0101"],["lich-su-hk1-04-41","t1001"],["lich-su-hk1-04-42","t0101"],["lich-su-hk1-04-43","t1000"],["lich-su-hk1-04-44","t1001"],["lich-su-hk1-04-45","t1010"],["lich-su-hk1-04-46","t0010"],["lich-su-hk1-04-47","t1011"],["lich-su-hk1-04-48","t1001"],["lich-su-hk1-04-49","t0110"],["lich-su-hk1-04-50","t1010"]]}$bank$::jsonb
    when 'hoa-hoc-hk1-01' then $bank${"subject":"hoa-hoc","version":"5f1ebedcf8e236c018a6e2dfe42507cf17751736bb5b012c714727c5a861291f","keys":[["hoa-hoc-hk1-01-01","m2"],["hoa-hoc-hk1-01-02","m0"],["hoa-hoc-hk1-01-03","m3"],["hoa-hoc-hk1-01-04","m1"],["hoa-hoc-hk1-01-05","m0"],["hoa-hoc-hk1-01-06","m0"],["hoa-hoc-hk1-01-07","m3"],["hoa-hoc-hk1-01-08","m3"],["hoa-hoc-hk1-01-09","m2"],["hoa-hoc-hk1-01-10","m0"],["hoa-hoc-hk1-01-11","m0"],["hoa-hoc-hk1-01-12","m3"],["hoa-hoc-hk1-01-13","m3"],["hoa-hoc-hk1-01-14","m1"],["hoa-hoc-hk1-01-15","m2"],["hoa-hoc-hk1-01-16","m2"],["hoa-hoc-hk1-01-17","m0"],["hoa-hoc-hk1-01-18","m0"],["hoa-hoc-hk1-01-19","m2"],["hoa-hoc-hk1-01-20","m3"],["hoa-hoc-hk1-01-21","m1"],["hoa-hoc-hk1-01-22","m0"],["hoa-hoc-hk1-01-23","m0"],["hoa-hoc-hk1-01-24","m3"],["hoa-hoc-hk1-01-25","m0"],["hoa-hoc-hk1-01-26","m0"],["hoa-hoc-hk1-01-27","m0"],["hoa-hoc-hk1-01-28","m2"],["hoa-hoc-hk1-01-29","m1"],["hoa-hoc-hk1-01-30","m2"],["hoa-hoc-hk1-01-31","m3"],["hoa-hoc-hk1-01-32","m1"],["hoa-hoc-hk1-01-33","m0"],["hoa-hoc-hk1-01-34","m2"],["hoa-hoc-hk1-01-35","m0"],["hoa-hoc-hk1-01-36","m1"],["hoa-hoc-hk1-01-37","m1"],["hoa-hoc-hk1-01-38","m0"],["hoa-hoc-hk1-01-39","m0"],["hoa-hoc-hk1-01-40","m2"],["hoa-hoc-hk1-01-41","m1"],["hoa-hoc-hk1-01-42","m0"],["hoa-hoc-hk1-01-43","m0"],["hoa-hoc-hk1-01-44","m2"],["hoa-hoc-hk1-01-45","m1"],["hoa-hoc-hk1-01-46","m0"],["hoa-hoc-hk1-01-47","m0"],["hoa-hoc-hk1-01-48","m2"],["hoa-hoc-hk1-01-49","m3"],["hoa-hoc-hk1-01-50","m1"],["hoa-hoc-hk1-01-51","m1"],["hoa-hoc-hk1-01-52","m2"],["hoa-hoc-hk1-01-53","m1"],["hoa-hoc-hk1-01-54","m1"],["hoa-hoc-hk1-01-55","m2"],["hoa-hoc-hk1-01-56","m2"],["hoa-hoc-hk1-01-57","m0"],["hoa-hoc-hk1-01-58","m3"],["hoa-hoc-hk1-01-59","t0011"],["hoa-hoc-hk1-01-60","t0110"],["hoa-hoc-hk1-01-61","t1101"],["hoa-hoc-hk1-01-62","t0110"],["hoa-hoc-hk1-01-63","t1100"],["hoa-hoc-hk1-01-64","s5/1;2/1"],["hoa-hoc-hk1-01-65","s4/1;2/1"],["hoa-hoc-hk1-01-66","s2/1;3/1;3/1;2/1;3/1"],["hoa-hoc-hk1-01-67","s11/1"],["hoa-hoc-hk1-01-68","s12/1"],["hoa-hoc-hk1-01-69","s3/1"],["hoa-hoc-hk1-01-70","s2/1"],["hoa-hoc-hk1-01-71","s1/10000000000"],["hoa-hoc-hk1-01-72","s581/50"],["hoa-hoc-hk1-01-73","s103/10"],["hoa-hoc-hk1-01-74","s6/1"],["hoa-hoc-hk1-01-75","s779/10"],["hoa-hoc-hk1-01-76","s319/50"],["hoa-hoc-hk1-01-77","s287/50"],["hoa-hoc-hk1-01-78","s427/10"],["hoa-hoc-hk1-01-79","sH2SO4.2SO3"],["hoa-hoc-hk1-01-80","sH2SO4.4SO3"],["hoa-hoc-hk1-01-81","s226/5"],["hoa-hoc-hk1-01-82","s1107/10"],["hoa-hoc-hk1-01-83","s145/1"],["hoa-hoc-hk1-01-84","s235/1"],["hoa-hoc-hk1-01-85","s56/1;74/1;68/1;100/1;128/1;68/1"]]}$bank$::jsonb
    when 'tieng-anh-hk1-01' then $bank${"subject":"tieng-anh","version":"8dfe750bce99d80d76a9a48bb71504cdc4e2e13a0a28e88d44a36c535b0852ae","keys":[["tieng-anh-hk1-01-01","m1"],["tieng-anh-hk1-01-02","m0"],["tieng-anh-hk1-01-03","m2"],["tieng-anh-hk1-01-04","m3"],["tieng-anh-hk1-01-05","m3"],["tieng-anh-hk1-01-06","m0"],["tieng-anh-hk1-01-07","m2"],["tieng-anh-hk1-01-08","m1"],["tieng-anh-hk1-01-09","m0"],["tieng-anh-hk1-01-10","m3"],["tieng-anh-hk1-01-11","m1"],["tieng-anh-hk1-01-12","m0"],["tieng-anh-hk1-01-13","m2"],["tieng-anh-hk1-01-14","m3"],["tieng-anh-hk1-01-15","m2"],["tieng-anh-hk1-01-16","m0"],["tieng-anh-hk1-01-17","m2"],["tieng-anh-hk1-01-18","m0"],["tieng-anh-hk1-01-19","m1"],["tieng-anh-hk1-01-20","m2"],["tieng-anh-hk1-01-21","m1"],["tieng-anh-hk1-01-22","m0"],["tieng-anh-hk1-01-23","m1"],["tieng-anh-hk1-01-24","m2"],["tieng-anh-hk1-01-25","m1"],["tieng-anh-hk1-01-26","m3"],["tieng-anh-hk1-01-27","m2"],["tieng-anh-hk1-01-28","m0"],["tieng-anh-hk1-01-29","m1"],["tieng-anh-hk1-01-30","m2"],["tieng-anh-hk1-01-31","m0"],["tieng-anh-hk1-01-32","m2"],["tieng-anh-hk1-01-33","m2"],["tieng-anh-hk1-01-34","m3"],["tieng-anh-hk1-01-35","m3"],["tieng-anh-hk1-01-36","m1"]]}$bank$::jsonb
    when 'tieng-anh-hk1-02' then $bank${"subject":"tieng-anh","version":"597150c31265ace3549b29a233c3120c2cf6d07c0ae3ee8babc6c3127a4d0f1d","keys":[["tieng-anh-hk1-02-01","m0"],["tieng-anh-hk1-02-02","m0"],["tieng-anh-hk1-02-03","m2"],["tieng-anh-hk1-02-04","m0"],["tieng-anh-hk1-02-05","m0"],["tieng-anh-hk1-02-06","m2"],["tieng-anh-hk1-02-07","m0"],["tieng-anh-hk1-02-08","m2"],["tieng-anh-hk1-02-09","m3"],["tieng-anh-hk1-02-10","m1"],["tieng-anh-hk1-02-11","m0"],["tieng-anh-hk1-02-12","m2"],["tieng-anh-hk1-02-13","m3"],["tieng-anh-hk1-02-14","m1"],["tieng-anh-hk1-02-15","m3"],["tieng-anh-hk1-02-16","m1"],["tieng-anh-hk1-02-17","m1"],["tieng-anh-hk1-02-18","m0"],["tieng-anh-hk1-02-19","m0"],["tieng-anh-hk1-02-20","m0"],["tieng-anh-hk1-02-21","m0"],["tieng-anh-hk1-02-22","m1"],["tieng-anh-hk1-02-23","m2"],["tieng-anh-hk1-02-24","m1"],["tieng-anh-hk1-02-25","m3"],["tieng-anh-hk1-02-28","m1"],["tieng-anh-hk1-02-29","m2"]]}$bank$::jsonb
    when 'dia-li-hk1-01' then $bank${"subject":"dia-li","version":"feca1c4f7b873ede7df6f61975488a64e3d0e1f0d8733a4a574ce610aea2e9ce","keys":[["dia-li-hk1-01-01","m0"],["dia-li-hk1-01-02","m2"],["dia-li-hk1-01-03","m0"],["dia-li-hk1-01-04","m3"],["dia-li-hk1-01-05","m0"],["dia-li-hk1-01-06","m1"],["dia-li-hk1-01-07","m2"],["dia-li-hk1-01-08","m3"],["dia-li-hk1-01-09","m1"],["dia-li-hk1-01-10","m3"],["dia-li-hk1-01-11","m3"],["dia-li-hk1-01-12","m2"],["dia-li-hk1-01-13","m3"],["dia-li-hk1-01-14","m0"],["dia-li-hk1-01-15","m1"],["dia-li-hk1-01-16","m3"],["dia-li-hk1-01-17","m2"],["dia-li-hk1-01-18","m3"],["dia-li-hk1-01-19","m3"],["dia-li-hk1-01-20","m0"],["dia-li-hk1-01-21","m1"],["dia-li-hk1-01-22","m3"],["dia-li-hk1-01-23","m0"],["dia-li-hk1-01-24","m0"],["dia-li-hk1-01-25","m0"],["dia-li-hk1-01-26","m2"],["dia-li-hk1-01-27","m3"],["dia-li-hk1-01-28","m2"],["dia-li-hk1-01-29","m3"],["dia-li-hk1-01-30","m3"],["dia-li-hk1-01-31","m0"],["dia-li-hk1-01-32","m1"],["dia-li-hk1-01-33","m2"],["dia-li-hk1-01-34","m1"],["dia-li-hk1-01-35","m0"],["dia-li-hk1-01-36","m1"],["dia-li-hk1-01-37","m3"],["dia-li-hk1-01-38","m3"],["dia-li-hk1-01-39","m1"],["dia-li-hk1-01-40","m1"],["dia-li-hk1-01-41","m0"],["dia-li-hk1-01-42","m1"],["dia-li-hk1-01-43","m0"],["dia-li-hk1-01-44","m0"],["dia-li-hk1-01-45","m1"],["dia-li-hk1-01-46","m3"],["dia-li-hk1-01-47","m1"],["dia-li-hk1-01-48","m1"],["dia-li-hk1-01-49","m2"],["dia-li-hk1-01-50","m1"],["dia-li-hk1-01-51","m0"],["dia-li-hk1-01-52","m0"],["dia-li-hk1-01-53","m3"],["dia-li-hk1-01-54","m3"],["dia-li-hk1-01-55","m3"],["dia-li-hk1-01-56","m0"],["dia-li-hk1-01-57","m3"],["dia-li-hk1-01-58","m1"],["dia-li-hk1-01-59","m2"],["dia-li-hk1-01-60","m0"],["dia-li-hk1-01-61","t1000"],["dia-li-hk1-01-62","t0010"],["dia-li-hk1-01-63","t0111"],["dia-li-hk1-01-64","t1001"],["dia-li-hk1-01-65","t1100"],["dia-li-hk1-01-66","t0100"],["dia-li-hk1-01-67","t1001"],["dia-li-hk1-01-68","t1010"],["dia-li-hk1-01-69","t1011"],["dia-li-hk1-01-70","t0101"],["dia-li-hk1-01-71","s162/5"]]}$bank$::jsonb
    when 'gdktpl-hk1-01' then $bank${"subject":"gdktpl","version":"dd41309dfd5ca2bc68320c9bf3b60ea5e4be46b34036ab7fcfac8e8ca348fcc7","keys":[["gdktpl-hk1-01-01","m0"],["gdktpl-hk1-01-02","m2"],["gdktpl-hk1-01-03","m0"],["gdktpl-hk1-01-04","m1"],["gdktpl-hk1-01-05","m2"],["gdktpl-hk1-01-06","m0"],["gdktpl-hk1-01-07","m3"],["gdktpl-hk1-01-08","m1"],["gdktpl-hk1-01-09","m1"],["gdktpl-hk1-01-10","m3"],["gdktpl-hk1-01-11","m0"],["gdktpl-hk1-01-12","m1"],["gdktpl-hk1-01-13","m2"],["gdktpl-hk1-01-14","m3"],["gdktpl-hk1-01-15","m0"],["gdktpl-hk1-01-16","m1"],["gdktpl-hk1-01-17","m2"],["gdktpl-hk1-01-18","m0"],["gdktpl-hk1-01-19","m1"],["gdktpl-hk1-01-20","m1"],["gdktpl-hk1-01-21","m2"],["gdktpl-hk1-01-22","m0"],["gdktpl-hk1-01-23","m1"],["gdktpl-hk1-01-24","m2"],["gdktpl-hk1-01-25","m2"],["gdktpl-hk1-01-26","m0"],["gdktpl-hk1-01-27","m1"],["gdktpl-hk1-01-28","m1"],["gdktpl-hk1-01-29","m1"],["gdktpl-hk1-01-30","m0"],["gdktpl-hk1-01-31","m2"],["gdktpl-hk1-01-32","m3"],["gdktpl-hk1-01-33","m0"],["gdktpl-hk1-01-34","m1"],["gdktpl-hk1-01-35","m1"],["gdktpl-hk1-01-36","m2"],["gdktpl-hk1-01-37","m0"],["gdktpl-hk1-01-38","m1"],["gdktpl-hk1-01-39","m2"],["gdktpl-hk1-01-40","m3"],["gdktpl-hk1-01-41","m0"],["gdktpl-hk1-01-42","m1"],["gdktpl-hk1-01-43","m1"],["gdktpl-hk1-01-44","m3"],["gdktpl-hk1-01-45","m0"],["gdktpl-hk1-01-46","m2"],["gdktpl-hk1-01-47","m3"],["gdktpl-hk1-01-48","m0"],["gdktpl-hk1-01-49","m0"],["gdktpl-hk1-01-50","m1"],["gdktpl-hk1-01-51","m0"],["gdktpl-hk1-01-52","m0"],["gdktpl-hk1-01-53","m2"],["gdktpl-hk1-01-54","m1"],["gdktpl-hk1-01-55","m0"],["gdktpl-hk1-01-56","m0"],["gdktpl-hk1-01-57","m0"],["gdktpl-hk1-01-58","m3"],["gdktpl-hk1-01-59","m1"],["gdktpl-hk1-01-60","m2"],["gdktpl-hk1-01-61","m1"],["gdktpl-hk1-01-62","m1"],["gdktpl-hk1-01-63","t1111"],["gdktpl-hk1-01-64","t0100"],["gdktpl-hk1-01-65","t0110"],["gdktpl-hk1-01-66","t1110"],["gdktpl-hk1-01-67","t0110"],["gdktpl-hk1-01-68","t0010"],["gdktpl-hk1-01-69","t1011"],["gdktpl-hk1-01-70","t1010"],["gdktpl-hk1-01-71","t1010"],["gdktpl-hk1-01-72","t1111"],["gdktpl-hk1-01-73","t1110"],["gdktpl-hk1-01-74","t1101"],["gdktpl-hk1-01-75","t1101"]]}$bank$::jsonb
    when 'sinh-hoc-hk1-01' then $bank${"subject":"sinh-hoc","version":"12eae2e205e2a155fe30c3d5e6ebb53f4053e5e1d02c3566ce0116a505899329","keys":[["sinh-hoc-hk1-01-001","m2"],["sinh-hoc-hk1-01-002","m3"],["sinh-hoc-hk1-01-003","m0"],["sinh-hoc-hk1-01-004","m0"],["sinh-hoc-hk1-01-005","m1"],["sinh-hoc-hk1-01-006","m2"],["sinh-hoc-hk1-01-007","m2"],["sinh-hoc-hk1-01-008","m2"],["sinh-hoc-hk1-01-009","m1"],["sinh-hoc-hk1-01-010","m1"],["sinh-hoc-hk1-01-011","m0"],["sinh-hoc-hk1-01-012","m0"],["sinh-hoc-hk1-01-013","m0"],["sinh-hoc-hk1-01-014","m0"],["sinh-hoc-hk1-01-015","m2"],["sinh-hoc-hk1-01-016","m3"],["sinh-hoc-hk1-01-017","m1"],["sinh-hoc-hk1-01-018","m2"],["sinh-hoc-hk1-01-019","m0"],["sinh-hoc-hk1-01-020","m2"],["sinh-hoc-hk1-01-021","m0"],["sinh-hoc-hk1-01-022","m0"],["sinh-hoc-hk1-01-023","m0"],["sinh-hoc-hk1-01-024","m3"],["sinh-hoc-hk1-01-025","m0"],["sinh-hoc-hk1-01-026","m2"],["sinh-hoc-hk1-01-027","m3"],["sinh-hoc-hk1-01-028","m1"],["sinh-hoc-hk1-01-029","m1"],["sinh-hoc-hk1-01-030","m1"],["sinh-hoc-hk1-01-031","m2"],["sinh-hoc-hk1-01-032","m2"],["sinh-hoc-hk1-01-033","m0"],["sinh-hoc-hk1-01-034","m2"],["sinh-hoc-hk1-01-035","m1"],["sinh-hoc-hk1-01-036","m3"],["sinh-hoc-hk1-01-037","m1"],["sinh-hoc-hk1-01-038","m1"],["sinh-hoc-hk1-01-039","m0"],["sinh-hoc-hk1-01-040","m1"],["sinh-hoc-hk1-01-041","m1"],["sinh-hoc-hk1-01-042","m3"],["sinh-hoc-hk1-01-043","m3"],["sinh-hoc-hk1-01-044","m1"],["sinh-hoc-hk1-01-045","m1"],["sinh-hoc-hk1-01-046","m1"],["sinh-hoc-hk1-01-047","m2"],["sinh-hoc-hk1-01-048","m3"],["sinh-hoc-hk1-01-049","m1"],["sinh-hoc-hk1-01-050","m1"],["sinh-hoc-hk1-01-051","m1"],["sinh-hoc-hk1-01-052","m0"],["sinh-hoc-hk1-01-053","m2"],["sinh-hoc-hk1-01-054","m0"],["sinh-hoc-hk1-01-055","m0"],["sinh-hoc-hk1-01-056","m2"],["sinh-hoc-hk1-01-057","m1"],["sinh-hoc-hk1-01-058","m3"],["sinh-hoc-hk1-01-059","m3"],["sinh-hoc-hk1-01-060","m0"],["sinh-hoc-hk1-01-061","t1111"],["sinh-hoc-hk1-01-062","t1101"],["sinh-hoc-hk1-01-063","t1111"],["sinh-hoc-hk1-01-064","t1111"],["sinh-hoc-hk1-01-065","t1001"],["sinh-hoc-hk1-01-066","s4/1"],["sinh-hoc-hk1-01-067","s2/1"],["sinh-hoc-hk1-01-068","s2/1"],["sinh-hoc-hk1-01-069","s123/1"],["sinh-hoc-hk1-01-070","s4/1"],["sinh-hoc-hk1-01-071","s3/1"],["sinh-hoc-hk1-01-072","s1234/1"],["sinh-hoc-hk1-01-073","s4/1"],["sinh-hoc-hk1-01-074","s3/1"],["sinh-hoc-hk1-01-075","s1/1"],["sinh-hoc-hk1-01-076","s3/1"],["sinh-hoc-hk1-01-077","s1/1"],["sinh-hoc-hk1-01-078","s2/1"],["sinh-hoc-hk1-01-079","s2/1"],["sinh-hoc-hk1-01-080","s1/1"],["sinh-hoc-hk1-01-081","s4/1"],["sinh-hoc-hk1-01-082","s3/1"],["sinh-hoc-hk1-01-083","s1/1"],["sinh-hoc-hk1-01-084","s1/1"],["sinh-hoc-hk1-01-085","s1234/1"],["sinh-hoc-hk1-01-086","s2/1"],["sinh-hoc-hk1-01-087","s2/1"],["sinh-hoc-hk1-01-088","s3/1"],["sinh-hoc-hk1-01-089","s1/1"],["sinh-hoc-hk1-01-090","s4132/1"],["sinh-hoc-hk1-01-091","s2/1"],["sinh-hoc-hk1-01-092","s234/1"],["sinh-hoc-hk1-01-093","s4/1"],["sinh-hoc-hk1-01-094","s3/1"],["sinh-hoc-hk1-01-095","s3/1"],["sinh-hoc-hk1-01-096","s4/1"],["sinh-hoc-hk1-01-097","s135/1"],["sinh-hoc-hk1-01-098","s14/1"],["sinh-hoc-hk1-01-099","s124/1"],["sinh-hoc-hk1-01-100","s3/25"],["sinh-hoc-hk1-01-101","s27/100"],["sinh-hoc-hk1-01-102","s30/1"],["sinh-hoc-hk1-01-103","s31/100"],["sinh-hoc-hk1-01-104","s7/50"]]}$bank$::jsonb
    when 'vat-ly-hk1-01' then $bank${"subject":"vat-ly","version":"eb28949f2aaa07a98abd292fa38389f6a101e4dc1be081ec823f024fab8bc910","keys":[["vat-ly-hk1-01-001","m1"],["vat-ly-hk1-01-002","m3"],["vat-ly-hk1-01-003","m3"],["vat-ly-hk1-01-004","m3"],["vat-ly-hk1-01-005","m3"],["vat-ly-hk1-01-006","m3"],["vat-ly-hk1-01-007","m2"],["vat-ly-hk1-01-008","m2"],["vat-ly-hk1-01-009","m0"],["vat-ly-hk1-01-010","m3"],["vat-ly-hk1-01-011","m1"],["vat-ly-hk1-01-012","m1"],["vat-ly-hk1-01-013","t1111"],["vat-ly-hk1-01-014","t1111"],["vat-ly-hk1-01-015","s1/25"],["vat-ly-hk1-01-016","s50/1"],["vat-ly-hk1-01-017","s48/1"],["vat-ly-hk1-01-018","s3/1"],["vat-ly-hk1-01-019","s1/1"],["vat-ly-hk1-01-020","s500/1"],["vat-ly-hk1-01-021","s30/1"],["vat-ly-hk1-01-022","s500/1"]]}$bank$::jsonb
    when 'weekly/toan' then $bank${"subject":"toan","version":"5403d041cbbd4c6e17054a7d7db0e15821ff9525f5218bab76db213f3c5a22be"}$bank$::jsonb
    when 'weekly/tin-hoc' then $bank${"subject":"tin-hoc","version":"c098ad612bd56944325808b618aef2324d57db9e7ecd1ce37bcf9bd5fecb1a1d"}$bank$::jsonb
    when 'weekly/lich-su' then $bank${"subject":"lich-su","version":"af612a62eb16c3b7c4218e34a9a1775e6509ceeab1b1b5a95637173e94958a02"}$bank$::jsonb
    when 'weekly/hoa-hoc' then $bank${"subject":"hoa-hoc","version":"5f1ebedcf8e236c018a6e2dfe42507cf17751736bb5b012c714727c5a861291f"}$bank$::jsonb
    when 'weekly/tieng-anh' then $bank${"subject":"tieng-anh","version":"8dfe750bce99d80d76a9a48bb71504cdc4e2e13a0a28e88d44a36c535b0852ae"}$bank$::jsonb
    when 'weekly/dia-li' then $bank${"subject":"dia-li","version":"feca1c4f7b873ede7df6f61975488a64e3d0e1f0d8733a4a574ce610aea2e9ce"}$bank$::jsonb
    when 'weekly/gdktpl' then $bank${"subject":"gdktpl","version":"dd41309dfd5ca2bc68320c9bf3b60ea5e4be46b34036ab7fcfac8e8ca348fcc7"}$bank$::jsonb
    when 'weekly/sinh-hoc' then $bank${"subject":"sinh-hoc","version":"12eae2e205e2a155fe30c3d5e6ebb53f4053e5e1d02c3566ce0116a505899329"}$bank$::jsonb
    when 'weekly/vat-ly' then $bank${"subject":"vat-ly","version":"eb28949f2aaa07a98abd292fa38389f6a101e4dc1be081ec823f024fab8bc910"}$bank$::jsonb
    when 'weekly/lich-su-v2' then $bank${"subject":"lich-su","version":"258f9145f23e3906dd8e32f784e31059abd5ce3abeab4955fcecd2eb29eac1cf"}$bank$::jsonb
    when 'weekly/tieng-anh-v2' then $bank${"subject":"tieng-anh","version":"a99bb821f19c53f484e7c3fc8f2747b95b6b41add509a716ba3bc361d8f07f5d"}$bank$::jsonb
    -- END MATCH V1
    else null end
$$;
revoke all on function quiz_duels.bank_v1(text) from public, anon, authenticated;

-- Biết mã ngẫu nhiên chỉ xem được lời mời đã phát hành. Không hiện ID tài khoản hay điểm.
-- Với khách, auth.uid() là null nên không thể mở bảng kết quả cá nhân.
create or replace function quiz_duels.preview(p_id uuid)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  m quiz_duels.matches%rowtype;
  mine quiz_duels.players%rowtype;
  expired boolean;
  info jsonb;
  roster jsonb;
begin
  -- Khách chưa đăng nhập vẫn xem được lời mời. Từ chối phiên Supabase ẩn danh.
  if uid is not null and (auth.jwt()->>'is_anonymous') is distinct from 'false' then
    raise exception 'match_login';
  end if;
  select * into m from quiz_duels.matches where id = p_id;
  if not found or m.published_at is null then return jsonb_build_object('status','invalid'); end if;
  select * into mine from quiz_duels.players where match_id = m.id and player = uid;
  -- Sau khi xóa chủ trận, chỉ người đã nhận lời mới được xem lại trận.
  if m.host is null and mine.player is null then return jsonb_build_object('status','invalid'); end if;
  expired := clock_timestamp() >= m.published_at + interval '168 hours';
  if expired and mine.player is null then return jsonb_build_object('status','expired'); end if;
  info := jsonb_build_object(
    'id',m.id, 'host',(select nickname from public.quiz_profiles where user_id = m.host),'archived',m.host is null,
    'subject',m.subject,'exam',m.exam,'monday',m.monday,'count',jsonb_array_length(m.questions),
    'version',m.bank_version,'expires',m.published_at + interval '168 hours','expired',expired or m.host is null,
    'status',case when mine.finished_at is not null then 'finished'
                  when expired then 'expired' when mine.player is not null then 'started' else 'open' end);
  if mine.finished_at is null then return info; end if;
  select jsonb_agg(jsonb_build_object('name',p.nickname,'isYou',r.player=uid,'isHost',(r.player=m.host) is true,
          'score',r.points,'correct',r.correct,'ms',r.ms)
          order by (r.player=m.host) desc, (r.player=uid) desc, r.points desc, r.ms, r.finished_at)
    into roster from quiz_duels.players r join public.quiz_profiles p on p.user_id=r.player
    where r.match_id=m.id and r.finished_at is not null;
  return info || jsonb_build_object('rows',roster);
end;
$$;
revoke all on function quiz_duels.preview(uuid) from public, anon, authenticated;
grant execute on function quiz_duels.preview(uuid) to anon, authenticated;

-- Chỉ tính từ lựa chọn gốc và khóa riêng. Điểm từng ý và thưởng chuỗi như recordResult.

create or replace function quiz_duels.play(p_action text,p_input jsonb)
returns jsonb language plpgsql security definer set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  m quiz_duels.matches%rowtype;
  mine quiz_duels.players%rowtype;
  src quiz_private.weekly_runs%rowtype;
  bank jsonb;
  result jsonb;
  instant timestamptz;
  elapsed bigint;
begin
  if uid is null or (auth.jwt()->>'is_anonymous') is distinct from 'false' then raise exception 'match_login'; end if;
  if p_action='list' then
    select coalesce(jsonb_agg(item order by started_at desc, match_id),'[]'::jsonb)
    into result from (
      select r.started_at, r.match_id, jsonb_build_object(
        'id',d.id,'subject',d.subject,'exam',d.exam,'monday',d.monday,'host',p.nickname,
        'isHost',(d.host=uid) is true,'archived',d.host is null,'score',r.points,'count',jsonb_array_length(d.questions),
        'started',r.started_at,'expired',clock_timestamp()>=d.published_at+interval '168 hours'
      ) as item
      from quiz_duels.players r join quiz_duels.matches d on d.id=r.match_id
      left join public.quiz_profiles p on p.user_id=d.host
      where r.player=uid and d.published_at is not null
      order by r.started_at desc,r.match_id limit 21 offset greatest(0,(p_input->>'offset')::integer)
    ) page;
    return result;
  end if;

  if p_action in ('create','weekly','join') then
    -- Tuần tự hóa lượt mở của một tài khoản, không khóa người chơi khác.
    perform 1 from public.quiz_profiles where user_id=uid for update;
    if not found then raise exception 'match_profile'; end if;
    instant := clock_timestamp();
    if p_action='weekly' then
      select * into src from quiz_private.weekly_runs
        where share_ref=(p_input->>'ref')::uuid and user_id=uid and completed_at is not null;
      if not found then raise exception 'match_unknown'; end if;
      select * into m from quiz_duels.matches where source_run=src.run_id;
      if found then return quiz_duels.preview(m.id); end if;
    end if;
    -- Chỉ hai nhánh tạo trận mới tiêu hạn mức. Nhận lời vẫn phải qua khóa duy nhất của lượt chơi.
    if p_action in ('create','weekly') then
      if (select count(*) from quiz_duels.matches where host=uid
          and created_at>instant-interval '1 minute')>=6 then raise exception 'match_limit'; end if;
    end if;
    if p_action='weekly' then
      bank := quiz_duels.bank_v1(case when src.subject in ('lich-su','tieng-anh') and src.monday >= date '2027-01-04'
        then 'weekly/'||src.subject||'-v2' else 'weekly/'||src.subject end);
      insert into quiz_duels.matches(host,subject,monday,source_run,bank_version,questions,published_at)
        values(uid,src.subject,src.monday,src.run_id,bank->>'version',
          quiz_private.weekly_draw_v1(src.subject,src.monday),instant) returning * into m;
      insert into quiz_duels.players(match_id,player,started_at,finished_at,ms,points,correct)
        values(m.id,uid,src.started_at,src.completed_at,src.elapsed_ms,src.score,src.correct_count);
      return quiz_duels.preview(m.id);
    elsif p_action='create' then
      bank := quiz_duels.bank_v1(p_input->>'exam');
      if bank->'keys' is null or (bank->>'version') is distinct from (p_input->>'version') then
        raise exception 'match_version';
      end if;
      insert into quiz_duels.matches(host,exam,subject,bank_version,questions)
        values(uid,p_input->>'exam',bank->>'subject',bank->>'version',bank->'keys') returning * into m;
    else
      select * into m from quiz_duels.matches where id=(p_input->>'id')::uuid for share;
      if not found or m.host is null or m.published_at is null then raise exception 'match_unknown'; end if;
      if instant>=m.published_at+interval '168 hours' then raise exception 'match_expired'; end if;
      if m.bank_version is distinct from (p_input->>'version') then raise exception 'match_version'; end if;
    end if;
    insert into quiz_duels.players(match_id,player,started_at) values(m.id,uid,instant)
      on conflict (match_id,player) do nothing;
    if not found then raise exception 'match_used'; end if;
    return jsonb_build_object('id',m.id);
  end if;

  if p_action='finish' then
    select * into mine from quiz_duels.players where match_id=(p_input->>'id')::uuid and player=uid for update;
    if not found then raise exception 'match_unknown'; end if;
    -- Gửi lại sau mất mạng chỉ trả kết quả đã chốt, không ghi lần hai.
    if mine.finished_at is not null then return quiz_duels.preview(mine.match_id); end if;
    select * into strict m from quiz_duels.matches where id=mine.match_id;
    instant := clock_timestamp();
    elapsed := floor(extract(epoch from (instant-mine.started_at))*1000)::bigint;
    if elapsed>604800000 or instant>=m.published_at+interval '168 hours' then raise exception 'match_expired'; end if;
    if elapsed<500*jsonb_array_length(m.questions) then raise exception 'match_fast'; end if;
    result := quiz_duels.grade(m.questions,p_input->'answers');
    update quiz_duels.players set finished_at=instant,ms=elapsed::integer,
      points=(result->>'points')::integer, correct=(result->>'correct')::integer
      where match_id=m.id and player=uid and finished_at is null;
    if m.host=uid then update quiz_duels.matches set published_at=instant where id=m.id and published_at is null; end if;
    return quiz_duels.preview(m.id);
  end if;
  raise exception 'match_unknown';
end;
$$;
revoke all on function quiz_duels.play(text,jsonb) from public, anon, authenticated;
grant execute on function quiz_duels.play(text,jsonb) to authenticated;


-- Chốt kiểm tra trong cùng giao dịch, không ghi lượt thử lên bảng thật.
do $verify$
declare
  bank jsonb := quiz_duels.bank_v1('lich-su-hk1-04')->'keys';
  practice jsonb := quiz_private.practice_bank('lich-su-hk1-04');
  outcome jsonb;
begin
  select quiz_duels.grade(bank, jsonb_agg(substr(q->>1,2) order by n))
    into outcome from jsonb_array_elements(bank) with ordinality as t(q,n);
  if outcome is distinct from '{"points":7350,"correct":50}'::jsonb
     or practice->'shape' is distinct from '[32,18,0,0]'::jsonb
     or quiz_private.practice_bank('lich-su-hk1-02')->'keys'->>'lich-su-hk1-02-04' is distinct from 't1011'
     or jsonb_array_length(quiz_private.weekly_bank_v1('sinh-hoc')) is distinct from 104
     or (select count(*) from jsonb_array_elements(quiz_private.weekly_draw_v1('lich-su',date '2027-01-04')) q
            where q->>0 like 'lich-su-hk1-04-%') <> 5
     or not has_function_privilege('authenticated','public.quiz_practice_start(text)','EXECUTE')
     or has_function_privilege('anon','public.quiz_practice_start(text)','EXECUTE')
     or has_table_privilege('authenticated','quiz_private.practice_clocks','SELECT') then
    raise exception 'Không xác nhận được khóa chấm, bộ tuần hoặc quyền truy cập. Hủy nâng cấp.';
  end if;
end;
$verify$;

notify pgrst, 'reload schema';
commit;
