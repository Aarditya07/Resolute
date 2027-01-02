-- Verify separate same-day journal records, private plans, and creator-only circle deletion.
begin;
insert into auth.users(id,raw_user_meta_data) values
 ('aa111111-1111-4111-8111-111111111111','{}'),
 ('bb222222-2222-4222-8222-222222222222','{}'),
 ('cc333333-3333-4333-8333-333333333333','{}');
set local role authenticated;
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
do $$
declare cid uuid; gid uuid;
begin
 insert into public.circles(name) values('Journal test circle') returning id into cid;
 gid := public.create_resolution('Books','Learning','daily',10,'books','2027-01-01','2027-12-31',null,cid,'progress');
 insert into public.journal_entries(goal_id,date,note) values(gid,'2027-01-01','First note');
 insert into public.journal_entries(goal_id,date,note) values(gid,'2027-01-01','Second note');
 perform public.save_journal(gid,'2027-01-02','Next day note');
 perform public.save_goal_plan(gid,'My reason','Start small','Busy day','Five minutes');
 perform public.save_goal_plan(gid,'My reason','Start small','Busy day','Ten minutes');
 if (select count(*) from public.journal_entries where goal_id=gid)<>3 then raise exception 'Journal notes did not persist separately'; end if;
 if (select count(distinct id) from public.journal_entries where goal_id=gid)<>3 then raise exception 'Journal note IDs not distinct'; end if;
 if exists(select 1 from public.journal_entries where goal_id=gid and created_at is null) then raise exception 'Note timestamp absent'; end if;
 if (select backup_plan from public.goal_plans where goal_id=gid)<>'Ten minutes' then raise exception 'Plan update failed'; end if;
 perform set_config('test.cid',cid::text,true);
 perform set_config('test.gid',gid::text,true);
 perform set_config('test.invite',(select invite_code from public.circles where id=cid),true);
end $$;
-- A fresh request for the same account must still see yesterday's records.
reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
do $$ begin
 if (select count(*) from public.journal_entries where goal_id=current_setting('test.gid')::uuid and date='2027-01-01')<>2 then raise exception 'History was lost across requests'; end if;
end $$;
select set_config('request.jwt.claim.sub','bb222222-2222-4222-8222-222222222222',true);
select public.join_circle(current_setting('test.invite'));
do $$
declare cid uuid:=current_setting('test.cid')::uuid; gid uuid:=current_setting('test.gid')::uuid;
begin
 if exists(select 1 from public.journal_entries where goal_id=gid) then raise exception 'Progress-only notes leaked'; end if;
 if exists(select 1 from public.goal_plans where goal_id=gid) then raise exception 'Plan leaked'; end if;
 delete from public.circles where id=cid;
 if found then raise exception 'Non-owner deleted circle'; end if;
 if not exists(select 1 from public.circles where id=cid) then raise exception 'Circle missing after non-owner attempt'; end if;
 begin
  update public.circles set owner_id=auth.uid() where id=cid;
  raise exception 'Non-owner could change circle owner';
 exception when insufficient_privilege then null; end;
 begin
  perform public.save_goal_plan(gid,'Tamper','','','');
  raise exception 'Cross-user plan write succeeded';
 exception when insufficient_privilege or foreign_key_violation then null; end;
end $$;
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
update public.circle_goals set visibility='full' where goal_id=current_setting('test.gid')::uuid;
select set_config('request.jwt.claim.sub','bb222222-2222-4222-8222-222222222222',true);
do $$ begin
 if (select count(*) from public.journal_entries where goal_id=current_setting('test.gid')::uuid)<>3 then raise exception 'Full journal not shared'; end if;
 if exists(select 1 from public.goal_plans where goal_id=current_setting('test.gid')::uuid) then raise exception 'Full journal share exposed private action plan'; end if;
end $$;
select set_config('request.jwt.claim.sub','cc333333-3333-4333-8333-333333333333',true);
do $$ begin
 if exists(select 1 from public.journal_entries) or exists(select 1 from public.goal_plans) then raise exception 'Outsider read journal or plan'; end if;
end $$;
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
do $$ begin
 delete from public.circles where id=current_setting('test.cid')::uuid;
 if not found then raise exception 'Owner cannot delete circle'; end if;
 if not exists(select 1 from public.goals where id=current_setting('test.gid')::uuid) then raise exception 'Deleting circle removed personal goal'; end if;
 if (select count(*) from public.journal_entries where goal_id=current_setting('test.gid')::uuid)<>3 then raise exception 'Deleting circle removed journal'; end if;
end $$;
rollback;
