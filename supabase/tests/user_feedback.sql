begin;
-- All fixture data/role assignments roll back.
insert into auth.users(id,raw_user_meta_data) values
 ('f1000000-0000-4000-8000-000000000001','{"full_name":"Feedback fixture user"}'),
 ('f1000000-0000-4000-8000-000000000002','{"full_name":"Feedback fixture other","role":"admin"}'),
 ('f1000000-0000-4000-8000-000000000003','{"full_name":"Feedback fixture administrator"}');
insert into resolute_private.admin_accounts(user_id) values('f1000000-0000-4000-8000-000000000003');
set local role authenticated;
select set_config('request.jwt.claim.sub','f1000000-0000-4000-8000-000000000001',true);
do $$ declare rid uuid; retry uuid;
begin
 rid:=public.submit_feedback('f2000000-0000-4000-8000-000000000001','bug','goal',4,'  Fixture issue  ');
 retry:=public.submit_feedback('f2000000-0000-4000-8000-000000000001','bug','goal',4,'Fixture issue');
 if rid is null or retry is distinct from rid then raise exception 'Retry did not preserve receipt'; end if;
 perform set_config('test.feedback.id',rid::text,true);
 begin perform public.submit_feedback(gen_random_uuid(),'bug','goal',6,'Bad rating'); raise exception 'Invalid rating accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.submit_feedback(gen_random_uuid(),'bug','/goals/123?token=private',null,'Bad page'); raise exception 'Unapproved page accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.submit_feedback(gen_random_uuid(),'unknown','goal',null,'Bad category'); raise exception 'Bad category accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.submit_feedback(gen_random_uuid(),'bug','goal',null,'  '); raise exception 'Empty feedback accepted'; exception when invalid_parameter_value then null; end;
 begin perform public.submit_feedback(gen_random_uuid(),'bug','goal',null,repeat('x',2001)); raise exception 'Oversize feedback accepted'; exception when invalid_parameter_value then null; end;
 for i in 1..4 loop perform public.submit_feedback(gen_random_uuid(),'general','dashboard',null,'Fixture review '||i); end loop;
 begin perform public.submit_feedback(gen_random_uuid(),'bug','goal',null,'Excessive submission'); raise exception 'Rate limit not enforced' using errcode='22000'; exception when raise_exception then if SQLERRM <> 'Feedback limit reached' then raise; end if; end;
 if public.submit_feedback('f2000000-0000-4000-8000-000000000001','bug','goal',4,'Fixture issue') is distinct from rid then raise exception 'Rate limit prevents safe retry'; end if;
 begin perform public.admin_feedback_summary(); raise exception 'Non-admin summary exposed'; exception when insufficient_privilege then null; end;
 begin perform public.admin_feedback_list('all','all',0); raise exception 'Non-admin inbox exposed'; exception when insufficient_privilege then null; end;
 begin perform public.admin_feedback_status(rid,'resolved'); raise exception 'Non-admin status change accepted'; exception when insufficient_privilege then null; end;
 begin perform 1 from resolute_private.user_feedback; raise exception 'Private table readable'; exception when insufficient_privilege then null; end;
 begin insert into resolute_private.user_feedback(user_id,request_id,category,affected_page,message,status) values(auth.uid(),gen_random_uuid(),'bug','goal','Forged','resolved'); raise exception 'Direct insertion accepted'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','f1000000-0000-4000-8000-000000000002',true);
do $$ begin
 if public.submit_feedback('f2000000-0000-4000-8000-000000000001','feature','circles',5,'Fixture feature')=current_setting('test.feedback.id')::uuid then raise exception 'Cross-user receipt leaked'; end if;
 begin perform public.admin_feedback_summary(); raise exception 'User metadata escalated privileges'; exception when insufficient_privilege then null; end;
 begin perform public.admin_feedback_status(current_setting('test.feedback.id')::uuid,'resolved'); raise exception 'Another user can change status'; exception when insufficient_privilege then null; end;
end $$;
select set_config('request.jwt.claim.sub','f1000000-0000-4000-8000-000000000003',true);
do $$ declare rid uuid:=current_setting('test.feedback.id')::uuid; entry jsonb; summary jsonb;
begin
 select j into entry from jsonb_array_elements(public.admin_feedback_list('new','bug',0)) j where (j->>'id')::uuid=rid;
 if entry is null or entry->>'user_id'<>'f1000000-0000-4000-8000-000000000001' or entry->>'message'<>'Fixture issue'
    or entry->>'display_name'<>'Feedback fixture user' or entry->>'rating'<>'4' or entry->>'affected_page'<>'goal'
    or entry->>'created_at' is null or entry ? 'email' or entry ? 'request_id'
 then raise exception 'Incorrect inbox result'; end if;
 summary:=public.admin_feedback_summary();
 if (summary->>'new')::integer<6 or (summary->>'rating_count')::integer<2 or (summary->>'average_rating')::numeric not between 1 and 5 then raise exception 'Incorrect summary'; end if;
 begin perform public.admin_feedback_status(rid,'deleted'); raise exception 'Invalid status accepted'; exception when invalid_parameter_value then null; end;
 perform public.admin_feedback_status(rid,'in_progress');
 if not exists(select 1 from jsonb_array_elements(public.admin_feedback_list('in_progress','bug',0)) j where (j->>'id')::uuid=rid and j->>'reviewed_at' is not null) then raise exception 'Review state not persisted'; end if;
 perform public.admin_feedback_status(rid,'resolved');
 if not exists(select 1 from jsonb_array_elements(public.admin_feedback_list('resolved','bug',0)) j where (j->>'id')::uuid=rid) then raise exception 'Resolved item missing'; end if;
 if exists(select 1 from jsonb_array_elements(public.admin_feedback_list('new','bug',0)) j where (j->>'id')::uuid=rid) then raise exception 'Resolved item remains in new'; end if;
 begin perform 1 from resolute_private.user_feedback; raise exception 'App admin direct access'; exception when insufficient_privilege then null; end;
 perform public.admin_set_suspension('f1000000-0000-4000-8000-000000000002',true,'Feedback fixture');
end $$;
select set_config('request.jwt.claim.sub','f1000000-0000-4000-8000-000000000002',true);
do $$ begin
 begin perform public.submit_feedback(gen_random_uuid(),'bug','goal',null,'Suspended'); raise exception 'Suspended user can submit'; exception when insufficient_privilege then null; end;
end $$;
reset role;
set local role anon;
do $$ begin
 begin perform public.submit_feedback(gen_random_uuid(),'bug','goal',null,'Anonymous'); raise exception 'Anonymous feedback accepted'; exception when insufficient_privilege then null; end;
 begin perform public.admin_feedback_list('all','all',0); raise exception 'Anonymous inbox exposed'; exception when insufficient_privilege then null; end;
end $$;
rollback;
