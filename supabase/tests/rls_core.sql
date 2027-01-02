-- Transactional regression tests; no permanent test users or records.
begin;
insert into auth.users(id,raw_user_meta_data) values
 ('aa111111-1111-4111-8111-111111111111','{"full_name":"Test Alice"}'),
 ('bb222222-2222-4222-8222-222222222222','{"full_name":"Test Bob"}'),
 ('cc333333-3333-4333-8333-333333333333','{"full_name":"Test Other"}');
set local role authenticated;
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
do $$
declare gid uuid; cid uuid; private_goal uuid;
begin
 if (select count(*) from public.profiles) <> 1 then raise exception 'Profile isolation failed'; end if;
 insert into public.circles(name) values('Circle test') returning id into cid;
 gid := public.create_resolution('Books','Learning','daily',10,'books','2027-01-01','2027-12-31',null,cid,'progress');
 private_goal := public.create_resolution('Private','Other','daily',10,'times','2027-01-01','2027-12-31',null);
 perform public.set_checkin(gid,'2027-01-01',2);
 perform public.set_checkin(gid,'2027-01-01',3);
 perform public.save_journal(gid,'2027-01-01','Private journal');
 perform public.save_journal(gid,'2027-01-01','Updated private journal');
 perform public.save_reminder_settings('20:00','22:00','07:00','Asia/Kolkata',false,false,true);
 perform public.save_reminder_settings('21:00','22:00','07:00','Asia/Kolkata',false,false,true);
 if (select value from public.checkins where goal_id=gid) <> 3 then raise exception 'Check-in upsert failed'; end if;
 if (select remind_at from public.reminder_settings) <> '21:00'::time then raise exception 'Settings upsert failed'; end if;
 perform set_config('resolute_test.gid',gid::text,true);
 perform set_config('resolute_test.cid',cid::text,true);
 perform set_config('resolute_test.private_goal',private_goal::text,true);
 perform set_config('resolute_test.code',(select invite_code from public.circles where id=cid),true);
end $$;
select set_config('request.jwt.claim.sub','cc333333-3333-4333-8333-333333333333',true);
do $$
begin
 if exists(select 1 from public.goals) or exists(select 1 from public.checkins) or exists(select 1 from public.circles) or exists(select 1 from public.journal_entries) or exists(select 1 from public.reminder_settings) then raise exception 'Outsider can read private data'; end if;
 begin
  perform public.set_checkin(current_setting('resolute_test.gid')::uuid,'2027-01-01',99);
  raise exception 'Outsider check-in accepted';
 exception when insufficient_privilege or foreign_key_violation then null; end;
 begin
  insert into public.circle_members(circle_id,user_id,role) values(current_setting('resolute_test.cid')::uuid,auth.uid(),'owner');
  raise exception 'Unauthorized membership accepted';
 exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','bb222222-2222-4222-8222-222222222222',true);
do $$
declare cid uuid := current_setting('resolute_test.cid')::uuid; gid uuid := current_setting('resolute_test.gid')::uuid; check_id uuid;
begin
 perform public.join_circle(current_setting('resolute_test.code'));
 perform public.join_circle(current_setting('resolute_test.code'));
 if not exists(select 1 from public.goals where id=gid) then raise exception 'Shared goal not visible'; end if;
 if exists(select 1 from public.goals where id=current_setting('resolute_test.private_goal')::uuid) then raise exception 'Private goal visible to circle'; end if;
 if exists(select 1 from public.journal_entries) then raise exception 'Progress-only journal leaked'; end if;
 if exists(select 1 from public.reminder_settings) then raise exception 'Reminder settings leaked'; end if;
 if (select count(*) from public.circle_members where circle_id=cid) <> 2 then raise exception 'Membership or repeat join failed'; end if;
 update public.goals set title='Tampered' where id=gid;
 if found then raise exception 'Cross-user update succeeded'; end if;
 delete from public.checkins where goal_id=gid;
 if found then raise exception 'Cross-user delete succeeded'; end if;
 select id into check_id from public.checkins where goal_id=gid;
 if check_id is null then raise exception 'Shared progress missing'; end if;
 insert into public.reactions(circle_id,checkin_id) values(cid,check_id);
 insert into public.comments(circle_id,checkin_id,body) values(cid,check_id,'Well done!');
end $$;
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
update public.circle_goals set visibility='full' where goal_id=current_setting('resolute_test.gid')::uuid;
select set_config('request.jwt.claim.sub','bb222222-2222-4222-8222-222222222222',true);
do $$ begin
 if not exists(select 1 from public.journal_entries where note='Updated private journal') then raise exception 'Full sharing failed'; end if;
 delete from public.circle_members where circle_id=current_setting('resolute_test.cid')::uuid and user_id=auth.uid();
 if exists(select 1 from public.goals) or exists(select 1 from public.journal_entries) then raise exception 'Leaving circle did not revoke access'; end if;
end $$;
reset role;
set local role anon;
do $$ begin
 begin
  perform 1 from public.goals;
  raise exception 'Unauthenticated read succeeded';
 exception when insufficient_privilege then null; end;
end $$;
rollback;
