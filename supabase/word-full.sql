-- Sao lưu trước. Chạy sau exam-mode.sql và upload-exam.sql, chạy lại nếu cài lại các hàm gốc.
-- Không chạy lại các tệp cũ trên dự án đã cài. Giữ nguyên RLS, quyền, bảng và dữ liệu.
-- Không dùng hàm chấm trên máy khách. Nội dung đáp án chỉ ở answers, mở như cũ sau khi đóng link.
begin;

create or replace function quiz_exam.grade(b quiz_exam.bank, responses jsonb)
returns numeric language plpgsql immutable set search_path='' as $fn$
declare
  q jsonb; a jsonb; v text; weight int; units int; earned int:=0; maximum int:=0;
begin
  for i in 0..jsonb_array_length(b.questions)-1 loop
    q:=b.questions->i; a:=b.answers->i->'correct'; v:=coalesce(responses->>i,'');
    if q->>'type'='essay' then continue; end if;
    weight:=case when q->>'type'='tf' then 100 when q->>'type'='short' and b.subject='Toán' then 50 else 25 end;
    maximum:=maximum+weight;
    if v='' then continue; end if;
    case q->>'type'
    when 'mcq' then
      if v ~ '^[0-3]$' and strpos(b.answers->i->>'correct',v)>0 then earned:=earned+weight; end if;
    when 'tf' then
      if v ~ '^[01-]{4}$' then
        units:=0;
        for j in 1..4 loop
          if substr(v,j,1)=substr(b.answers->i->>'correct',j,1) then units:=units+1; end if;
        end loop;
        earned:=earned+(array[0,10,25,50,100])[units+1];
      end if;
    when 'word' then
      -- Chỉ một từ. Tách biệt với cách chấm số, phân số và công thức.
      if exists (
        select 1 from jsonb_array_elements_text(a) as accepted(word)
        where lower(btrim(regexp_replace(v,'[[:space:]]+',' ','g'))) =
              lower(btrim(regexp_replace(accepted.word,'[[:space:]]+',' ','g')))
      ) then earned:=earned+weight; end if;
    when 'short' then
      if quiz_exam.short_ok(q,a,v) then earned:=earned+weight; end if;
    end case;
  end loop;
  return round(10.0*earned/nullif(maximum,0),2);
end;
$fn$;
revoke all on function quiz_exam.grade(quiz_exam.bank,jsonb) from public,anon,authenticated;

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
      if kind is null or kind not in ('mcq','tf','short','word','essay')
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
      elsif kind='word' then
        if jsonb_typeof(part->'correct') is distinct from 'array' then raise exception 'word_invalid'; end if;
        if jsonb_array_length(part->'correct') not between 1 and 20 or exists (
          select 1 from jsonb_array_elements(part->'correct') as alt(v)
          where jsonb_typeof(v)<>'string' or length(v#>>'{}') not between 1 and 100
             or (v#>>'{}') ~ '[[:space:][:cntrl:]]'
        ) then raise exception 'word_invalid'; end if;
      elsif kind='essay' then
        if jsonb_typeof(part->'correct') is distinct from 'string'
          or length(part->>'correct') not between 1 and 8000
          or (part->>'correct') !~ '[^[:space:]]' then raise exception 'word_invalid'; end if;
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
      or exists(select 1 from jsonb_array_elements(submitted) with ordinality as a(v,idx)
        where jsonb_typeof(v)<>'string' or length(v#>>'{}')>
          case when paper.questions->(idx::int-1)->>'type'='essay' then 4000 else 512 end)
      then raise exception 'word_invalid'; end if;
    snapshot.subject:=paper.subject;
    snapshot.questions:=paper.questions;
    snapshot.answers:=paper.answers;
    return jsonb_build_object('score',quiz_exam.grade(snapshot,submitted),'review',paper.answers);
  end if;

  -- Một đề chỉ có bài tự đánh giá không có mẫu số cho bảng điểm.
  if not exists(select 1 from jsonb_array_elements(paper.questions) as qs_item(q)
                where q->>'type'<>'essay') then raise exception 'word_ungraded'; end if;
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

-- Giữ các thay đổi hiện có trong handle, kể cả huy hiệu chuỗi ngày và điều kiện phát đáp án.
-- Chỉ mở rộng dung lượng bản nháp có tự luận. Thiếu mốc thì hủy toàn bộ giao dịch.
do $patch$
declare
  source text := pg_get_functiondef('quiz_exam.handle(text,jsonb)'::regprocedure);
  spec record;
begin
  for spec in select * from (values
    ($a$or octet_length(p_input::text)>180000 then$a$,
     $b$or octet_length(p_input::text)>(case when p_action in ('save','submit') then 4194304 else 180000 end) then$b$),
    ($a$    incoming:=p_input->'draft';$a$,
     $b$    if octet_length(p_input::text)>180000 and not exists (
      select 1 from jsonb_array_elements(b.questions) as qlist(q) where q->>'type'='essay'
    ) then raise exception 'exam_invalid'; end if;
    incoming:=p_input->'draft';$b$),
    ($a$jsonb_array_elements(incoming->'answers') x
              where jsonb_typeof(x)<>'string' or length(x#>>'{}')>512$a$,
     $b$jsonb_array_elements(incoming->'answers') with ordinality as sub(x,idx)
              where jsonb_typeof(x)<>'string' or length(x#>>'{}')>
                case when b.questions->(idx::int-1)->>'type'='essay' then 4000 else 512 end$b$)
  ) as changes(anchor,replacement)
  loop
    if strpos(source,spec.replacement)>0 then continue; end if;
    if cardinality(string_to_array(source,spec.anchor))<>2 then
      raise exception 'Hàm quiz_exam.handle khác bản gốc. Cần kiểm tra trước khi cập nhật.';
    end if;
    source:=replace(source,spec.anchor,spec.replacement);
  end loop;
  execute source;
end;
$patch$;
notify pgrst,'reload schema';
commit;
