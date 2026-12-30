-- برنامج المجموعات — مخطط قاعدة البيانات كامل، بالترتيب اللي بيتنفذ بيه.
-- ده نفس اللي متطبق على مشروع Supabase. الملف ده Postgres عادي: من غير 0003/0007
-- (اللي بيستخدموا auth.jwt) يشتغل على أي Postgres تاني.
-- بيانات الطلاب الحقيقية مش هنا ومش في المستودع: البذرة بتتحط من داخل المشروع بس.

-- ===================== 0001_schema.sql =====================
-- ============================================================
-- برنامج المجموعات — schema الأساس (Postgres عادي، من غير أي حاجة خاصة بسوبابيز)
-- كل الجداول بأعمدة ومفاتيح عادية، فالتصدير والانتقال لأي خدمة تانية سهل.
-- ============================================================

create table if not exists groups (
  id            uuid primary key default gen_random_uuid(),
  name          text not null unique,
  day_of_week   smallint check (day_of_week between 0 and 6),  -- 0 = الأحد
  start_time    time,
  place         text,
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

-- الحسابات: أدمن + مساعدين. الإيميل هو المفتاح، وربط حساب الدخول اختياري.
create table if not exists staff (
  id            uuid primary key default gen_random_uuid(),
  email         text not null unique,
  full_name     text not null,
  role          text not null default 'assistant' check (role in ('admin','assistant')),
  auth_user_id  uuid,              -- معرّف المستخدم في نظام الدخول (اختياري، بيتفضى لو اتنقلنا لخدمة تانية)
  active        boolean not null default true,
  created_at    timestamptz not null default now()
);

-- نطاق المساعد: صفوف هنا = مجموعة أو أكتر. مفيش صفوف = كل المجموعات.
create table if not exists staff_groups (
  staff_id  uuid not null references staff(id) on delete cascade,
  group_id  uuid not null references groups(id) on delete cascade,
  primary key (staff_id, group_id)
);

-- الأجزاء اللي المساعد بيفتحها ومستواه في كل جزء
create table if not exists permissions (
  staff_id  uuid not null references staff(id) on delete cascade,
  part      text not null check (part in
            ('students','attendance','absences','grades','payments','payfollow',
             'contact','messages','reports','log')),
  level     text not null default 'view' check (level in ('view','add','edit')),
  primary key (staff_id, part)
);

create table if not exists students (
  id            uuid primary key default gen_random_uuid(),
  code          text not null unique,
  name          text not null,
  phone         text,
  parent_phone  text,
  grade         text,
  group_id      uuid references groups(id) on delete set null,
  pay_system    text default 'monthly' check (pay_system in ('monthly','session')),
  custom_price  numeric(10,2),
  joined_on     date,
  status        text not null default 'active' check (status in ('active','stopped')),
  qr_token      text unique,
  created_at    timestamptz not null default now()
);
create index if not exists students_group_idx on students(group_id);

-- حصة = يوم لمجموعة
create table if not exists sessions (
  id            uuid primary key default gen_random_uuid(),
  group_id      uuid not null references groups(id) on delete cascade,
  session_date  date not null,
  title         text,
  created_at    timestamptz not null default now(),
  unique (group_id, session_date)
);

create table if not exists attendance (
  id           uuid primary key default gen_random_uuid(),
  session_id   uuid not null references sessions(id) on delete cascade,
  student_id   uuid not null references students(id) on delete cascade,
  status       text not null check (status in ('present','absent','excused')),
  note         text,
  recorded_by  uuid references staff(id) on delete set null,
  recorded_at  timestamptz not null default now(),
  unique (session_id, student_id)
);

-- امتحان: درجة حصة أو امتحان شامل. مادة واحدة، مفيش عمود للمادة.
create table if not exists exams (
  id          uuid primary key default gen_random_uuid(),
  kind        text not null check (kind in ('session','comprehensive','makeup')),
  title       text,
  exam_date   date not null,
  group_id    uuid references groups(id) on delete set null,
  max_score   numeric(5,2) not null default 20,
  created_at  timestamptz not null default now()
);

create table if not exists grades (
  id           uuid primary key default gen_random_uuid(),
  exam_id      uuid not null references exams(id) on delete cascade,
  student_id   uuid not null references students(id) on delete cascade,
  score        numeric(5,2),
  recorded_by  uuid references staff(id) on delete set null,
  recorded_at  timestamptz not null default now(),
  unique (exam_id, student_id)
);

-- المستحق: اشتراك شهر أو باكدج حصص
create table if not exists dues (
  id             uuid primary key default gen_random_uuid(),
  student_id     uuid not null references students(id) on delete cascade,
  period         text not null,                 -- '2026-12' للشهر، أو اسم الباكدج
  kind           text not null default 'monthly' check (kind in ('monthly','package')),
  amount         numeric(10,2) not null,
  sessions_total integer,
  sessions_used  integer not null default 0,
  created_at     timestamptz not null default now(),
  unique (student_id, period, kind)
);

create table if not exists payments (
  id           uuid primary key default gen_random_uuid(),
  student_id   uuid not null references students(id) on delete cascade,
  due_id       uuid references dues(id) on delete set null,
  amount       numeric(10,2) not null,
  paid_on      date not null default current_date,
  method       text,
  receipt_no   text,
  note         text,
  recorded_by  uuid references staff(id) on delete set null,
  created_at   timestamptz not null default now()
);
create index if not exists payments_student_idx on payments(student_id, paid_on);

-- طلبات: أي تعديل أو إلغاء لحاجة اتسجلت قبل كده بيبقى طلب للأدمن
create table if not exists requests (
  id            uuid primary key default gen_random_uuid(),
  kind          text not null check (kind in ('edit','cancel','permission')),
  target_table  text not null,
  target_id     uuid,
  payload       jsonb,
  reason        text,
  requested_by  uuid references staff(id) on delete set null,
  status        text not null default 'pending' check (status in ('pending','approved','rejected')),
  decided_by    uuid references staff(id) on delete set null,
  decided_at    timestamptz,
  created_at    timestamptz not null default now()
);

create table if not exists audit_log (
  id          bigserial primary key,
  at          timestamptz not null default now(),
  actor_email text,
  action      text not null,
  table_name  text,
  row_id      text,
  detail      text
);
create index if not exists audit_log_at_idx on audit_log(at desc);

create table if not exists settings (
  key    text primary key,
  value  text
);

-- ============================================================
-- ملخصات جاهزة للشاشات (views عادية، سهلة التصدير مع الباقي)
-- ============================================================
create or replace view v_student_summary as
select s.id, s.code, s.name, s.group_id, g.name as group_name,
       count(a.id) filter (where a.status = 'present') as present_count,
       count(a.id) filter (where a.status = 'absent')  as absent_count,
       count(a.id) filter (where a.status = 'excused') as excused_count,
       count(a.id) as attendance_total,
       case when count(a.id) > 0
            then round(100.0 * count(a.id) filter (where a.status = 'present') / count(a.id))
            else null end as attendance_pct,
       coalesce((select sum(p.amount) from payments p where p.student_id = s.id), 0) as paid_total
from students s
left join groups g on g.id = s.group_id
left join attendance a on a.student_id = s.id
group by s.id, s.code, s.name, s.group_id, g.name;

create or replace view v_month_collection as
select d.period,
       sum(d.amount) as expected,
       coalesce(sum((select sum(p.amount) from payments p where p.due_id = d.id)), 0) as collected
from dues d
group by d.period;

-- ===================== 0003_rls.sql =====================
-- RLS: policies keyed to the signed-in email in the JWT.
-- The schema itself stays plain Postgres; only this file uses Supabase's auth.jwt().

create or replace function current_email() returns text
language sql stable as $$ select lower(coalesce(auth.jwt() ->> 'email', '')) $$;

create or replace function current_staff() returns uuid
language sql stable as $$
  select id from staff where lower(email) = current_email() and active limit 1
$$;

create or replace function is_admin() returns boolean
language sql stable as $$
  select exists (select 1 from staff where lower(email) = current_email() and role = 'admin' and active)
$$;

create or replace function my_groups() returns uuid[]
language sql stable as $$
  select coalesce(array_agg(group_id), '{}') from staff_groups where staff_id = current_staff()
$$;

create or replace function sees_all_groups() returns boolean
language sql stable as $$
  select not exists (select 1 from staff_groups where staff_id = current_staff())
$$;

create or replace function can(part_name text) returns boolean
language sql stable as $$
  select is_admin() or exists (
    select 1 from permissions p where p.staff_id = current_staff() and p.part = part_name
  )
$$;

alter table staff        enable row level security;
alter table staff_groups enable row level security;
alter table permissions  enable row level security;
alter table groups       enable row level security;
alter table students     enable row level security;
alter table sessions     enable row level security;
alter table attendance   enable row level security;
alter table exams        enable row level security;
alter table grades       enable row level security;
alter table dues         enable row level security;
alter table payments     enable row level security;
alter table requests     enable row level security;
alter table audit_log    enable row level security;
alter table settings     enable row level security;

-- staff: everyone sees their own row; admin sees and changes everything
drop policy if exists staff_self on staff;
create policy staff_self on staff for select using (lower(email) = current_email());
drop policy if exists staff_admin on staff;
create policy staff_admin on staff for all using (is_admin()) with check (is_admin());

drop policy if exists staff_groups_admin on staff_groups;
create policy staff_groups_admin on staff_groups for all using (is_admin()) with check (is_admin());
drop policy if exists staff_groups_self on staff_groups;
create policy staff_groups_self on staff_groups for select using (staff_id = current_staff());

drop policy if exists perms_admin on permissions;
create policy perms_admin on permissions for all using (is_admin()) with check (is_admin());
drop policy if exists perms_self on permissions;
create policy perms_self on permissions for select using (staff_id = current_staff());

-- groups / settings: read for staff, write for admin
drop policy if exists groups_read on groups;
create policy groups_read on groups for select using (current_staff() is not null);
drop policy if exists groups_admin on groups;
create policy groups_admin on groups for all using (is_admin()) with check (is_admin());

drop policy if exists settings_read on settings;
create policy settings_read on settings for select using (current_staff() is not null);
drop policy if exists settings_admin on settings;
create policy settings_admin on settings for all using (is_admin()) with check (is_admin());

-- students: scoped by group
drop policy if exists students_read on students;
create policy students_read on students for select using (
  can('students') and (sees_all_groups() or group_id = any(my_groups()))
);
drop policy if exists students_write on students;
create policy students_write on students for all using (
  can('students') and (sees_all_groups() or group_id = any(my_groups()))
) with check (
  can('students') and (sees_all_groups() or group_id = any(my_groups()))
);

-- sessions / attendance
drop policy if exists sessions_rw on sessions;
create policy sessions_rw on sessions for all using (
  can('attendance') and (sees_all_groups() or group_id = any(my_groups()))
) with check (
  can('attendance') and (sees_all_groups() or group_id = any(my_groups()))
);

drop policy if exists attendance_rw on attendance;
create policy attendance_rw on attendance for all using (
  can('attendance') and exists (
    select 1 from sessions s where s.id = attendance.session_id
      and (sees_all_groups() or s.group_id = any(my_groups()))
  )
) with check (
  can('attendance') and exists (
    select 1 from sessions s where s.id = attendance.session_id
      and (sees_all_groups() or s.group_id = any(my_groups()))
  )
);

-- exams / grades
drop policy if exists exams_rw on exams;
create policy exams_rw on exams for all using (can('grades')) with check (can('grades'));

drop policy if exists grades_rw on grades;
create policy grades_rw on grades for all using (can('grades')) with check (can('grades'));

-- money
drop policy if exists dues_rw on dues;
create policy dues_rw on dues for all using (can('payments') or can('payfollow')) with check (can('payments'));

drop policy if exists payments_rw on payments;
create policy payments_rw on payments for all using (can('payments') or can('payfollow')) with check (can('payments'));

-- requests: any staff can create; admin decides
drop policy if exists requests_insert on requests;
create policy requests_insert on requests for insert with check (current_staff() is not null);
drop policy if exists requests_read on requests;
create policy requests_read on requests for select using (is_admin() or requested_by = current_staff());
drop policy if exists requests_decide on requests;
create policy requests_decide on requests for update using (is_admin()) with check (is_admin());

-- audit log: admin reads, everyone can append through the app
drop policy if exists audit_read on audit_log;
create policy audit_read on audit_log for select using (is_admin() or can('log'));
drop policy if exists audit_insert on audit_log;
create policy audit_insert on audit_log for insert with check (current_staff() is not null);

-- ===================== 0004_grants.sql =====================
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant select on all tables in schema public to anon;
grant usage, select on all sequences in schema public to authenticated, anon;
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;

-- ===================== 0005_exams.sql =====================
-- Exams: an exam is created on its own (title, groups, total, date, details).
-- A per-session grade stays attached to its session; a comprehensive exam covers several groups.
alter table exams add column if not exists title text;
alter table exams add column if not exists details text;

create table if not exists exam_groups (
  exam_id  uuid not null references exams(id) on delete cascade,
  group_id uuid not null references groups(id) on delete cascade,
  primary key (exam_id, group_id)
);

grant select, insert, update, delete on exam_groups to authenticated;
grant select on exam_groups to anon;

alter table exam_groups enable row level security;
drop policy if exists exam_groups_rw on exam_groups;
create policy exam_groups_rw on exam_groups for all using (can('grades')) with check (can('grades'));

create or replace view v_exam_overview as
select e.id, e.kind, e.title, e.exam_date, e.max_score, e.details,
       coalesce(array_agg(g.name order by g.name) filter (where g.name is not null), '{}') as groups,
       (select count(*) from grades gr where gr.exam_id = e.id) as graded_count
from exams e
left join exam_groups eg on eg.exam_id = e.id
left join groups g on g.id = eg.group_id
group by e.id;

-- ===================== 0006_perf.sql =====================
-- Make the permission checks evaluate once per query, not once per row.
create index if not exists permissions_staff_idx on permissions(staff_id);
create index if not exists staff_groups_staff_idx on staff_groups(staff_id);
create index if not exists attendance_student_idx on attendance(student_id);
create index if not exists grades_student_idx on grades(student_id);
create index if not exists grades_exam_idx on grades(exam_id);

drop policy if exists students_read on students;
create policy students_read on students for select using (
  (select can('students')) and ((select sees_all_groups()) or group_id in (select unnest(my_groups())))
);
drop policy if exists students_write on students;
create policy students_write on students for all using (
  (select can('students')) and ((select sees_all_groups()) or group_id in (select unnest(my_groups())))
) with check (
  (select can('students')) and ((select sees_all_groups()) or group_id in (select unnest(my_groups())))
);

drop policy if exists sessions_rw on sessions;
create policy sessions_rw on sessions for all using (
  (select can('attendance')) and ((select sees_all_groups()) or group_id in (select unnest(my_groups())))
) with check (
  (select can('attendance')) and ((select sees_all_groups()) or group_id in (select unnest(my_groups())))
);

drop policy if exists attendance_rw on attendance;
create policy attendance_rw on attendance for all using (
  (select can('attendance'))
) with check (
  (select can('attendance'))
);

drop policy if exists exams_rw on exams;
create policy exams_rw on exams for all using ((select can('grades'))) with check ((select can('grades')));
drop policy if exists exam_groups_rw on exam_groups;
create policy exam_groups_rw on exam_groups for all using ((select can('grades'))) with check ((select can('grades')));
drop policy if exists grades_rw on grades;
create policy grades_rw on grades for all using ((select can('grades'))) with check ((select can('grades')));

drop policy if exists dues_rw on dues;
create policy dues_rw on dues for all using ((select can('payments') or can('payfollow'))) with check ((select can('payments')));
drop policy if exists payments_rw on payments;
create policy payments_rw on payments for all using ((select can('payments') or can('payfollow'))) with check ((select can('payments')));

drop policy if exists groups_read on groups;
create policy groups_read on groups for select using ((select current_staff()) is not null);
drop policy if exists settings_read on settings;
create policy settings_read on settings for select using ((select current_staff()) is not null);
drop policy if exists staff_self on staff;
create policy staff_self on staff for select using (lower(email) = (select current_email()));
drop policy if exists perms_self on permissions;
create policy perms_self on permissions for select using (staff_id = (select current_staff()));
drop policy if exists staff_groups_self on staff_groups;
create policy staff_groups_self on staff_groups for select using (staff_id = (select current_staff()));
drop policy if exists audit_read on audit_log;
create policy audit_read on audit_log for select using ((select is_admin()) or (select can('log')));

-- ===================== 0007_helpers_definer.sql =====================
-- The helper functions must not go through RLS themselves, or every policy
-- that calls them re-enters the staff policies (recursion, then a timeout).
create or replace function current_email() returns text
language sql stable security definer set search_path = public, pg_temp as $$
  select lower(coalesce(auth.jwt() ->> 'email', ''))
$$;

create or replace function current_staff() returns uuid
language sql stable security definer set search_path = public, pg_temp as $$
  select id from staff where lower(email) = lower(coalesce(auth.jwt() ->> 'email','')) and active limit 1
$$;

create or replace function is_admin() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from staff where lower(email) = lower(coalesce(auth.jwt() ->> 'email','')) and role = 'admin' and active)
$$;

create or replace function my_groups() returns uuid[]
language sql stable security definer set search_path = public, pg_temp as $$
  select coalesce(array_agg(group_id), '{}') from staff_groups
  where staff_id = (select id from staff where lower(email) = lower(coalesce(auth.jwt() ->> 'email','')) and active limit 1)
$$;

create or replace function sees_all_groups() returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select not exists (
    select 1 from staff_groups
    where staff_id = (select id from staff where lower(email) = lower(coalesce(auth.jwt() ->> 'email','')) and active limit 1)
  )
$$;

create or replace function can(part_name text) returns boolean
language sql stable security definer set search_path = public, pg_temp as $$
  select exists (select 1 from staff where lower(email) = lower(coalesce(auth.jwt() ->> 'email','')) and role = 'admin' and active)
      or exists (
        select 1 from permissions p
        join staff s on s.id = p.staff_id
        where lower(s.email) = lower(coalesce(auth.jwt() ->> 'email','')) and s.active and p.part = part_name
      )
$$;
-- السجل: أي موظف (أدمن أو مساعد) يكتب في audit_log من غير ما يفتح RLS على الجدول.
-- الدالة security definer، وبتتأكد إن اللي بينادي موظف فعلاً، وبتسجل إيميله هو.
create or replace function log_action(p_action text, p_detail text default '') returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if current_staff() is null then raise exception 'not_staff'; end if;
  insert into audit_log(actor_email, action, detail) values (current_email(), p_action, coalesce(p_detail, ''));
end $$;

grant execute on function log_action(text, text) to authenticated;
-- حذف مساعد: بيشيل الدخول (auth.users) والصلاحيات وصف الموظف، مرة واحدة، للأدمن بس.
-- الدالة security definer عشان تقدر توصل auth.users، وبتمنع الأدمن من حذف نفسه، وبتسجل العملية.
create or replace function admin_delete_assistant(p_email text) returns void
language plpgsql security definer set search_path = public, pg_temp as $$
declare sid uuid;
begin
  if not is_admin() then raise exception 'not_admin'; end if;
  if lower(p_email) = lower(current_email()) then raise exception 'self_delete'; end if;
  select id into sid from staff where lower(email) = lower(p_email);
  if sid is not null then
    delete from permissions where staff_id = sid;
    delete from staff_groups where staff_id = sid;
    delete from staff where id = sid;
  end if;
  delete from auth.users where lower(email) = lower(p_email);
  insert into audit_log(actor_email, action, detail) values (current_email(), 'حذف مساعد', lower(p_email));
end $$;

grant execute on function admin_delete_assistant(text) to authenticated;
