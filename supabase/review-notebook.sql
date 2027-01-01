-- Sổ câu sai. Sao lưu trước, chạy cả tệp trong SQL Editor sau history-detail.sql
-- và bộ chấm ôn thường (quiz_private.practice_bank). Không sửa điểm hoặc lịch sử.
begin;
set local lock_timeout = '5s';
set local search_path = pg_catalog;

-- Chỉ nhập lịch sử khi TẠO bảng. Chạy lại không đưa câu đã thuộc trở lại sổ.
do $install$
begin
  if to_regclass('quiz_private.review_notebook') is null then
    create table quiz_private.review_notebook (
      owner_id uuid not null references auth.users(id) on delete cascade,
      exam_id text not null,
      question_id text not null,
      stage smallint not null check (stage between 0 and 2),
      due_on date not null,
      primary key (owner_id,exam_id,question_id)
    );

    -- Chỉ quiz_attempts của chế độ ôn thường. Đề ngẫu nhiên có nhiều đề nguồn
    -- trong versions. Ghép bằng khóa thật, không suy luận từ tiền tố mã câu.
    with attempts as (
      select a.user_id, a.exam_id, a.subject, a.completed_at,
        a.answers->'items' as items, a.answers->'versions' as versions
      from public.quiz_attempts a
      join auth.users u on u.id=a.user_id and u.is_anonymous is false
      where a.answers->'schema'='1'::jsonb
        and jsonb_typeof(a.answers->'items')='array'
        and jsonb_typeof(a.answers->'versions')='object'
    ), sources as materialized (
      select a.*, src.id, quiz_private.practice_bank(src.id) as bank
      from attempts a
      cross join lateral jsonb_object_keys(case when jsonb_typeof(a.versions)='object'
        then a.versions else '{}'::jsonb end) as src(id)
      where right(src.id,7)<>'-random' and (src.id=a.exam_id or right(a.exam_id,7)='-random')
    )
    insert into quiz_private.review_notebook(owner_id,exam_id,question_id,stage,due_on)
    select s.user_id,s.id,item->>'id',0,
           (max(s.completed_at) at time zone 'Asia/Ho_Chi_Minh')::date + 1
    from sources s
    cross join lateral jsonb_array_elements(s.items) as questions(item)
    where item->'correct'='false'::jsonb and jsonb_typeof(item->'id')='string'
      and s.bank->>'subject'=s.subject and (s.bank->'keys') ? (item->>'id')
    group by s.user_id,s.id,item->>'id';
  end if;
end;
$install$;
create index if not exists review_notebook_due on quiz_private.review_notebook
  (owner_id,due_on,exam_id,question_id);
alter table quiz_private.review_notebook enable row level security;
revoke all on quiz_private.review_notebook from public,anon,authenticated;
drop policy if exists review_notebook_owner on quiz_private.review_notebook;
create policy review_notebook_owner on quiz_private.review_notebook for select to authenticated
  using (owner_id=(select auth.uid()) and ((select auth.jwt())->>'is_anonymous')='false');

-- Ép tài khoản ở lúc bấm trùng với phiên hiện tại. Hàm không nhận ngày máy khách
-- để lập lịch. p_due và p_stage chỉ là điều kiện đối chiếu với lượt đã tải.
create or replace function quiz_private.review_notebook_action(
  p_owner uuid, p_action text, p_exam text, p_question text, p_stage integer,
  p_due date, p_correct boolean, p_offset integer
) returns jsonb language plpgsql security definer set search_path=''
as $fn$
declare
  who uuid := auth.uid();
  instant timestamptz := statement_timestamp();
  today date := (instant at time zone 'Asia/Ho_Chi_Minh')::date;
  rows_due jsonb;
  next_day date;
begin
  if who is null or who is distinct from p_owner or
     (auth.jwt()->>'is_anonymous') is distinct from 'false' then
    raise sqlstate 'PT403' using message='notebook_login';
  end if;

  if p_action='due' and p_offset>=0 then
    -- Không trả mã tài khoản. Trang kế tiếp bù các câu đã bị gỡ khỏi website.
    select coalesce(jsonb_agg(to_jsonb(q) order by q.due_on,q.exam_id,q.question_id),'[]'::jsonb)
      into rows_due from (
        select n.exam_id,n.question_id,n.stage,n.due_on
        from quiz_private.review_notebook n
        where n.owner_id=who and n.due_on<=today
        order by n.due_on,n.exam_id,n.question_id limit 10 offset p_offset
      ) q;
    return jsonb_build_object('items',rows_due,'today',today,'resetMs',
      ceil(extract(epoch from (((today+1)::timestamp at time zone 'Asia/Ho_Chi_Minh')-instant))*1000));
  end if;

  if p_exam is null or p_question is null or length(p_exam) not between 1 and 100
    or length(p_question) not between 1 and 128 or right(p_exam,7)='-random'
    or ((quiz_private.practice_bank(p_exam)->'keys') ? p_question) is not true then
    raise sqlstate 'PT422' using message='notebook_question';
  end if;

  if p_action='miss' then
    insert into quiz_private.review_notebook(owner_id,exam_id,question_id,stage,due_on)
      values(who,p_exam,p_question,0,today+1)
      on conflict(owner_id,exam_id,question_id) do update set stage=0,due_on=excluded.due_on;
    return jsonb_build_object('due',today+1);
  end if;
  if p_action is distinct from 'review' or p_correct is null or p_due is null or
     p_stage is null or p_stage not between 0 and 2 then
    raise sqlstate 'PT422' using message='notebook_invalid';
  end if;

  -- Cập nhật nguyên tử. Bấm lại / hai tab / mạng gửi lại không thể tăng bậc hai lần.
  if p_correct and p_stage=2 then
    delete from quiz_private.review_notebook
    where owner_id=who and exam_id=p_exam and question_id=p_question
      and stage=p_stage and due_on=p_due and due_on<=today;
    if found then return jsonb_build_object('removed',true); end if;
  else
    next_day := today + case when not p_correct then 1 when p_stage=0 then 3 else 7 end;
    update quiz_private.review_notebook
      set stage=case when p_correct then p_stage+1 else 0 end, due_on=next_day
    where owner_id=who and exam_id=p_exam and question_id=p_question
      and stage=p_stage and due_on=p_due and due_on<=today;
    if found then return jsonb_build_object('due',next_day); end if;
  end if;
  return jsonb_build_object('stale',true);
end;
$fn$;
revoke all on function quiz_private.review_notebook_action(uuid,text,text,text,integer,date,boolean,integer)
  from public,anon,authenticated;
grant execute on function quiz_private.review_notebook_action(uuid,text,text,text,integer,date,boolean,integer)
  to authenticated;

create or replace function public.quiz_review_notebook(
  p_owner uuid, p_action text, p_exam text default null, p_question text default null,
  p_stage integer default null, p_due date default null, p_correct boolean default null,
  p_offset integer default 0
) returns jsonb language sql security invoker set search_path=''
as $fn$
  select quiz_private.review_notebook_action(p_owner,p_action,p_exam,p_question,p_stage,p_due,p_correct,p_offset);
$fn$;
revoke all on function public.quiz_review_notebook(uuid,text,text,text,integer,date,boolean,integer)
  from public,anon,authenticated;
grant execute on function public.quiz_review_notebook(uuid,text,text,text,integer,date,boolean,integer)
  to authenticated;
notify pgrst,'reload schema';
commit;
