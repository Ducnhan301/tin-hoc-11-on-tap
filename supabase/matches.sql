-- Thách đấu V1. Chủ dự án chạy sau schema.sql, fix-leaderboard.sql và weekly.sql.
-- Nếu đã có bảng V1 cũ, sao lưu rồi nâng cấp bằng fix-audit.sql theo README.
-- Không thêm quiz_duels vào Exposed schemas. Chỉ mở hai RPC trong public.
begin;
create schema if not exists quiz_duels;
revoke all on schema quiz_duels from public, anon, authenticated;
grant usage on schema quiz_duels to anon, authenticated;

create table if not exists quiz_duels.matches (
  id uuid primary key default gen_random_uuid(),
  host uuid references public.quiz_profiles(user_id) on delete set null,
  exam text,
  subject text not null,
  monday date,
  source_run uuid unique references quiz_private.weekly_runs(run_id) on delete set null,
  bank_version text not null,
  questions jsonb not null check (jsonb_typeof(questions) = 'array' and jsonb_array_length(questions) between 1 and 500),
  created_at timestamptz not null default clock_timestamp(),
  published_at timestamptz,
  -- Lượt tuần gốc có thể bị xóa trước hồ sơ. Ngày thứ Hai vẫn xác định bộ câu.
  constraint matches_check check ((exam is not null and monday is null and source_run is null) or
                                  (exam is null and monday is not null))
);
create table if not exists quiz_duels.players (
  match_id uuid not null references quiz_duels.matches(id),
  player uuid not null references public.quiz_profiles(user_id) on delete cascade,
  started_at timestamptz not null default clock_timestamp(),
  finished_at timestamptz,
  ms integer,
  points integer,
  correct integer,
  primary key (match_id, player),
  check ((finished_at is null and ms is null and points is null and correct is null)
    or (finished_at is not null and ms is not null and points is not null and correct is not null
      and finished_at > started_at and ms between 500 and 604800000
      and correct between 0 and 500 and points between correct*100 and 75000))
);
alter table quiz_duels.matches enable row level security;
alter table quiz_duels.players enable row level security;
-- Không cấp quyền đọc hoặc ghi trực tiếp. Mọi thao tác đi qua RPC.
revoke all on quiz_duels.matches, quiz_duels.players from public, anon, authenticated;
create index if not exists matches_created on quiz_duels.matches(host, created_at desc);
create index if not exists players_recent on quiz_duels.players(player, started_at desc, match_id);

-- Khóa chấm và dấu phiên bản từ đề gốc. Đối chiếu ngoại tuyến bằng scripts/match-bank.cjs.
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
create or replace function quiz_duels.grade(questions jsonb, answers jsonb)
returns jsonb language plpgsql immutable security invoker set search_path = ''
as $$
declare
  expected text;
  given text;
  units integer;
  points integer := 0;
  correct integer := 0;
  streak integer := 0;
begin
  if jsonb_typeof(answers) is distinct from 'array' or
     jsonb_array_length(answers) is distinct from jsonb_array_length(questions) then
    raise exception 'match_answers';
  end if;
  for i in 0..(jsonb_array_length(questions)-1) loop
    expected := questions -> i ->> 1;
    given := answers ->> i;
    units := 0;
    if expected is null or length(given)>128 then raise exception 'match_answers'; end if;
    if given is null then
      units := 0;
    elsif left(expected,1)='t' and given ~ '^[01]{4}$' then
      for k in 1..4 loop
        if substr(given,k,1)=substr(expected,k+1,1) then units := units + 1; end if;
      end loop;
    elsif left(expected,1)='m' and given ~ '^[0-3]$' then
      if strpos(substr(expected,2),given)>0 then units := 4; end if;
    elsif left(expected,1)='s' then
      if given=substr(expected,2) then units := 4; end if;
    else
      raise exception 'match_answers';
    end if;
    if units=4 then
      points := points + 100 + least(streak,5)*10;
      correct := correct + 1;
      streak := streak + 1;
    else
      points := points + (array[0,10,25,50])[units+1];
      streak := 0;
    end if;
  end loop;
  return jsonb_build_object('points',points,'correct',correct);
end;
$$;
revoke all on function quiz_duels.grade(jsonb,jsonb) from public, anon, authenticated;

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

create or replace function public.quiz_match_preview(p_id uuid)
returns jsonb language sql security invoker set search_path = ''
as $$ select quiz_duels.preview(p_id) $$;
create or replace function public.quiz_match(p_action text,p_input jsonb)
returns jsonb language sql security invoker set search_path = ''
as $$ select quiz_duels.play(p_action,p_input) $$;
revoke all on function public.quiz_match_preview(uuid), public.quiz_match(text,jsonb) from public, anon, authenticated;
grant execute on function public.quiz_match_preview(uuid) to anon, authenticated;
grant execute on function public.quiz_match(text,jsonb) to authenticated;
commit;
