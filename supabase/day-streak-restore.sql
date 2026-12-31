-- Sao lưu trước khi chạy. Cài day-streak.sql trước, sau đó tệp này.
-- Không chạy lại day-streak.sql sau tệp này mà không cài lại tệp này.
begin;
set local lock_timeout='5s';
create table if not exists quiz_private.day_restores (
 owner_id uuid not null references auth.users(id) on delete cascade,
 missed_day date not null,
 chain integer not null check(chain>0),
 used_month date not null,
 restored_at timestamptz not null default clock_timestamp(),
 primary key(owner_id,missed_day)
);
alter table quiz_private.day_restores enable row level security;
revoke all on quiz_private.day_restores from public,anon,authenticated;
create or replace function quiz_private.day_chain(p_owner uuid,p_day date)
returns integer language sql stable security invoker set search_path=''
as $$ select greatest(
 coalesce((select chain from quiz_private.study_days where owner_id=p_owner and study_day=p_day),0),
 coalesce((select chain from quiz_private.day_restores where owner_id=p_owner and missed_day=p_day),0)) $$;
revoke all on function quiz_private.day_chain(uuid,date) from public,anon,authenticated;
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
  yesterday := quiz_private.day_chain(uid,today-1);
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
    'restoresLeft',greatest(0,3-(select count(*) from quiz_private.day_restores r where r.owner_id=uid and r.used_month=date_trunc('month',today)::date)),
    'canRestore',yesterday=0 and quiz_private.day_chain(uid,today-2)>0,
    'best',greatest((select coalesce(max(s.chain),0) from quiz_private.study_days s where s.owner_id=uid),
      (select coalesce(max(r.chain),0) from quiz_private.day_restores r where r.owner_id=uid)),
    'count',cardinality(ids),
    'hidden',coalesce((select p.hidden from quiz_private.day_privacy p where p.owner_id=uid),false),
    'week',(select jsonb_agg(coalesce(cardinality(s.questions),0) order by i desc)
            from generate_series(0,6) g(i) left join quiz_private.study_days s
              on s.owner_id=uid and s.study_day=today-i),
    'serverMs',extract(epoch from instant)*1000,
    'resetMs',extract(epoch from ((today+1)::timestamp at time zone 'Asia/Ho_Chi_Minh'))*1000);
end;
$fn$;

create or replace function quiz_private.restore_day()
returns jsonb language plpgsql security definer set search_path=''
as $fn$
declare
 uid uuid:=auth.uid();
 today date;
 prior integer;
begin
 if uid is null or (auth.jwt()->>'is_anonymous') is distinct from 'false' then
  raise sqlstate 'PT403' using message='day_login';
 end if;
 perform pg_advisory_xact_lock(hashtextextended('quiz_day:'||uid::text,0));
 today:=(clock_timestamp() at time zone 'Asia/Ho_Chi_Minh')::date;
 -- Lặp lại cùng yêu cầu không tiêu thêm lượt.
 if exists(select 1 from quiz_private.day_restores where owner_id=uid and missed_day=today-1) then
  return quiz_private.day_streak(null,null,null);
 end if;
 prior:=quiz_private.day_chain(uid,today-2);
 if quiz_private.day_chain(uid,today-1)>0 or prior=0 then
  raise sqlstate 'PT422' using message='day_restore_unavailable';
 end if;
 if (select count(*) from quiz_private.day_restores where owner_id=uid and used_month=date_trunc('month',today)::date)>=3 then
  raise sqlstate 'PT429' using message='day_restore_limit';
 end if;
 insert into quiz_private.day_restores(owner_id,missed_day,chain,used_month)
 values(uid,today-1,prior,date_trunc('month',today)::date);
 -- Ngày bù nối chuỗi, không tăng số ngày học. Hôm nay đủ câu thì cộng 1.
 update quiz_private.study_days set chain=prior+1
 where owner_id=uid and study_day=today and cardinality(questions)=3;
 return quiz_private.day_streak(null,null,null);
end;
$fn$;
revoke all on function quiz_private.restore_day() from public,anon,authenticated;
grant execute on function quiz_private.restore_day() to authenticated;
create or replace function public.quiz_restore_day()
returns jsonb language sql security invoker set search_path=''
as $$ select quiz_private.restore_day() $$;
revoke all on function public.quiz_restore_day() from public,anon,authenticated;
grant execute on function public.quiz_restore_day() to authenticated;
create or replace function quiz_private.day_badge(p_owner uuid)
returns jsonb language sql stable security invoker set search_path=''
as $$ select case when exists(select 1 from quiz_private.day_privacy where owner_id=p_owner and hidden) then '{}'::jsonb
 else (select case when n>0 then jsonb_build_object('dayStreak',n) else '{}'::jsonb end
 from (select greatest(quiz_private.day_chain(p_owner,(statement_timestamp() at time zone 'Asia/Ho_Chi_Minh')::date),
 quiz_private.day_chain(p_owner,(statement_timestamp() at time zone 'Asia/Ho_Chi_Minh')::date-1)) n) v) end $$;
notify pgrst,'reload schema';
commit;
