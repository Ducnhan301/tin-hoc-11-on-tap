-- Đóng góp file gốc. Sao lưu trước khi cài bằng SQL Editor.
-- Giữ quiz_contrib ngoài Exposed schemas. Tệp này không đăng đề và không sửa cách chấm.
begin;
set local lock_timeout = '5s';
set local search_path = pg_catalog;

-- Storage do Supabase quản lý. Không tắt RLS, không sửa dữ liệu storage.objects bằng SQL.
do $check$
begin
  if not (select relrowsecurity from pg_class where oid='storage.objects'::regclass) then
    raise exception 'Cần bật RLS cho storage.objects trước khi cài.';
  end if;
  if to_regprocedure('storage.allow_only_operation(text)') is null then
    raise exception 'Storage cần hỗ trợ storage.allow_only_operation(text). Không nới lỏng quyền đọc.';
  end if;
end
$check$;

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('quiz-docx-private','quiz-docx-private',false,2097152,
        array['application/vnd.openxmlformats-officedocument.wordprocessingml.document'])
on conflict(id) do nothing;
do $check$
begin
  if not exists(select 1 from storage.buckets where id='quiz-docx-private'
    and name='quiz-docx-private' and public is false and file_size_limit=2097152
    and allowed_mime_types=array['application/vnd.openxmlformats-officedocument.wordprocessingml.document']::text[]) then
    raise exception 'Bucket trùng tên nhưng cấu hình khác. Hãy kiểm tra trước khi cài.';
  end if;
end
$check$;

create schema if not exists quiz_contrib;
revoke all on schema quiz_contrib from public,anon,authenticated;
grant usage on schema quiz_contrib to authenticated;

-- Chỉ một ghế quản trị. Không dùng email, biệt danh hoặc user_metadata để kiểm quyền.
create table if not exists quiz_contrib.admins (
  singleton boolean primary key default true check (singleton),
  account_id uuid not null unique references auth.users(id) on delete cascade
);
create table if not exists quiz_contrib.submissions (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid references auth.users(id) on delete set null,
  subject text not null check (subject in ('Toán','Tin học','Lịch sử','Địa lí','GDKT&PL','Tiếng Anh','Sinh học','Hóa học','Vật lý')),
  consent_at timestamptz not null default clock_timestamp(),
  slot smallint check (slot between 1 and 5),
  status text not null default 'pending' check (status in ('pending','rejected','published','unused')),
  reviewed_at timestamptz,
  reason text check (length(reason) between 1 and 500 and reason ~ '[^[:space:]]'),
  check ((status='pending') = (slot is not null)),
  check ((status='rejected') = (reason is not null)),
  check ((status in ('published','rejected')) = (reviewed_at is not null)),
  unique(owner_id,slot)
);
create index if not exists contribution_owner on quiz_contrib.submissions(owner_id,consent_at desc);
create index if not exists contribution_queue on quiz_contrib.submissions(status,consent_at desc);
alter table quiz_contrib.admins enable row level security;
alter table quiz_contrib.submissions enable row level security;
-- Không cấp quyền bảng trực tiếp. Mọi thao tác đi qua hàm đã kiểm tra phiên.
revoke all on quiz_contrib.admins,quiz_contrib.submissions from public,anon,authenticated;

-- Một đường dẫn không chứa ID tài khoản hay tên tệp của người gửi.
-- Khóa hàng trong lúc Storage kiểm tra quyền INSERT. API chỉ liệt kê tệp đã tải xong.
create or replace function quiz_contrib.storage_access(object_name text,writing boolean)
returns boolean language plpgsql security definer set search_path='' as $fn$
declare
  who uuid:=auth.uid();
  code uuid;
begin
  if who is null or (auth.jwt()->>'is_anonymous') is distinct from 'false'
    or object_name is null or object_name !~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}[.]docx$'
    then return false; end if;
  code:=left(object_name,36)::uuid;
  if writing then
    perform 1 from quiz_contrib.submissions s
      where s.id=code and s.owner_id=who and s.status='pending'
        and s.consent_at > clock_timestamp()-interval '15 minutes'
      for share;
    return found;
  end if;
  return exists(select 1 from quiz_contrib.submissions s
    where s.id=code and s.status<>'unused' and (s.owner_id=who or
      exists(select 1 from quiz_contrib.admins a where a.account_id=who)));
end;
$fn$;
revoke all on function quiz_contrib.storage_access(text,boolean) from public,anon,authenticated;
grant execute on function quiz_contrib.storage_access(text,boolean) to authenticated;

-- Giới hạn cả các policy permissive có sẵn. Bucket khác giữ nguyên quyền cũ.
-- SELECT chỉ cho tải có xác thực, không cho list, info hoặc tạo URL ký sẵn.
drop policy if exists quiz_docx_anon on storage.objects;
create policy quiz_docx_anon on storage.objects as restrictive for all to anon
  using (bucket_id<>'quiz-docx-private') with check (bucket_id<>'quiz-docx-private');
drop policy if exists quiz_docx_read_guard on storage.objects;
create policy quiz_docx_read_guard on storage.objects as restrictive for select to authenticated
  using (bucket_id<>'quiz-docx-private' or
    (storage.allow_only_operation('object.get_authenticated') and quiz_contrib.storage_access(name,false)));
drop policy if exists quiz_docx_write_guard on storage.objects;
create policy quiz_docx_write_guard on storage.objects as restrictive for insert to authenticated
  with check (bucket_id<>'quiz-docx-private' or
    (storage.allow_only_operation('object.upload') and quiz_contrib.storage_access(name,true)));
drop policy if exists quiz_docx_no_update on storage.objects;
create policy quiz_docx_no_update on storage.objects as restrictive for update to authenticated
  using (bucket_id<>'quiz-docx-private') with check (bucket_id<>'quiz-docx-private');
drop policy if exists quiz_docx_no_delete on storage.objects;
create policy quiz_docx_no_delete on storage.objects as restrictive for delete to authenticated
  using (bucket_id<>'quiz-docx-private');
drop policy if exists quiz_docx_read on storage.objects;
create policy quiz_docx_read on storage.objects for select to authenticated using (bucket_id='quiz-docx-private');
drop policy if exists quiz_docx_write on storage.objects;
create policy quiz_docx_write on storage.objects for insert to authenticated with check (bucket_id='quiz-docx-private');

-- Chỉ hiển thị một đề sau khi Storage thực sự nhận file. Không cần client đánh dấu thành công.
create or replace function quiz_contrib.handle(p_action text,p_input jsonb)
returns jsonb language plpgsql security definer set search_path='' as $fn$
declare
  who uuid:=auth.uid();
  is_admin boolean;
  rec quiz_contrib.submissions;
  course text; note text; filter_status text; slot_no smallint;
  skip_count integer; output jsonb; held integer; present boolean;
begin
  if who is null or (auth.jwt()->>'is_anonymous') is distinct from 'false' then
    raise sqlstate 'PT403' using message='contribute_login';
  end if;
  if p_action is null or p_action not in ('state','reserve','release','mine','queue','reject','publish')
     or jsonb_typeof(p_input) is distinct from 'object' or octet_length(p_input::text)>8192
    then raise exception 'contribute_invalid'; end if;
  select exists(select 1 from quiz_contrib.admins a where a.account_id=who) into is_admin;
  if p_action in ('queue','reject','publish') and not is_admin then
    raise sqlstate 'PT403' using message='contribute_forbidden';
  end if;
  if p_action='state' then
    select count(*) into held from quiz_contrib.submissions s where s.owner_id=who and s.status='pending'
      and (s.consent_at>clock_timestamp()-interval '15 minutes' or exists(
        select 1 from storage.objects o where o.bucket_id='quiz-docx-private' and o.name=s.id::text||'.docx'));
    return jsonb_build_object('admin',is_admin,'held',held);
  end if;
  if p_action='reserve' then
    course:=p_input->>'subject';
    if (p_input->'consent') is distinct from 'true'::jsonb or course is null or
       course not in ('Toán','Tin học','Lịch sử','Địa lí','GDKT&PL','Tiếng Anh','Sinh học','Hóa học','Vật lý')
      then raise exception 'contribute_invalid'; end if;
    -- Hai tab cùng một người chỉ cấp một ô mỗi lần. UNIQUE là lớp chặn cuối.
    perform pg_advisory_xact_lock(hashtextextended('contribution:'||who::text,0));
    perform 1 from quiz_contrib.submissions s where s.owner_id=who and s.status='pending' for update;
    update quiz_contrib.submissions s set status='unused',slot=null
      where s.owner_id=who and s.status='pending' and s.consent_at<=clock_timestamp()-interval '15 minutes'
        and not exists(select 1 from storage.objects o where o.bucket_id='quiz-docx-private' and o.name=s.id::text||'.docx');
    select n into slot_no from generate_series(1,5) slots(n) where not exists(
      select 1 from quiz_contrib.submissions s where s.owner_id=who and s.slot=n
    ) order by n limit 1;
    if slot_no is null then raise exception 'contribute_limit'; end if;
    insert into quiz_contrib.submissions(owner_id,subject,slot) values(who,course,slot_no)
      returning * into rec;
    return jsonb_build_object('id',rec.id);
  end if;

  if p_action in ('mine','queue') then
    filter_status:=coalesce(p_input->>'status','pending');
    if filter_status not in ('pending','rejected','published') or
       coalesce(p_input->>'offset','0') !~ '^[0-9]{1,8}$' then raise exception 'contribute_invalid'; end if;
    skip_count:=coalesce((p_input->>'offset')::int,0);
    select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'subject',t.subject,'status',t.status,
      'reason',t.reason,'sent',t.sent,'reviewed',t.reviewed_at,'bytes',t.bytes)
      order by t.sent desc,t.id),'[]'::jsonb) into output
    from (
      select s.id,s.subject,s.status,s.reason,s.reviewed_at,o.created_at as sent,o.metadata->>'size' as bytes
      from quiz_contrib.submissions s join storage.objects o
        on o.bucket_id='quiz-docx-private' and o.name=s.id::text||'.docx'
      where case when p_action='mine' then s.owner_id=who else s.status=filter_status end
      order by o.created_at desc,s.id limit 21 offset skip_count
    ) t;
    return jsonb_build_object('files',output);
  end if;

  if coalesce(p_input->>'id','') !~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}$' then
    raise exception 'contribute_invalid';
  end if;
  if p_action='release' then
    -- Sau lỗi mạng chỉ giải phóng chỗ trống của chính chủ. Không xóa bất kỳ file nào.
    select s.* into rec from quiz_contrib.submissions s
      where s.id=(p_input->>'id')::uuid and s.owner_id=who for update;
    if not found then raise exception 'contribute_missing'; end if;
    select exists(select 1 from storage.objects o where o.bucket_id='quiz-docx-private'
      and o.name=rec.id::text||'.docx') into present;
    if not present and rec.status='pending' then
      update quiz_contrib.submissions set status='unused',slot=null where id=rec.id;
    end if;
    return jsonb_build_object('received',present);
  end if;

  -- Kiểm tra lại và giữ khóa khi quyết định. Từ chối mọi chuyển trạng thái khác.
  perform 1 from quiz_contrib.admins a where a.account_id=who for share;
  if not found or p_action not in ('reject','publish') then
    raise sqlstate 'PT403' using message='contribute_forbidden';
  end if;
  if p_action='reject' then
    note:=btrim(p_input->>'reason');
    if jsonb_typeof(p_input->'reason') is distinct from 'string' or
      length(note) not between 1 and 500 or note !~ '[^[:space:]]' then raise exception 'contribute_reason'; end if;
  end if;
  update quiz_contrib.submissions s
    set status=case when p_action='reject' then 'rejected' else 'published' end,
      slot=null,reviewed_at=clock_timestamp(),reason=note
    where s.id=(p_input->>'id')::uuid and s.status='pending' and exists(
      select 1 from storage.objects o where o.bucket_id='quiz-docx-private' and o.name=s.id::text||'.docx'
    ) returning s.* into rec;
  if not found then raise exception 'contribute_changed'; end if;
  return jsonb_build_object('id',rec.id,'status',rec.status);
end;
$fn$;
revoke all on function quiz_contrib.handle(text,jsonb) from public,anon,authenticated;
grant execute on function quiz_contrib.handle(text,jsonb) to authenticated;

create or replace function public.quiz_contribute(p_action text,p_input jsonb)
returns jsonb language sql security invoker set search_path='' as $fn$
  select quiz_contrib.handle(p_action,p_input);
$fn$;
revoke all on function public.quiz_contribute(text,jsonb) from public,anon,authenticated;
grant execute on function public.quiz_contribute(text,jsonb) to authenticated;
notify pgrst,'reload schema';
commit;
