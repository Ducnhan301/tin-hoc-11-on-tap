-- Giai đoạn 2 · Chạy thủ công sau schema.sql và fix-leaderboard.sql.
-- Không ghi vào quiz_attempts, không sửa trigger, không xóa lượt.
begin;

create table if not exists quiz_private.weekly_runs (
  run_id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  subject text not null,
  monday date not null check (extract(isodow from monday) = 1),
  started_at timestamptz not null default clock_timestamp(),
  completed_at timestamptz,
  elapsed_ms integer,
  score integer,
  correct_count integer,
  share_ref uuid unique default gen_random_uuid() not null,
  constraint weekly_run_status check (
    (completed_at is null and elapsed_ms is null and score is null and correct_count is null)
    or
    (completed_at is not null and elapsed_ms is not null and score is not null and correct_count is not null
      and elapsed_ms between 10000 and 604800000 and score between 0 and 2850
      and correct_count between 0 and 20 and score >= 100 * correct_count
      and completed_at >= started_at + interval '10 seconds')
  )
);
alter table quiz_private.weekly_runs enable row level security;
-- Không có chính sách cho phép truy cập trực tiếp. Chỉ dùng các RPC hẹp bên dưới.
revoke all on quiz_private.weekly_runs from public, anon, authenticated;
create index if not exists weekly_best on quiz_private.weekly_runs
  (monday, subject, user_id, score desc, elapsed_ms, completed_at, run_id)
  where completed_at is not null;
create index if not exists weekly_starts on quiz_private.weekly_runs (user_id, started_at desc);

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

create or replace function public.quiz_weekly_start(p_subject text, p_monday date, p_ids text[])
returns uuid language sql security invoker set search_path = ''
as $$ select quiz_private.weekly_start(p_subject,p_monday,p_ids) $$;

create or replace function public.quiz_weekly_finish(p_run uuid, p_answers text[])
returns jsonb language sql security invoker set search_path = ''
as $$ select quiz_private.weekly_finish(p_run,p_answers) $$;

create or replace function public.quiz_weekly_board(p_subject text, p_previous boolean, p_ref uuid default null)
returns jsonb language sql stable security invoker set search_path = ''
as $$ select quiz_private.weekly_board(p_subject,p_previous,p_ref) $$;

revoke all on function public.quiz_weekly_start(text,date,text[]),
  public.quiz_weekly_finish(uuid,text[]), public.quiz_weekly_board(text,boolean,uuid)
  from public, anon, authenticated;
grant execute on function public.quiz_weekly_start(text,date,text[]),
  public.quiz_weekly_finish(uuid,text[]), public.quiz_weekly_board(text,boolean,uuid)
  to authenticated;

commit;
