-- Lịch sử chi tiết cho lượt ôn thường. Sao lưu trước, chạy cả tệp trong SQL Editor.
-- Chạy sau schema.sql và fix-leaderboard.sql (hoặc dự án đã cài fix-audit).
-- Không sửa các lượt cũ, không thay thế chính sách hay hàm chấm.
begin;
set local lock_timeout = '5s';

alter table public.quiz_attempts add column if not exists answers jsonb;

do $history$
begin
  if not exists (
    select 1 from pg_constraint
    where conrelid = 'public.quiz_attempts'::regclass
      and conname = 'quiz_attempts_answers_size'
  ) then
    -- Giới hạn theo UTF-8 của JSON trước khi nén. NULL dành cho lượt cũ.
    alter table public.quiz_attempts add constraint quiz_attempts_answers_size
      check (answers is null or (
        jsonb_typeof(answers) = 'object' and octet_length(answers::text) <= 65536
      ));
  end if;

  -- Không mở đọc chi tiết nếu dự án thiếu các bảo vệ đang có của bảng lượt ôn.
  if not (select relrowsecurity from pg_class where oid='public.quiz_attempts'::regclass)
    or not exists (select from pg_policy where polrelid='public.quiz_attempts'::regclass
                   and polname='quiz_attempts_read_own')
    or not exists (select from pg_policy where polrelid='public.quiz_attempts'::regclass
                   and polname='quiz_attempts_permanent' and not polpermissive)
    or has_any_column_privilege('authenticated','public.quiz_attempts','UPDATE')
    or has_any_column_privilege('anon','public.quiz_attempts','UPDATE')
    or has_column_privilege('anon','public.quiz_attempts','answers','SELECT')
    or (select count(*) from pg_trigger where tgrelid='public.quiz_attempts'::regclass
        and tgname in ('check_quiz_responses','guard_quiz_attempt') and tgenabled in ('O','A')) <> 2
  then
    raise exception 'Kiểm tra RLS, quyền truy cập và trigger quiz_attempts trước khi cài lịch sử chi tiết.';
  end if;
end;
$history$;
notify pgrst, 'reload schema';
commit;
