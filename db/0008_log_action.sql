-- السجل: أي موظف (أدمن أو مساعد) يكتب في audit_log من غير ما يفتح RLS على الجدول.
-- الدالة security definer، وبتتأكد إن اللي بينادي موظف فعلاً، وبتسجل إيميله هو.
create or replace function log_action(p_action text, p_detail text default '') returns void
language plpgsql security definer set search_path = public, pg_temp as $$
begin
  if current_staff() is null then raise exception 'not_staff'; end if;
  insert into audit_log(actor_email, action, detail) values (current_email(), p_action, coalesce(p_detail, ''));
end $$;

grant execute on function log_action(text, text) to authenticated;
