-- Product feedback is deliberately separate from circle comment reports.
-- The submitter is taken from Auth, and the page is an allowlisted label rather
-- than a URL (no query strings, goal identifiers, or browser telemetry).
create table resolute_private.user_feedback (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  request_id uuid not null,
  category text not null check(category in ('bug','feature','design','general')),
  affected_page text not null check(affected_page in ('dashboard','goal','circles','reminders','home','login','other')),
  rating smallint check(rating between 1 and 5),
  message text not null check(char_length(btrim(message)) between 1 and 2000),
  status text not null default 'new' check(status in ('new','in_progress','resolved')),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  unique(user_id,request_id)
);
create index feedback_user_created_idx on resolute_private.user_feedback(user_id,created_at desc);
create index feedback_status_created_idx on resolute_private.user_feedback(status,created_at desc,id);
create index feedback_category_created_idx on resolute_private.user_feedback(category,created_at desc,id);
create index feedback_reviewed_by_idx on resolute_private.user_feedback(reviewed_by);
alter table resolute_private.user_feedback enable row level security;
revoke all on table resolute_private.user_feedback from public,anon,authenticated;

create function resolute_private.submit_feedback(p_request_id uuid,p_category text,p_page text,p_rating integer,p_message text) returns uuid
language plpgsql security definer set search_path='' as $$
declare uid uuid := auth.uid(); feedback_id uuid;
begin
  if not resolute_private.has_app_access() or not exists(
    select 1 from auth.users where id=uid and not coalesce(is_anonymous,false)
  ) then raise exception 'Account access restricted' using errcode='42501'; end if;
  if p_request_id is null or p_category is null or p_category not in ('bug','feature','design','general')
     or p_page is null or p_page not in ('dashboard','goal','circles','reminders','home','login','other')
     or (p_rating is not null and p_rating not between 1 and 5)
     or p_message is null or char_length(btrim(p_message)) not between 1 and 2000
  then raise exception 'Invalid feedback' using errcode='22023'; end if;
  -- Serialize each account's submissions so concurrent requests cannot evade
  -- the rate limit. A retried request returns the existing receipt.
  perform pg_advisory_xact_lock(hashtextextended(uid::text, 473921));
  select id into feedback_id from resolute_private.user_feedback where user_id=uid and request_id=p_request_id;
  if feedback_id is not null then return feedback_id; end if;
  if (select count(*) from resolute_private.user_feedback where user_id=uid and created_at>=now()-interval '1 hour')>=5
  then raise exception 'Feedback limit reached' using errcode='P0001'; end if;
  insert into resolute_private.user_feedback(user_id,request_id,category,affected_page,rating,message)
  values(uid,p_request_id,p_category,p_page,p_rating,btrim(p_message)) returning id into feedback_id;
  return feedback_id;
end $$;
create function public.submit_feedback(p_request_id uuid,p_category text,p_page text,p_rating integer,p_message text) returns uuid
language sql security invoker set search_path='' as $$
 select resolute_private.submit_feedback(p_request_id,p_category,p_page,p_rating,p_message)
$$;

create function resolute_private.admin_feedback_summary() returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform resolute_private.require_admin();
  return (select jsonb_build_object(
    'total',count(*),
    'new',count(*) filter(where status='new'),
    'in_progress',count(*) filter(where status='in_progress'),
    'resolved',count(*) filter(where status='resolved'),
    'rating_count',count(rating),
    'average_rating',round(avg(rating),2)
  ) from resolute_private.user_feedback);
end $$;
create function public.admin_feedback_summary() returns jsonb
language sql stable security invoker set search_path='' as $$ select resolute_private.admin_feedback_summary() $$;

create function resolute_private.admin_feedback_list(p_status text,p_category text,p_offset integer) returns jsonb
language plpgsql stable security definer set search_path='' as $$
begin
  perform resolute_private.require_admin();
  if p_status is null or p_status not in ('new','in_progress','resolved','all')
     or p_category is null or p_category not in ('bug','feature','design','general','all')
     or p_offset is null or p_offset not between 0 and 1000000
  then raise exception 'Invalid filter' using errcode='22023'; end if;
  return coalesce((select jsonb_agg(to_jsonb(r)) from (
    select f.id,f.user_id,coalesce(p.display_name,'Member') as display_name,f.category,f.affected_page,
      f.rating,f.message,f.status,f.created_at,f.reviewed_at
    from resolute_private.user_feedback f left join public.profiles p on p.id=f.user_id
    where (p_status='all' or f.status=p_status) and (p_category='all' or f.category=p_category)
    order by f.created_at desc,f.id limit 50 offset p_offset
  ) r),'[]'::jsonb);
end $$;
create function public.admin_feedback_list(p_status text,p_category text,p_offset integer) returns jsonb
language sql stable security invoker set search_path='' as $$ select resolute_private.admin_feedback_list(p_status,p_category,p_offset) $$;

create function resolute_private.admin_feedback_status(p_id uuid,p_status text) returns void
language plpgsql security definer set search_path='' as $$
begin
  perform resolute_private.require_admin();
  if p_status is null or p_status not in ('new','in_progress','resolved')
  then raise exception 'Invalid status' using errcode='22023'; end if;
  update resolute_private.user_feedback set status=p_status,reviewed_at=now(),reviewed_by=auth.uid() where id=p_id;
  if not found then raise exception 'Feedback not found' using errcode='22023'; end if;
end $$;
create function public.admin_feedback_status(p_id uuid,p_status text) returns void
language sql security invoker set search_path='' as $$ select resolute_private.admin_feedback_status(p_id,p_status) $$;

revoke all on function resolute_private.submit_feedback(uuid,text,text,integer,text),
 resolute_private.admin_feedback_summary(),resolute_private.admin_feedback_list(text,text,integer),
 resolute_private.admin_feedback_status(uuid,text),
 public.submit_feedback(uuid,text,text,integer,text),public.admin_feedback_summary(),
 public.admin_feedback_list(text,text,integer),public.admin_feedback_status(uuid,text)
 from public,anon,authenticated;
grant execute on function resolute_private.submit_feedback(uuid,text,text,integer,text),
 resolute_private.admin_feedback_summary(),resolute_private.admin_feedback_list(text,text,integer),
 resolute_private.admin_feedback_status(uuid,text),
 public.submit_feedback(uuid,text,text,integer,text),public.admin_feedback_summary(),
 public.admin_feedback_list(text,text,integer),public.admin_feedback_status(uuid,text) to authenticated;
