-- Chạy thủ công SAU exam-mode.sql. Không thêm quiz_exam vào Exposed schemas.
-- Không thay đổi đề có sẵn, lượt thi, hàm chấm hoặc quyền của các chế độ khác.
begin;
set local lock_timeout='5s';

create table if not exists quiz_exam.word_papers (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  slot smallint not null check (slot between 1 and 20),
  title text not null check (length(btrim(title)) between 1 and 100),
  subject text not null,
  questions jsonb not null,
  answers jsonb not null,
  accepted_at timestamptz not null default clock_timestamp(),
  unique (owner_id,slot),
  check (jsonb_typeof(questions)='array' and jsonb_typeof(answers)='array'
    and jsonb_array_length(questions) between 1 and 200
    and jsonb_array_length(questions)=jsonb_array_length(answers))
);
alter table quiz_exam.word_papers enable row level security;
revoke all on quiz_exam.word_papers from public,anon,authenticated;
-- RLS mặc định từ chối. Mọi thao tác phải qua hàm kiểm tra chủ đề bên dưới.
create or replace function quiz_exam.word_handle(p_action text, p_input jsonb)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
  who uuid:=auth.uid();
  paper quiz_exam.word_papers;
  snapshot quiz_exam.bank;
  test_link uuid;
  at_time timestamptz;
  slot_no smallint;
  label_text text; course text; kind text; prop text;
  part jsonb; options_json jsonb; question jsonb; answer jsonb;
  qs jsonb:='[]'::jsonb; keys_json jsonb:='[]'::jsonb;
  output jsonb; submitted jsonb;
begin
  if who is null or (auth.jwt()->>'is_anonymous') is distinct from 'false' then
    raise exception 'exam_login';
  end if;
  if p_action is null or p_action not in ('list','save','practice','grade','create','remove')
    or jsonb_typeof(p_input) is distinct from 'object' then raise exception 'word_invalid'; end if;
  if octet_length(p_input::text)>4194304 then raise exception 'word_size'; end if;
  if not exists(select 1 from public.quiz_profiles p where p.user_id=who) then
    raise exception 'exam_profile';
  end if;

  if p_action='list' then
    select coalesce(jsonb_agg(jsonb_build_object('id',w.id,'title',w.title,
      'subject',w.subject,'count',jsonb_array_length(w.questions))
      order by w.accepted_at desc,w.id),'[]'::jsonb)
    into output from quiz_exam.word_papers w where w.owner_id=who;
    return jsonb_build_object('papers',output);
  end if;

  if p_action='save' then
    label_text:=btrim(p_input->>'title');
    course:=p_input->>'subject';
    if (p_input->'consent') is distinct from 'true'::jsonb
      or jsonb_typeof(p_input->'title') is distinct from 'string'
      or length(label_text) not between 1 and 100 or label_text !~ '[^[:space:]]'
      or course is null or course not in ('Toán','Tin học','Lịch sử','Địa lí','GDKT&PL','Tiếng Anh','Sinh học','Hóa học','Vật lý','Khác')
      or jsonb_typeof(p_input->'items') is distinct from 'array' then raise exception 'word_invalid'; end if;
    if jsonb_array_length(p_input->'items') not between 1 and 200 then raise exception 'word_invalid'; end if;
    -- Cùng một người chỉ cấp một ô lưu tại một thời điểm. UNIQUE bảo vệ cả khi hai yêu cầu tới cùng lúc.
    perform 1 from public.quiz_profiles p where p.user_id=who for update;
    select n into slot_no from generate_series(1,20) s(n)
      where not exists(select 1 from quiz_exam.word_papers w where w.owner_id=who and w.slot=s.n)
      order by n limit 1;
    if slot_no is null then return jsonb_build_object('issue','word_limit'); end if;

    for part in select value from jsonb_array_elements(p_input->'items') loop
      kind:=part->>'type';
      if kind is null or kind not in ('mcq','tf','short')
        or jsonb_typeof(part->'prompt') is distinct from 'string'
        or length(part->>'prompt') not between 1 and 4000 or (part->>'prompt') !~ '[^[:space:]]'
        then raise exception 'word_invalid'; end if;
      -- Chỉ chép các trường hiển thị đã kiểm tra. Không chuyển phần tử do client gửi nguyên vẹn.
      question:=jsonb_build_object('type',kind,'plain',true,'prompt',part->>'prompt');
      if kind in ('mcq','tf') then
        prop:=case when kind='mcq' then 'options' else 'statements' end;
        options_json:=part->prop;
        if jsonb_typeof(options_json) is distinct from 'array' then raise exception 'word_invalid'; end if;
        if jsonb_array_length(options_json)<>4 or exists(
          select 1 from jsonb_array_elements(options_json) as opt(v)
          where jsonb_typeof(v)<>'string' or length(v#>>'{}') not between 1 and 1500 or (v#>>'{}') !~ '[^[:space:]]'
        ) or jsonb_typeof(part->'correct') is distinct from 'string'
          or (kind='mcq' and (part->>'correct') !~ '^[0-3]$')
          or (kind='tf' and (part->>'correct') !~ '^[01]{4}$')
          then raise exception 'word_invalid'; end if;
        question:=question||jsonb_build_object(prop,options_json);
      else
        if jsonb_typeof(part->'correct') is distinct from 'array' then raise exception 'word_invalid'; end if;
        if jsonb_array_length(part->'correct')<>1 or jsonb_typeof(part#>'{correct,0}') is distinct from 'string'
          or length(part#>>'{correct,0}')>64 or (part#>>'{correct,0}') !~ '^[+−-]?[0-9]+([.,][0-9]+|/[0-9]+)?$'
          or (part#>>'{correct,0}') ~ '/0+$' then raise exception 'word_invalid'; end if;
        question:=question||jsonb_build_object('fraction',true);
      end if;
      answer:=jsonb_build_object('correct',part->'correct');
      if part ? 'solution' then
        if jsonb_typeof(part->'solution')<>'string' or length(part->>'solution') not between 1 and 4000
          or (part->>'solution') !~ '[^[:space:]]' then raise exception 'word_invalid'; end if;
        answer:=answer||jsonb_build_object('solution',part->>'solution');
      end if;
      qs:=qs||jsonb_build_array(question);
      keys_json:=keys_json||jsonb_build_array(answer);
    end loop;
    insert into quiz_exam.word_papers(owner_id,slot,title,subject,questions,answers)
    values(who,slot_no,label_text,course,qs,keys_json) returning * into paper;
    return jsonb_build_object('id',paper.id);
  end if;

  select w.* into paper from quiz_exam.word_papers w
    where w.owner_id=who and w.id=(p_input->>'id')::uuid for update;
  if not found then raise exception 'word_missing'; end if;

  if p_action='remove' then
    -- Chỉ xóa bản riêng của chính chủ. Bản gắn với link và kết quả cũ không thay đổi.
    delete from quiz_exam.word_papers w where w.id=paper.id and w.owner_id=who;
    return jsonb_build_object('removed',true);
  end if;
  if p_action='practice' then
    return jsonb_build_object('id',paper.id,'subject',paper.subject,'title',paper.title,
      'count',jsonb_array_length(paper.questions),'questions',paper.questions);
  end if;
  if p_action='grade' then
    submitted:=p_input->'answers';
    if jsonb_typeof(submitted) is distinct from 'array' then raise exception 'word_invalid'; end if;
    if jsonb_array_length(submitted)<>jsonb_array_length(paper.questions)
      or exists(select 1 from jsonb_array_elements(submitted) as a(v)
        where jsonb_typeof(v)<>'string' or length(v#>>'{}')>512)
      then raise exception 'word_invalid'; end if;
    snapshot.subject:=paper.subject;
    snapshot.questions:=paper.questions;
    snapshot.answers:=paper.answers;
    return jsonb_build_object('score',quiz_exam.grade(snapshot,submitted),'review',paper.answers);
  end if;

  -- Tạo bản cố định ngoài danh mục chung. Không nhận phiên bản, điểm hay chủ sở hữu từ client.
  if coalesce(p_input->>'minutes','') !~ '^[0-9]{1,3}$'
    or coalesce(p_input->>'capacity','') !~ '^[1-9][0-9]{0,8}$' then raise exception 'exam_invalid'; end if;
  if (p_input->>'minutes')::int not between 5 and 180 then raise exception 'exam_invalid'; end if;
  snapshot.version:='word:'||paper.id::text;
  insert into quiz_exam.bank(version,exam,subject,title,semester,questions,answers,active)
    values(snapshot.version,snapshot.version,paper.subject,paper.title,1,paper.questions,paper.answers,false)
    on conflict(version) do nothing;
  at_time:=clock_timestamp();
  insert into quiz_exam.links(creator,version,minutes,capacity,created_at,expires_at)
    values(who,snapshot.version,(p_input->>'minutes')::int,(p_input->>'capacity')::int,at_time,at_time+interval '72 hours')
    returning id into test_link;
  return jsonb_build_object('id',test_link);
end;
$fn$;
revoke all on function quiz_exam.word_handle(text,jsonb) from public,anon,authenticated;
grant execute on function quiz_exam.word_handle(text,jsonb) to authenticated;
create or replace function public.quiz_word_exam(p_action text,p_input jsonb)
returns jsonb language sql security invoker set search_path=''
as $fn$select quiz_exam.word_handle(p_action,p_input)$fn$;
revoke all on function public.quiz_word_exam(text,jsonb) from public,anon,authenticated;
grant execute on function public.quiz_word_exam(text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
