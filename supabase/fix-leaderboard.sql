-- Chạy sau schema.sql hiện tại. Không sửa hay xóa lượt cũ.
-- Nếu cài lại schema.sql, chạy lại tệp này ngay sau đó để khôi phục bộ lọc xếp hạng.
begin;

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

commit;
