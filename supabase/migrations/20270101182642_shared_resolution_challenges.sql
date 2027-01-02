-- A shared resolution can serve as a challenge template. Each participant retains their own goal and check-ins.
alter table public.circle_goals add column challenge_id uuid;
update public.circle_goals set challenge_id=goal_id;
alter table public.circle_goals alter column challenge_id set not null;
alter table public.circle_goals add constraint circle_challenge_participant_unique unique(circle_id,challenge_id,user_id);

create function resolute_private.assign_challenge_id() returns trigger
language plpgsql security invoker set search_path='' as $$
begin
 if new.challenge_id is null then new.challenge_id := new.goal_id; end if;
 return new;
end;
$$;
revoke all on function resolute_private.assign_challenge_id() from public,anon,authenticated;
create trigger resolute_assign_challenge before insert on public.circle_goals for each row execute function resolute_private.assign_challenge_id();
create function resolute_private.can_join_challenge(cid uuid,chid uuid) returns boolean
language sql stable security definer set search_path='' as $$
 select exists(select 1 from public.circle_goals cg join public.circle_members cm using(circle_id)
 where cg.circle_id=cid and cg.challenge_id=chid and cm.user_id=(select auth.uid()))
$$;
revoke all on function resolute_private.can_join_challenge(uuid,uuid) from public,anon,authenticated;
grant execute on function resolute_private.can_join_challenge(uuid,uuid) to authenticated;
grant insert(challenge_id) on public.circle_goals to authenticated;
alter policy shares_create on public.circle_goals with check (
 user_id=(select auth.uid()) and resolute_private.is_member(circle_id)
 and (challenge_id=goal_id or resolute_private.can_join_challenge(circle_id,challenge_id))
);

create function public.join_shared_resolution(p_circle uuid,p_goal uuid,p_visibility text default 'progress') returns uuid
language plpgsql security invoker set search_path='' as $$
declare source public.goals%rowtype; chid uuid; gid uuid;
begin
 select challenge_id into chid from public.circle_goals where circle_id=p_circle and goal_id=p_goal;
 if chid is null then raise exception 'Shared resolution not available' using errcode='42501'; end if;
 select goal_id into gid from public.circle_goals where circle_id=p_circle and challenge_id=chid and user_id=(select auth.uid());
 if gid is not null then return gid; end if;
 select * into source from public.goals where id=p_goal;
 if source.id is null then raise exception 'Shared resolution not available' using errcode='42501'; end if;
 insert into public.goals(title,category,frequency,target,unit,start_date,end_date)
 values(source.title,source.category,source.frequency,source.target,source.unit,source.start_date,source.end_date) returning id into gid;
 insert into public.circle_goals(circle_id,goal_id,visibility,challenge_id) values(p_circle,gid,p_visibility,chid);
 return gid;
end;
$$;
revoke all on function public.join_shared_resolution(uuid,uuid,text) from public,anon,authenticated;
grant execute on function public.join_shared_resolution(uuid,uuid,text) to authenticated;
