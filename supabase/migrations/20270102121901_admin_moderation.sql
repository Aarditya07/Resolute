-- Private app administration, moderation and immediate application suspension.
-- No account is promoted by installing this schema. Provision the verified user
-- UUID as a separate owner-only operation after checking the confirmed identity.
create table resolute_private.admin_accounts (
 user_id uuid primary key references auth.users(id) on delete cascade,
 granted_at timestamptz not null default now()
);
create table resolute_private.account_suspensions (
 user_id uuid primary key references auth.users(id) on delete cascade,
 reason text not null check(char_length(btrim(reason)) between 1 and 500),
 suspended_at timestamptz not null default now(),
 suspended_by uuid references auth.users(id) on delete set null
);
create table resolute_private.comment_reports (
 id uuid primary key default gen_random_uuid(),
 comment_id uuid references public.comments(id) on delete set null,
 reporter_id uuid references auth.users(id) on delete set null,
 author_id uuid references auth.users(id) on delete set null,
 snapshot text not null check(char_length(snapshot) between 1 and 1000),
 reason text not null check(reason in ('spam','harassment','inappropriate','other')),
 status text not null default 'pending' check(status in ('pending','dismissed','hidden','restored')),
 created_at timestamptz not null default now(),
 reviewed_at timestamptz,
 reviewed_by uuid references auth.users(id) on delete set null,
 unique(comment_id,reporter_id)
);
create index moderation_reports_status_idx on resolute_private.comment_reports(status,created_at desc,id);
create index moderation_reports_author_idx on resolute_private.comment_reports(author_id);
create index moderation_reports_reporter_idx on resolute_private.comment_reports(reporter_id);
create table resolute_private.hidden_comments (
 comment_id uuid primary key references public.comments(id) on delete cascade,
 hidden_at timestamptz not null default now(),
 hidden_by uuid references auth.users(id) on delete set null
);
create table resolute_private.admin_audit (
 id uuid primary key default gen_random_uuid(),
 actor_id uuid references auth.users(id) on delete set null,
 target_user_id uuid references auth.users(id) on delete set null,
 report_id uuid references resolute_private.comment_reports(id) on delete set null,
 action text not null check(action in ('suspend','reinstate','dismiss_report','hide_comment','restore_comment')),
 reason text not null default '' check(char_length(reason)<=500),
 created_at timestamptz not null default now()
);
create index moderation_audit_created_idx on resolute_private.admin_audit(created_at desc,id);
create index moderation_audit_actor_idx on resolute_private.admin_audit(actor_id);
create index moderation_audit_target_idx on resolute_private.admin_audit(target_user_id);
create index moderation_audit_report_idx on resolute_private.admin_audit(report_id);
create index suspensions_actor_idx on resolute_private.account_suspensions(suspended_by);
create index reports_reviewer_idx on resolute_private.comment_reports(reviewed_by);
create index hidden_comments_actor_idx on resolute_private.hidden_comments(hidden_by);
create index checkins_activity_idx on public.checkins(created_at,user_id);
do $$ declare t text; begin
 foreach t in array array['admin_accounts','account_suspensions','comment_reports','hidden_comments','admin_audit'] loop
  execute format('alter table resolute_private.%I enable row level security',t);
  execute format('revoke all on table resolute_private.%I from public, anon, authenticated',t);
 end loop;
end $$;

-- Read current authorization from database state, never user-editable claims
-- or a stale admin claim in a JWT. No direct grants to the authority tables.
create function resolute_private.has_app_access() returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from auth.users where id=(select auth.uid()))
 and not exists(select 1 from resolute_private.account_suspensions where user_id=(select auth.uid()))
$$;
create function resolute_private.is_admin() returns boolean
language sql stable security definer set search_path='' as $$
 select resolute_private.has_app_access()
 and exists(select 1 from resolute_private.admin_accounts where user_id=(select auth.uid()))
$$;
create function resolute_private.require_admin() returns void
language plpgsql stable security invoker set search_path='' as $$
begin
 if not resolute_private.is_admin() then
  raise exception 'Administrator access required' using errcode='42501';
 end if;
end $$;
create function public.account_access() returns jsonb
language sql stable security invoker set search_path='' as $$
 select jsonb_build_object('active',resolute_private.has_app_access(),'admin',resolute_private.is_admin())
$$;

-- Restrictive policies are ANDed with every existing ownership/membership
-- policy, so a suspended user cannot use an already-issued JWT to read/write.
do $$ declare t text; begin
 foreach t in array array['profiles','goals','checkins','journal_entries','circles','circle_members','circle_goals','reactions','comments','reminder_settings','nudges','notifications','goal_plans'] loop
  execute format('create policy active_account_required on public.%I as restrictive for all to authenticated using ((select resolute_private.has_app_access())) with check ((select resolute_private.has_app_access()))',t);
 end loop;
end $$;
-- Existing privileged circle helpers must obey the same live suspension check.
create or replace function resolute_private.is_member(cid uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select resolute_private.has_app_access() and exists(select 1 from public.circle_members where circle_id=cid and user_id=(select auth.uid()))
$$;
create or replace function resolute_private.is_owner(cid uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select resolute_private.has_app_access() and exists(select 1 from public.circles where id=cid and owner_id=(select auth.uid()))
$$;
create or replace function resolute_private.can_see_profile(uid uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select resolute_private.has_app_access() and exists(select 1 from public.circle_members a join public.circle_members b using(circle_id) where a.user_id=(select auth.uid()) and b.user_id=uid)
$$;
create or replace function resolute_private.can_see_goal(gid uuid, notes boolean default false) returns boolean
language sql stable security definer set search_path='' as $$
 select resolute_private.has_app_access() and exists(select 1 from public.circle_goals g join public.circle_members m using(circle_id)
 where g.goal_id=gid and m.user_id=(select auth.uid()) and (not notes or g.visibility='full'))
$$;
create or replace function resolute_private.can_interact(cid uuid, check_id uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select resolute_private.has_app_access() and exists(select 1 from public.checkins c join public.circle_goals g on g.goal_id=c.goal_id
 join public.circle_members m on m.circle_id=g.circle_id
 where c.id=check_id and g.circle_id=cid and m.user_id=(select auth.uid()))
$$;
create or replace function resolute_private.can_join_challenge(cid uuid,chid uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select resolute_private.has_app_access() and exists(select 1 from public.circle_goals cg join public.circle_members cm using(circle_id)
 where cg.circle_id=cid and cg.challenge_id=chid and cm.user_id=(select auth.uid()))
$$;
create or replace function resolute_private.join_circle(invite text) returns uuid
language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); cid uuid;
begin
 if not resolute_private.has_app_access() then raise exception 'Account access restricted' using errcode='42501'; end if;
 select id into cid from public.circles where invite_code=upper(btrim(invite));
 if cid is null then raise exception 'Invalid invite code' using errcode='22023'; end if;
 insert into public.circle_members(circle_id,user_id) values(cid,uid) on conflict do nothing;
 return cid;
end $$;

-- Hidden comments are not returned through the normal Data API, but are
-- preserved for reversible moderation. Private goals, plans and journals retain
-- their original RLS; admins receive no extra SELECT policy on those tables.
create function resolute_private.comment_visible(p_comment uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select not exists(select 1 from resolute_private.hidden_comments where comment_id=p_comment)
$$;
create policy visible_comments_required on public.comments as restrictive for select to authenticated
 using(resolute_private.comment_visible(id));

-- Reporting is restricted to another user's comment currently visible to the
-- caller under the same circle membership rules. The snapshot is from the
-- database, never caller-supplied. Repeated reports are idempotent.
create function resolute_private.report_comment(p_comment uuid,p_reason text) returns boolean
language plpgsql security definer set search_path='' as $$
declare c public.comments%rowtype; affected integer;
begin
 if not resolute_private.has_app_access() then raise exception 'Account access restricted' using errcode='42501'; end if;
 if p_reason is null or p_reason not in ('spam','harassment','inappropriate','other') then
  raise exception 'Invalid report reason' using errcode='22023';
 end if;
 select * into c from public.comments where id=p_comment for share;
 if c.id is null or c.user_id=auth.uid() or not resolute_private.can_interact(c.circle_id,c.checkin_id)
    or not resolute_private.comment_visible(c.id) then
  raise exception 'Comment not available for reporting' using errcode='42501';
 end if;
 insert into resolute_private.comment_reports(comment_id,reporter_id,author_id,snapshot,reason)
 values(c.id,auth.uid(),c.user_id,c.body,p_reason)
 on conflict(comment_id,reporter_id) do nothing;
 get diagnostics affected=row_count;
 return affected=1;
end $$;
create function public.report_comment(p_comment uuid,p_reason text) returns boolean
language sql security invoker set search_path='' as $$ select resolute_private.report_comment(p_comment,p_reason) $$;

create function resolute_private.admin_overview() returns jsonb
language plpgsql stable security definer set search_path='' as $$
declare health jsonb := jsonb_build_object('status','unavailable'); job_status jsonb;
begin
 perform resolute_private.require_admin();
 if to_regclass('cron.job') is not null and to_regclass('cron.job_run_details') is not null then
  -- Constant SQL; report only scheduler status/time, not commands or errors.
  execute 'select jsonb_build_object(''status'',case when not j.active then ''disabled'' else coalesce(r.status,''no runs'') end,''last_run'',r.start_time) from cron.job j left join lateral (select status,start_time from cron.job_run_details where jobid=j.jobid order by start_time desc nulls last limit 1) r on true where j.jobname=''resolute-in-app-reminders'' limit 1' into job_status;
  health:=coalesce(job_status,jsonb_build_object('status','not configured'));
 end if;
 return jsonb_build_object(
  'registered_users',(select count(*) from auth.users where not coalesce(is_anonymous,false)),
  'confirmed_users',(select count(*) from auth.users where email_confirmed_at is not null and not coalesce(is_anonymous,false)),
  'active_users_7d',(select count(*) from (
     select id from auth.users where last_sign_in_at>=now()-interval '7 days' and not coalesce(is_anonymous,false)
     union select user_id from public.checkins where created_at>=now()-interval '7 days'
   ) a where not exists(select 1 from resolute_private.account_suspensions s where s.user_id=a.id)),
  'goals',(select count(*) from public.goals),
  'checkins',(select count(*) from public.checkins),
  'circles',(select count(*) from public.circles),
  'pending_reports',(select count(*) from resolute_private.comment_reports where status='pending'),
  'suspended_users',(select count(*) from resolute_private.account_suspensions),
  'reminders',health,'checked_at',now()
 );
end $$;
create function public.admin_overview() returns jsonb
language sql stable security invoker set search_path='' as $$ select resolute_private.admin_overview() $$;

-- Paged, minimal account directory: no emails, journals, goal titles or Auth metadata.
create function resolute_private.admin_users(p_query text default '',p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform resolute_private.require_admin();
 if p_offset is null or p_offset not between 0 and 1000000 or char_length(coalesce(p_query,''))>100 then
  raise exception 'Invalid search' using errcode='22023';
 end if;
 return coalesce((select jsonb_agg(to_jsonb(r)) from (
  select p.id as user_id,p.display_name,p.created_at,u.last_sign_in_at,
   a.user_id is not null as is_admin,s.user_id is not null as suspended,
   s.reason as suspension_reason,s.suspended_at
  from public.profiles p join auth.users u on u.id=p.id
  left join resolute_private.admin_accounts a on a.user_id=p.id
  left join resolute_private.account_suspensions s on s.user_id=p.id
  where p.id::text=coalesce(p_query,'') or strpos(lower(p.display_name),lower(btrim(coalesce(p_query,''))))>0
  order by p.created_at desc,p.id limit 50 offset p_offset
 ) r),'[]'::jsonb);
end $$;
create function public.admin_users(p_query text default '',p_offset integer default 0) returns jsonb
language sql stable security invoker set search_path='' as $$ select resolute_private.admin_users(p_query,p_offset) $$;

create function resolute_private.admin_reports(p_status text default 'pending',p_offset integer default 0) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform resolute_private.require_admin();
 if p_status is null or p_status not in ('pending','dismissed','hidden','restored','all')
  or p_offset is null or p_offset not between 0 and 1000000 then raise exception 'Invalid report filter' using errcode='22023'; end if;
 return coalesce((select jsonb_agg(to_jsonb(r)) from (
  select c.id,c.comment_id,c.author_id,coalesce(p.display_name,'Deleted account') as author_name,
   c.snapshot,c.reason,c.status,c.created_at,c.reviewed_at,h.comment_id is not null as is_hidden,
   a.user_id is not null as author_is_admin
  from resolute_private.comment_reports c
  left join public.profiles p on p.id=c.author_id
  left join resolute_private.hidden_comments h on h.comment_id=c.comment_id
  left join resolute_private.admin_accounts a on a.user_id=c.author_id
  where p_status='all' or c.status=p_status
  order by c.created_at desc,c.id limit 50 offset p_offset
 ) r),'[]'::jsonb);
end $$;
create function public.admin_reports(p_status text default 'pending',p_offset integer default 0) returns jsonb
language sql stable security invoker set search_path='' as $$ select resolute_private.admin_reports(p_status,p_offset) $$;

create function resolute_private.admin_set_suspension(p_user uuid,p_suspended boolean,p_reason text) returns void
language plpgsql security definer set search_path='' as $$
begin
 perform resolute_private.require_admin();
 if p_user is null or p_suspended is null or p_reason is null or char_length(btrim(p_reason)) not between 1 and 500 then
  raise exception 'A valid user and reason are required' using errcode='22023';
 end if;
 -- Serialize actions on the same account and never suspend an administrator.
 perform 1 from auth.users where id=p_user for update;
 if not found then raise exception 'Account not found' using errcode='22023'; end if;
 if exists(select 1 from resolute_private.admin_accounts where user_id=p_user) then
  raise exception 'Administrator accounts cannot be suspended' using errcode='42501';
 end if;
 if p_suspended then
  insert into resolute_private.account_suspensions(user_id,reason,suspended_by)
  values(p_user,btrim(p_reason),auth.uid()) on conflict(user_id) do nothing;
 else
  delete from resolute_private.account_suspensions where user_id=p_user;
 end if;
 if found then
  insert into resolute_private.admin_audit(actor_id,target_user_id,action,reason)
  values(auth.uid(),p_user,case when p_suspended then 'suspend' else 'reinstate' end,btrim(p_reason));
 end if;
end $$;
create function public.admin_set_suspension(p_user uuid,p_suspended boolean,p_reason text) returns void
language sql security invoker set search_path='' as $$ select resolute_private.admin_set_suspension(p_user,p_suspended,p_reason) $$;

create function resolute_private.admin_review_report(p_report uuid,p_decision text) returns void
language plpgsql security definer set search_path='' as $$
declare r resolute_private.comment_reports%rowtype; action_name text;
begin
 perform resolute_private.require_admin();
 if p_decision is null or p_decision not in ('dismiss','hide','restore') then raise exception 'Invalid decision' using errcode='22023'; end if;
 select * into r from resolute_private.comment_reports where id=p_report;
 if r.id is null then raise exception 'Report not found' using errcode='22023'; end if;
 -- Lock the source comment first, serializing all moderation of its reports.
 if r.comment_id is not null then perform 1 from public.comments where id=r.comment_id for update; end if;
 select * into r from resolute_private.comment_reports where id=p_report for update;
 if p_decision='dismiss' and r.status='pending' then
  update resolute_private.comment_reports set status='dismissed',reviewed_at=now(),reviewed_by=auth.uid() where id=r.id;
  action_name:='dismiss_report';
 elsif p_decision='hide' and r.status='pending' and r.comment_id is not null then
  insert into resolute_private.hidden_comments(comment_id,hidden_by) values(r.comment_id,auth.uid()) on conflict do nothing;
  update resolute_private.comment_reports set status='hidden',reviewed_at=now(),reviewed_by=auth.uid() where comment_id=r.comment_id and status='pending';
  action_name:='hide_comment';
 elsif p_decision='restore' and r.status='hidden' and r.comment_id is not null then
  delete from resolute_private.hidden_comments where comment_id=r.comment_id;
  if not found then raise exception 'Comment is not hidden' using errcode='22023'; end if;
  update resolute_private.comment_reports set status='restored',reviewed_at=now(),reviewed_by=auth.uid() where comment_id=r.comment_id and status='hidden';
  action_name:='restore_comment';
 else
  raise exception 'Report is no longer actionable' using errcode='22023';
 end if;
 insert into resolute_private.admin_audit(actor_id,target_user_id,report_id,action)
 values(auth.uid(),r.author_id,r.id,action_name);
end $$;
create function public.admin_review_report(p_report uuid,p_decision text) returns void
language sql security invoker set search_path='' as $$ select resolute_private.admin_review_report(p_report,p_decision) $$;

create function resolute_private.admin_activity() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
 perform resolute_private.require_admin();
 return coalesce((select jsonb_agg(to_jsonb(r)) from (
  select a.id,a.action,a.reason,a.created_at,coalesce(p.display_name,'Deleted account') as target_name
  from resolute_private.admin_audit a left join public.profiles p on p.id=a.target_user_id
  order by a.created_at desc,a.id limit 30
 ) r),'[]'::jsonb);
end $$;
create function public.admin_activity() returns jsonb
language sql stable security invoker set search_path='' as $$ select resolute_private.admin_activity() $$;

-- Explicit, least-privilege execution. Public RPC wrappers are SECURITY
-- INVOKER; privileged work is in the private schema and checks auth.uid().
revoke all on function resolute_private.has_app_access(), resolute_private.is_admin(),
 resolute_private.require_admin(), resolute_private.comment_visible(uuid), resolute_private.report_comment(uuid,text),
 resolute_private.admin_overview(), resolute_private.admin_users(text,integer), resolute_private.admin_reports(text,integer),
 resolute_private.admin_set_suspension(uuid,boolean,text), resolute_private.admin_review_report(uuid,text), resolute_private.admin_activity()
 from public,anon,authenticated;
grant execute on function resolute_private.has_app_access(), resolute_private.is_admin(),
 resolute_private.comment_visible(uuid), resolute_private.report_comment(uuid,text),
 resolute_private.admin_overview(), resolute_private.admin_users(text,integer), resolute_private.admin_reports(text,integer),
 resolute_private.admin_set_suspension(uuid,boolean,text), resolute_private.admin_review_report(uuid,text), resolute_private.admin_activity()
 to authenticated;
revoke all on function public.account_access(),public.report_comment(uuid,text),public.admin_overview(),
 public.admin_users(text,integer),public.admin_reports(text,integer),public.admin_set_suspension(uuid,boolean,text),
 public.admin_review_report(uuid,text),public.admin_activity() from public,anon,authenticated;
grant execute on function public.account_access(),public.report_comment(uuid,text),public.admin_overview(),
 public.admin_users(text,integer),public.admin_reports(text,integer),public.admin_set_suspension(uuid,boolean,text),
 public.admin_review_report(uuid,text),public.admin_activity() to authenticated;
