-- Chạy thủ công toàn bộ tệp sau khi sao lưu. Cần schema, fix-leaderboard,
-- weekly, matches và exam-mode bản hiện hành. Không cần history-detail.
-- Cài lại tệp này nếu cài lại một trong các hàm bảng hạng gốc.
begin;
set local lock_timeout = '5s';
set local search_path = pg_catalog;

-- Tối đa ba mã câu mỗi ngày. Không lưu lựa chọn hay nội dung bài.
create table if not exists quiz_private.study_days (
  owner_id uuid not null references auth.users(id) on delete cascade,
  study_day date not null,
  questions text[] not null check (cardinality(questions) between 1 and 3),
  chain integer not null check (chain >= 0 and (chain > 0) = (cardinality(questions) = 3)),
  primary key (owner_id,study_day)
);
create index if not exists study_days_best on quiz_private.study_days (owner_id,chain desc);
create table if not exists quiz_private.day_privacy (
  owner_id uuid primary key references auth.users(id) on delete cascade,
  hidden boolean not null default false
);
alter table quiz_private.study_days enable row level security;
alter table quiz_private.day_privacy enable row level security;
-- RLS từ chối mọi truy cập trực tiếp. Chỉ các hàm bên dưới được đọc và ghi.
revoke all on quiz_private.study_days,quiz_private.day_privacy from public,anon,authenticated;

-- Chỉ gọi nội bộ từ bảng hạng. Đọc hai ngày gần nhất tại cùng thời điểm
-- với truy vấn bảng hạng, kể cả khi đang xem tuần trước hoặc link đã đóng.
create or replace function quiz_private.day_badge(p_owner uuid)
returns jsonb language sql stable security invoker set search_path = ''
as $$
  select case when max(s.chain) > 0 then jsonb_build_object('dayStreak',max(s.chain))
              else '{}'::jsonb end
  from quiz_private.study_days s
  where s.owner_id = p_owner
    and s.study_day between (statement_timestamp() at time zone 'Asia/Ho_Chi_Minh')::date - 1
                         and (statement_timestamp() at time zone 'Asia/Ho_Chi_Minh')::date
    and not exists (select 1 from quiz_private.day_privacy p where p.owner_id=p_owner and p.hidden);
$$;
revoke all on function quiz_private.day_badge(uuid) from public,anon,authenticated;

-- Không tham số = đọc, chỉ p_hidden = đổi quyền hiển thị,
-- cặp p_ticket/p_question = ghi một câu từ lượt ôn của chính người gọi.
create or replace function quiz_private.day_streak(p_ticket uuid,p_question text,p_hidden boolean)
returns jsonb language plpgsql security definer set search_path = ''
as $fn$
declare
  uid uuid := auth.uid();
  instant timestamptz;
  today date;
  exam_id text;
  ids text[];
  yesterday integer;
  earned integer;
begin
  if uid is null or (auth.jwt()->>'is_anonymous') is distinct from 'false' then
    raise sqlstate 'PT403' using message='day_login';
  end if;
  if (p_ticket is null) <> (p_question is null) or
     (p_ticket is not null and (p_hidden is not null or length(p_question) not between 1 and 128)) then
    raise sqlstate 'PT422' using message='day_invalid';
  end if;

  -- Hai tab cùng tài khoản phải đợi nhau trước khi đọc bộ mã và tính chuỗi.
  perform pg_advisory_xact_lock(hashtextextended('quiz_day:' || uid::text,0));
  instant := clock_timestamp();
  today := (instant at time zone 'Asia/Ho_Chi_Minh')::date;
  select s.questions,s.chain into ids,earned from quiz_private.study_days s
    where s.owner_id=uid and s.study_day=today;
  ids := coalesce(ids,array[]::text[]);
  select s.chain into yesterday from quiz_private.study_days s
    where s.owner_id=uid and s.study_day=today-1;
  yesterday := coalesce(yesterday,0);

  if p_hidden is not null then
    insert into quiz_private.day_privacy(owner_id,hidden) values(uid,p_hidden)
      on conflict(owner_id) do update set hidden=excluded.hidden;
  elsif p_ticket is not null and cardinality(ids)<3 and not (p_question=any(ids)) then
    select c.exam into exam_id from quiz_private.practice_clocks c
      where c.owner_id=uid and c.attempt_id=p_ticket;
    if exam_id is null or ((quiz_private.practice_bank(exam_id)->'keys') ? p_question) is not true then
      raise sqlstate 'PT422' using message='day_question';
    end if;
    ids := array_append(ids,p_question);
    earned := case when cardinality(ids)=3 then yesterday+1 else 0 end;
    insert into quiz_private.study_days(owner_id,study_day,questions,chain)
      values(uid,today,ids,earned)
      on conflict(owner_id,study_day) do update
        set questions=excluded.questions, chain=excluded.chain;
  end if;

  return jsonb_build_object(
    'current',greatest(yesterday,coalesce(earned,0)),
    'best',(select coalesce(max(s.chain),0) from quiz_private.study_days s where s.owner_id=uid),
    'count',cardinality(ids),
    'hidden',coalesce((select p.hidden from quiz_private.day_privacy p where p.owner_id=uid),false),
    'week',(select jsonb_agg(coalesce(cardinality(s.questions),0) order by i desc)
            from generate_series(0,6) g(i) left join quiz_private.study_days s
              on s.owner_id=uid and s.study_day=today-i),
    'serverMs',extract(epoch from instant)*1000,
    'resetMs',extract(epoch from ((today+1)::timestamp at time zone 'Asia/Ho_Chi_Minh'))*1000);
end;
$fn$;
revoke all on function quiz_private.day_streak(uuid,text,boolean) from public,anon,authenticated;
grant execute on function quiz_private.day_streak(uuid,text,boolean) to authenticated;
create or replace function public.quiz_day_streak(
  p_ticket uuid default null, p_question text default null, p_hidden boolean default null
) returns jsonb language sql security invoker set search_path=''
as $$ select quiz_private.day_streak(p_ticket,p_question,p_hidden) $$;
revoke all on function public.quiz_day_streak(uuid,text,boolean) from public,anon,authenticated;
grant execute on function public.quiz_day_streak(uuid,text,boolean) to authenticated;

-- Chèn đúng một trường vào mỗi dòng JSON ngay tại nơi biết chủ dòng.
-- Không tra theo biệt danh, không trả ID, không sao chép hàm chấm hay thay ORDER BY.
-- Chỉ dùng ba định nghĩa có sẵn trong schema riêng, không nhận SQL từ máy khách.
-- Nếu một bản cũ có cấu trúc khác, hủy cả giao dịch để tránh sửa nhầm.
do $patch$
declare
  spec record;
  source text;
  modified text;
begin
  for spec in select * from (values
    ('quiz_private.leaderboard(text,text[],text,boolean)'::regprocedure,
     $a$'isYou', t.user_id = (select auth.uid())
    )$a$, 't.user_id'),
    ('quiz_private.weekly_board(text,boolean,uuid)'::regprocedure,
     $a$'isYou', b.user_id = uid)$a$, 'b.user_id'),
    ('quiz_exam.handle(text,jsonb)'::regprocedure,
     $a$'away',case when owner then cardinality(s.departures) end)$a$, 's.candidate')
  ) as targets(func,anchor,identifier)
  loop
    source := pg_get_functiondef(spec.func);
    modified := spec.anchor || ' || quiz_private.day_badge(' || spec.identifier || ')';
    if strpos(source,modified)>0 then continue; end if;
    if cardinality(string_to_array(source,spec.anchor)) <> 2
       or strpos(source,'quiz_private.day_badge(')>0 then
      raise exception 'Cần đối chiếu hàm % với bản gốc trước khi thêm chuỗi ngày',spec.func;
    end if;
    execute replace(source,spec.anchor,modified);
  end loop;
end;
$patch$;
notify pgrst,'reload schema';
commit;
