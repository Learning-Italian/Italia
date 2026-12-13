-- ITALIA 2.0 candidate MU33–35. Apply first to an isolated Supabase test project.
-- No service_role key or user data in the repository. No production deployment.
begin;
create table public.italia_memberships (
  user_id uuid primary key references auth.users(id) on delete cascade,
  status text not null default 'pending' check(status in ('pending','active','suspended')),
  role text not null default 'learner' check(role in ('learner','admin')),
  updated_at timestamptz not null default now()
);
create table public.italia_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text check(char_length(display_name)<=80),
  created_at timestamptz not null default now()
);
create table public.italia_progress (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null check(revision >= 1 and revision <= 9007199254740991),
  envelope jsonb not null,
  updated_at timestamptz not null default now(),
  constraint italia_envelope_size check(octet_length(envelope::text)<=2000000)
);
alter table public.italia_memberships enable row level security;
alter table public.italia_profiles enable row level security;
alter table public.italia_progress enable row level security;
revoke all on public.italia_memberships, public.italia_profiles, public.italia_progress from public, anon, authenticated;
grant select on public.italia_memberships, public.italia_profiles, public.italia_progress to authenticated;
-- Auth identity guard used for reads as well as writes; the browser cannot execute arbitrary SQL.
create schema italia_private;
revoke all on schema italia_private from public, anon, authenticated;
grant usage on schema italia_private to authenticated;
create function italia_private.verified_identity() returns boolean
language sql stable security definer set search_path = '' as $$
 select exists(select 1 from auth.users u where u.id=auth.uid()
 and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false));
$$;
revoke all on function italia_private.verified_identity() from public, anon, authenticated;
grant execute on function italia_private.verified_identity() to authenticated;
create policy italia_own_membership on public.italia_memberships for select to authenticated
using ((select italia_private.verified_identity()) and user_id = (select auth.uid()));
create policy italia_own_profile on public.italia_profiles for select to authenticated
using ((select italia_private.verified_identity()) and user_id = (select auth.uid()) and exists (
 select 1 from public.italia_memberships m where m.user_id = (select auth.uid()) and m.status='active'));
create policy italia_own_progress on public.italia_progress for select to authenticated
using ((select italia_private.verified_identity()) and user_id = (select auth.uid()) and exists (
 select 1 from public.italia_memberships m where m.user_id = (select auth.uid()) and m.status='active'));

-- Require a verified, non-anonymous active identity. No auto-approval or auto-promotion.
-- Row lock serializes changes with suspension and concurrent requests for the same identity.
create function public.italia_write_progress(expected_revision bigint, payload jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
 uid uuid := auth.uid();
 actual_revision bigint;
 next_revision bigint;
 member_status text;
 stamp timestamptz;
begin
 if uid is null or not exists(select 1 from auth.users u where u.id=uid
 and u.email_confirmed_at is not null and not coalesce(u.is_anonymous,false)) then
   raise exception 'ITALIA_AUTH_REQUIRED' using errcode='42501';
 end if;
 select status into member_status from public.italia_memberships where user_id=uid for update;
 if member_status is distinct from 'active' then
   raise exception 'ITALIA_ACCESS_DENIED' using errcode='42501';
 end if;
 if expected_revision is null or expected_revision<0 or expected_revision>=9007199254740991
 or payload is null or jsonb_typeof(payload) is distinct from 'object'
 or payload->>'app' is distinct from 'ITALIA-MU'
 or payload->>'version' is distinct from '1'
 or jsonb_typeof(payload->'progress') is distinct from 'object'
 or (payload - array['app','version','progress']) <> '{}'::jsonb
 or octet_length(payload::text)>2000000 then
   raise exception 'ITALIA_INVALID_ENVELOPE' using errcode='22023';
 end if;
 -- Envelope guard only. Full pedagogical schema validation and minimisation remain a release gate.
 select revision into actual_revision from public.italia_progress where user_id=uid;
 actual_revision := coalesce(actual_revision,0);
 if actual_revision<>expected_revision then
   return jsonb_build_object('status','conflict','revision',actual_revision);
 end if;
 next_revision := actual_revision+1;
 stamp := clock_timestamp();
 insert into public.italia_progress(user_id,revision,envelope,updated_at)
 values(uid,next_revision,payload,stamp)
 on conflict(user_id) do update set revision=excluded.revision,envelope=excluded.envelope,updated_at=excluded.updated_at;
 return jsonb_build_object('status','ok','revision',next_revision,'updated_at',stamp);
end;
$$;
revoke all on function public.italia_write_progress(bigint,jsonb) from public, anon, authenticated;
grant execute on function public.italia_write_progress(bigint,jsonb) to authenticated;

-- Create memberships manually via trusted project administration after verified invitations.
-- No administrative browser RPC in this candidate; MFA and audit log must be implemented first.
commit;
