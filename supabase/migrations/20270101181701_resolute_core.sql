-- Resolute: private resolutions, progress, journal, circles and reminder preferences.
-- Supabase Auth remains the single source of identity.
create schema if not exists resolute_private;
revoke all on schema resolute_private from public, anon, authenticated;
grant usage on schema resolute_private to authenticated;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default 'Member' check (char_length(btrim(display_name)) between 1 and 100),
  created_at timestamptz not null default now()
);
create function resolute_private.handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles(id, display_name)
  values (new.id, coalesce(nullif(left(btrim(new.raw_user_meta_data->>'full_name'), 100), ''), 'Member'))
  on conflict (id) do nothing;
  return new;
end;
$$;
revoke all on function resolute_private.handle_new_user() from public, anon, authenticated;
create trigger resolute_profile_created after insert on auth.users
for each row execute function resolute_private.handle_new_user();
insert into public.profiles(id, display_name)
select id, coalesce(nullif(left(btrim(raw_user_meta_data->>'full_name'), 100), ''), 'Member') from auth.users
on conflict (id) do nothing;

create table public.goals (
 id uuid primary key default gen_random_uuid(),
 user_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 title text not null check (char_length(btrim(title)) between 1 and 200),
 category text not null default 'Other' check (category in ('Health','Learning','Money','Habits','Other')),
 frequency text not null default 'daily' check (frequency in ('daily','weekly')),
 target integer not null check (target between 1 and 1000000000),
 unit text not null default 'times' check (char_length(btrim(unit)) between 1 and 50),
 start_date date not null, end_date date not null check (end_date >= start_date),
 remind_at time,
 created_at timestamptz not null default now(),
 unique (id,user_id)
);
create index goals_user_idx on public.goals(user_id,created_at desc);
create table public.checkins (
 id uuid primary key default gen_random_uuid(),
 goal_id uuid not null,
 user_id uuid not null default auth.uid(),
 date date not null,
 value integer not null default 1 check (value between 1 and 1000000000),
 created_at timestamptz not null default now(),
 foreign key (goal_id,user_id) references public.goals(id,user_id) on delete cascade,
 unique(goal_id,date)
);
create index checkins_user_date_idx on public.checkins(user_id,date);
-- Journal entries are separate so an RLS policy can protect their contents.
create table public.journal_entries (
 goal_id uuid not null,
 user_id uuid not null default auth.uid(),
 date date not null,
 note text not null check (char_length(btrim(note)) between 1 and 5000),
 created_at timestamptz not null default now(),
 primary key(goal_id,date),
 foreign key (goal_id,user_id) references public.goals(id,user_id) on delete cascade
);
create index journal_user_idx on public.journal_entries(user_id,date);

create table public.circles (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
 name text not null check (char_length(btrim(name)) between 1 and 100),
 invite_code text not null unique default upper(replace(gen_random_uuid()::text,'-','')),
 created_at timestamptz not null default now()
);
create index circles_owner_idx on public.circles(owner_id);
create table public.circle_members (
 circle_id uuid not null references public.circles(id) on delete cascade,
 user_id uuid not null references public.profiles(id) on delete cascade,
 role text not null default 'member' check (role in ('owner','member')),
 joined_at timestamptz not null default now(),
 primary key(circle_id,user_id)
);
create index circle_members_user_idx on public.circle_members(user_id,circle_id);
create table public.circle_goals (
 circle_id uuid not null,
 goal_id uuid not null,
 user_id uuid not null default auth.uid(),
 visibility text not null default 'progress' check (visibility in ('progress','full')),
 primary key(circle_id,goal_id),
 foreign key(circle_id,user_id) references public.circle_members(circle_id,user_id) on delete cascade,
 foreign key(goal_id,user_id) references public.goals(id,user_id) on delete cascade
);
create index circle_goals_goal_idx on public.circle_goals(goal_id,circle_id);
create index circle_goals_member_idx on public.circle_goals(circle_id,user_id);

create table public.reactions (
 circle_id uuid not null,
 checkin_id uuid not null references public.checkins(id) on delete cascade,
 user_id uuid not null default auth.uid(),
 emoji text not null default '👏' check (emoji in ('👏','🔥','💪','❤️')),
 created_at timestamptz not null default now(),
 primary key(circle_id,checkin_id,user_id,emoji),
 foreign key(circle_id,user_id) references public.circle_members(circle_id,user_id) on delete cascade
);
create index reactions_checkin_idx on public.reactions(checkin_id);
create index reactions_member_idx on public.reactions(circle_id,user_id);
create table public.comments (
 id uuid primary key default gen_random_uuid(),
 circle_id uuid not null,
 checkin_id uuid not null references public.checkins(id) on delete cascade,
 user_id uuid not null default auth.uid(),
 body text not null check (char_length(btrim(body)) between 1 and 1000),
 created_at timestamptz not null default now(),
 foreign key(circle_id,user_id) references public.circle_members(circle_id,user_id) on delete cascade
);
create index comments_checkin_idx on public.comments(circle_id,checkin_id);
create index comments_checkin_fk_idx on public.comments(checkin_id);
create index comments_member_idx on public.comments(circle_id,user_id);

create function resolute_private.valid_timezone(zone text) returns boolean
language sql stable set search_path = '' as $$ select exists(select 1 from pg_catalog.pg_timezone_names where name=zone) $$;
revoke all on function resolute_private.valid_timezone(text) from public, anon, authenticated;
grant execute on function resolute_private.valid_timezone(text) to authenticated;
create table public.reminder_settings (
 user_id uuid primary key default auth.uid() references public.profiles(id) on delete cascade,
 remind_at time not null default '20:00', quiet_from time not null default '22:00', quiet_to time not null default '07:00',
 timezone text not null default 'UTC' check (resolute_private.valid_timezone(timezone)),
 push boolean not null default false, email boolean not null default false, weekly boolean not null default true
);

-- Internal membership checks avoid mutually recursive policies. Each function uses the caller's JWT identity.
create function resolute_private.is_member(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.circle_members where circle_id=cid and user_id=(select auth.uid()))
$$;
create function resolute_private.is_owner(cid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.circles where id=cid and owner_id=(select auth.uid()))
$$;
create function resolute_private.can_see_profile(uid uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.circle_members a join public.circle_members b using(circle_id) where a.user_id=(select auth.uid()) and b.user_id=uid)
$$;
create function resolute_private.can_see_goal(gid uuid, notes boolean default false) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.circle_goals g join public.circle_members m using(circle_id)
 where g.goal_id=gid and m.user_id=(select auth.uid()) and (not notes or g.visibility='full'))
$$;
create function resolute_private.can_interact(cid uuid, check_id uuid) returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from public.checkins c join public.circle_goals g on g.goal_id=c.goal_id
 join public.circle_members m on m.circle_id=g.circle_id
 where c.id=check_id and g.circle_id=cid and m.user_id=(select auth.uid()))
$$;
create function resolute_private.add_circle_owner() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
 insert into public.circle_members(circle_id,user_id,role) values(new.id,new.owner_id,'owner');
 return new;
end;
$$;
create trigger resolute_circle_owner after insert on public.circles for each row execute function resolute_private.add_circle_owner();
create function resolute_private.join_circle(invite text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); cid uuid;
begin
 if uid is null then raise exception 'Sign in first' using errcode='42501'; end if;
 select id into cid from public.circles where invite_code=upper(btrim(invite));
 if cid is null then raise exception 'Invalid invite code' using errcode='22023'; end if;
 insert into public.circle_members(circle_id,user_id) values(cid,uid) on conflict do nothing;
 return cid;
end;
$$;
-- Only a security-invoker wrapper is exposed through PostgREST.
create function public.join_circle(invite text) returns uuid
language sql security invoker set search_path = '' as $$ select resolute_private.join_circle(invite) $$;
revoke all on all functions in schema resolute_private from public, anon, authenticated;
grant execute on function resolute_private.valid_timezone(text), resolute_private.is_member(uuid), resolute_private.is_owner(uuid), resolute_private.can_see_profile(uuid), resolute_private.can_see_goal(uuid,boolean), resolute_private.can_interact(uuid,uuid), resolute_private.join_circle(text) to authenticated;
revoke all on function public.join_circle(text) from public, anon, authenticated;
grant execute on function public.join_circle(text) to authenticated;

-- Atomic goal creation with optional sharing. Both INSERTs use the caller's RLS.
create function public.create_resolution(p_title text, p_category text, p_frequency text, p_target integer, p_unit text,
 p_start date, p_end date, p_remind time, p_circle uuid default null, p_visibility text default 'progress') returns uuid
language plpgsql security invoker set search_path = '' as $$
declare gid uuid;
begin
 insert into public.goals(title,category,frequency,target,unit,start_date,end_date,remind_at)
 values(p_title,p_category,p_frequency,p_target,p_unit,p_start,p_end,p_remind) returning id into gid;
 if p_circle is not null then
  insert into public.circle_goals(circle_id,goal_id,visibility) values(p_circle,gid,p_visibility);
 end if;
 return gid;
end;
$$;
revoke all on function public.create_resolution(text,text,text,integer,text,date,date,time,uuid,text) from public, anon, authenticated;
grant execute on function public.create_resolution(text,text,text,integer,text,date,date,time,uuid,text) to authenticated;

-- Explicit API privileges. Ownership columns and timestamps are immutable to clients.
do $$ declare t text; begin
 foreach t in array array['profiles','goals','checkins','journal_entries','circles','circle_members','circle_goals','reactions','comments','reminder_settings'] loop
  execute format('alter table public.%I enable row level security',t);
  execute format('revoke all on table public.%I from public, anon, authenticated',t);
  execute format('grant select on table public.%I to authenticated',t);
 end loop;
end $$;
grant update(display_name) on public.profiles to authenticated;
grant insert(title,category,frequency,target,unit,start_date,end_date,remind_at), update(title,category,frequency,target,unit,start_date,end_date,remind_at), delete on public.goals to authenticated;
grant insert(goal_id,date,value), update(value), delete on public.checkins to authenticated;
grant insert(goal_id,date,note), update(note), delete on public.journal_entries to authenticated;
grant insert(name), update(name), delete on public.circles to authenticated;
grant delete on public.circle_members to authenticated;
grant insert(circle_id,goal_id,visibility), update(visibility), delete on public.circle_goals to authenticated;
grant insert(circle_id,checkin_id,emoji), delete on public.reactions to authenticated;
grant insert(circle_id,checkin_id,body), update(body), delete on public.comments to authenticated;
grant insert(remind_at,quiet_from,quiet_to,timezone,push,email,weekly), update(remind_at,quiet_from,quiet_to,timezone,push,email,weekly) on public.reminder_settings to authenticated;

create policy profile_read on public.profiles for select to authenticated using(id=(select auth.uid()) or resolute_private.can_see_profile(id));
create policy profile_edit on public.profiles for update to authenticated using(id=(select auth.uid())) with check(id=(select auth.uid()));
create policy goals_read on public.goals for select to authenticated using(user_id=(select auth.uid()) or resolute_private.can_see_goal(id,false));
create policy goals_create on public.goals for insert to authenticated with check(user_id=(select auth.uid()));
create policy goals_edit on public.goals for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy goals_delete on public.goals for delete to authenticated using(user_id=(select auth.uid()));
create policy checkins_read on public.checkins for select to authenticated using(user_id=(select auth.uid()) or resolute_private.can_see_goal(goal_id,false));
create policy checkins_create on public.checkins for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.goals g where g.id=goal_id and g.user_id=(select auth.uid()) and date between g.start_date and g.end_date));
create policy checkins_edit on public.checkins for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy checkins_delete on public.checkins for delete to authenticated using(user_id=(select auth.uid()));
create policy journal_read on public.journal_entries for select to authenticated using(user_id=(select auth.uid()) or resolute_private.can_see_goal(goal_id,true));
create policy journal_create on public.journal_entries for insert to authenticated with check(user_id=(select auth.uid()) and exists(select 1 from public.goals g where g.id=goal_id and g.user_id=(select auth.uid()) and date between g.start_date and g.end_date));
create policy journal_edit on public.journal_entries for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));
create policy journal_delete on public.journal_entries for delete to authenticated using(user_id=(select auth.uid()));
create policy circles_read on public.circles for select to authenticated using(owner_id=(select auth.uid()) or resolute_private.is_member(id));
create policy circles_create on public.circles for insert to authenticated with check(owner_id=(select auth.uid()));
create policy circles_edit on public.circles for update to authenticated using(owner_id=(select auth.uid())) with check(owner_id=(select auth.uid()));
create policy circles_delete on public.circles for delete to authenticated using(owner_id=(select auth.uid()));
create policy members_read on public.circle_members for select to authenticated using(resolute_private.is_member(circle_id));
create policy members_leave on public.circle_members for delete to authenticated using(role='member' and (user_id=(select auth.uid()) or resolute_private.is_owner(circle_id)));
create policy shares_read on public.circle_goals for select to authenticated using(resolute_private.is_member(circle_id));
create policy shares_create on public.circle_goals for insert to authenticated with check(user_id=(select auth.uid()) and resolute_private.is_member(circle_id));
create policy shares_edit on public.circle_goals for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()) and resolute_private.is_member(circle_id));
create policy shares_delete on public.circle_goals for delete to authenticated using(user_id=(select auth.uid()));
create policy reactions_read on public.reactions for select to authenticated using(resolute_private.can_interact(circle_id,checkin_id));
create policy reactions_create on public.reactions for insert to authenticated with check(user_id=(select auth.uid()) and resolute_private.can_interact(circle_id,checkin_id));
create policy reactions_delete on public.reactions for delete to authenticated using(user_id=(select auth.uid()) and resolute_private.can_interact(circle_id,checkin_id));
create policy comments_read on public.comments for select to authenticated using(resolute_private.can_interact(circle_id,checkin_id));
create policy comments_create on public.comments for insert to authenticated with check(user_id=(select auth.uid()) and resolute_private.can_interact(circle_id,checkin_id));
create policy comments_edit on public.comments for update to authenticated using(user_id=(select auth.uid()) and resolute_private.can_interact(circle_id,checkin_id)) with check(user_id=(select auth.uid()) and resolute_private.can_interact(circle_id,checkin_id));
create policy comments_delete on public.comments for delete to authenticated using(user_id=(select auth.uid()) and resolute_private.can_interact(circle_id,checkin_id));
create policy settings_read on public.reminder_settings for select to authenticated using(user_id=(select auth.uid()));
create policy settings_create on public.reminder_settings for insert to authenticated with check(user_id=(select auth.uid()));
create policy settings_edit on public.reminder_settings for update to authenticated using(user_id=(select auth.uid())) with check(user_id=(select auth.uid()));

-- Upserts only change mutable columns, preserving the column-level grants above.
create function public.set_checkin(p_goal uuid,p_date date,p_value integer) returns void
language plpgsql security invoker set search_path = '' as $$
begin
 if p_value=0 then
  delete from public.checkins where goal_id=p_goal and date=p_date and user_id=(select auth.uid());
 else
  insert into public.checkins(goal_id,date,value) values(p_goal,p_date,p_value)
  on conflict(goal_id,date) do update set value=excluded.value;
 end if;
end;
$$;
create function public.save_journal(p_goal uuid,p_date date,p_note text) returns void
language sql security invoker set search_path = '' as $$
 insert into public.journal_entries(goal_id,date,note) values(p_goal,p_date,p_note)
 on conflict(goal_id,date) do update set note=excluded.note
$$;
create function public.save_reminder_settings(p_remind time,p_quiet_from time,p_quiet_to time,p_timezone text,p_push boolean,p_email boolean,p_weekly boolean) returns void
language sql security invoker set search_path = '' as $$
 insert into public.reminder_settings(remind_at,quiet_from,quiet_to,timezone,push,email,weekly)
 values(p_remind,p_quiet_from,p_quiet_to,p_timezone,p_push,p_email,p_weekly)
 on conflict(user_id) do update set remind_at=excluded.remind_at,quiet_from=excluded.quiet_from,quiet_to=excluded.quiet_to,timezone=excluded.timezone,push=excluded.push,email=excluded.email,weekly=excluded.weekly
$$;
revoke all on function public.set_checkin(uuid,date,integer), public.save_journal(uuid,date,text), public.save_reminder_settings(time,time,time,text,boolean,boolean,boolean) from public, anon, authenticated;
grant execute on function public.set_checkin(uuid,date,integer), public.save_journal(uuid,date,text), public.save_reminder_settings(time,time,time,text,boolean,boolean,boolean) to authenticated;
