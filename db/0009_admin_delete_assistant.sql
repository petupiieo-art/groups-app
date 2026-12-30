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
