begin;
-- Disposable, distinct users; all mutations rolled back, including role grants.
insert into auth.users(id,raw_user_meta_data) values
 ('dd444444-4444-4444-8444-444444444444','{"full_name":"Fixture administrator"}'),
 ('aa111111-1111-4111-8111-111111111111','{"full_name":"Fixture author"}'),
 ('bb222222-2222-4222-8222-222222222222','{"full_name":"Fixture reporter"}'),
 ('cc333333-3333-4333-8333-333333333333','{"full_name":"Fixture outsider","role":"admin"}');
insert into resolute_private.admin_accounts(user_id) values('dd444444-4444-4444-8444-444444444444');
set local role authenticated;
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
do $$ declare cid uuid; gid uuid; check_id uuid; comment_id uuid;
begin
 insert into public.circles(name) values('Moderation fixture') returning id into cid;
 gid:=public.create_resolution('Fixture goal','Other','daily',10,'times','2027-01-01','2027-12-31',null,cid,'progress');
 perform public.set_checkin(gid,'2027-01-01',1);
 perform public.save_journal(gid,'2027-01-01','Never disclose this private journal');
 perform public.save_goal_plan(gid,'Private motivation','','','');
 select id into check_id from public.checkins where goal_id=gid;
 insert into public.comments(circle_id,checkin_id,body) values(cid,check_id,'Reported comment fixture') returning id into comment_id;
 perform set_config('test.admin.cid',cid::text,true);
 perform set_config('test.admin.gid',gid::text,true);
 perform set_config('test.admin.comment',comment_id::text,true);
 perform set_config('test.admin.invite',(select invite_code from public.circles where id=cid),true);
 if (public.account_access()->>'admin')::boolean then raise exception 'Member received admin access'; end if;
 begin perform public.report_comment(comment_id,'spam'); raise exception 'Self-report accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','cc333333-3333-4333-8333-333333333333',true);
do $$ begin
 if (public.account_access()->>'admin')::boolean then raise exception 'User metadata escalated privileges'; end if;
 begin perform public.admin_overview(); raise exception 'Outsider overview accepted'; exception when insufficient_privilege then null; end;
 begin perform public.admin_users('',0); raise exception 'Outsider user directory accepted'; exception when insufficient_privilege then null; end;
 begin perform public.admin_reports('all',0); raise exception 'Outsider reports accepted'; exception when insufficient_privilege then null; end;
 begin perform public.admin_activity(); raise exception 'Outsider audit accepted'; exception when insufficient_privilege then null; end;
 begin perform public.admin_set_suspension('aa111111-1111-4111-8111-111111111111',true,'forged'); raise exception 'Outsider suspension accepted'; exception when insufficient_privilege then null; end;
 begin perform public.admin_review_report(gen_random_uuid(),'hide'); raise exception 'Outsider moderation accepted'; exception when insufficient_privilege then null; end;
 begin perform public.report_comment(current_setting('test.admin.comment')::uuid,'spam'); raise exception 'Outsider reported private circle content'; exception when insufficient_privilege then null; end;
 begin insert into resolute_private.admin_accounts(user_id) values(auth.uid()); raise exception 'Self-promotion accepted'; exception when insufficient_privilege then null; end;
 begin perform 1 from resolute_private.comment_reports; raise exception 'Direct report read accepted'; exception when insufficient_privilege then null; end;
 begin perform 1 from resolute_private.account_suspensions; raise exception 'Direct suspension read accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','bb222222-2222-4222-8222-222222222222',true);
do $$ begin
 perform public.join_circle(current_setting('test.admin.invite'));
 if not public.report_comment(current_setting('test.admin.comment')::uuid,'harassment') then raise exception 'Valid report failed'; end if;
 if public.report_comment(current_setting('test.admin.comment')::uuid,'spam') then raise exception 'Duplicate report inserted'; end if;
end $$;
select set_config('request.jwt.claim.sub','dd444444-4444-4444-8444-444444444444',true);
do $$ declare rid uuid; overview jsonb; users jsonb;
begin
 if not (public.account_access()->>'admin')::boolean then raise exception 'Admin denied'; end if;
 overview:=public.admin_overview();
 if (overview->>'registered_users')::int<4 or (overview->>'pending_reports')::int<1 then raise exception 'Missing aggregate metrics'; end if;
 users:=public.admin_users('Fixture author',0);
 if jsonb_array_length(users)<1 or users::text like '%email%' then raise exception 'Directory not minimal'; end if;
 if exists(select 1 from public.journal_entries) or exists(select 1 from public.goal_plans) or exists(select 1 from public.goals) then raise exception 'Admin has unintended personal data access'; end if;
 -- Direct table privileges remain denied even to app admins.
 begin perform 1 from resolute_private.admin_accounts; raise exception 'Admin table exposed'; exception when insufficient_privilege then null; end;
 select (j->>'id')::uuid into rid from jsonb_array_elements(public.admin_reports('pending',0)) j where j->>'comment_id'=current_setting('test.admin.comment');
 if rid is null then raise exception 'Reported comment not found'; end if;
 perform set_config('test.admin.report',rid::text,true);
 perform public.admin_review_report(rid,'hide');
 perform public.admin_set_suspension('aa111111-1111-4111-8111-111111111111',true,'Fixture moderation');
 begin perform public.admin_set_suspension(auth.uid(),true,'Self'); raise exception 'Self-suspension accepted'; exception when insufficient_privilege then null; end;
 if jsonb_array_length(public.admin_activity())<2 then raise exception 'Audit entries missing'; end if;
end $$;
select set_config('request.jwt.claim.sub','bb222222-2222-4222-8222-222222222222',true);
do $$ begin
 if exists(select 1 from public.comments where id=current_setting('test.admin.comment')::uuid) then raise exception 'Hidden comment exposed'; end if;
end $$;
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
do $$ begin
 if (public.account_access()->>'active')::boolean then raise exception 'Suspension did not change live authorization'; end if;
 if exists(select 1 from public.profiles) or exists(select 1 from public.goals) or exists(select 1 from public.journal_entries) or exists(select 1 from public.goal_plans) then raise exception 'Suspended account can read data'; end if;
 begin perform public.create_resolution('Denied','Other','daily',10,'times','2027-01-01','2027-12-31',null); raise exception 'Suspended account can insert'; exception when insufficient_privilege then null; end;
 begin perform public.join_circle(current_setting('test.admin.invite')); raise exception 'Suspended account can join via definer'; exception when insufficient_privilege then null; end;
 if resolute_private.is_member(current_setting('test.admin.cid')::uuid) then raise exception 'Suspended helper bypass'; end if;
end $$;
select set_config('request.jwt.claim.sub','dd444444-4444-4444-8444-444444444444',true);
select public.admin_review_report(current_setting('test.admin.report')::uuid,'restore');
select public.admin_set_suspension('aa111111-1111-4111-8111-111111111111',false,'Fixture appeal');
select set_config('request.jwt.claim.sub','aa111111-1111-4111-8111-111111111111',true);
do $$ begin
 if not (public.account_access()->>'active')::boolean or not exists(select 1 from public.goals where id=current_setting('test.admin.gid')::uuid) then raise exception 'Reinstatement did not restore own records'; end if;
 if not exists(select 1 from public.comments where id=current_setting('test.admin.comment')::uuid) then raise exception 'Comment restore failed'; end if;
end $$;
reset role;
set local role anon;
do $$ begin
 begin perform public.admin_overview(); raise exception 'Anonymous admin access'; exception when insufficient_privilege then null; end;
 begin perform public.account_access(); raise exception 'Anonymous access RPC'; exception when insufficient_privilege then null; end;
end $$;
rollback;
