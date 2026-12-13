\set ON_ERROR_STOP on
begin;
insert into auth.users(id,email_confirmed_at,is_anonymous) values
 ('00000000-0000-4000-8000-000000000001',now(),false),
 ('00000000-0000-4000-8000-000000000002',now(),false),
 ('00000000-0000-4000-8000-000000000003',null,false),
 ('00000000-0000-4000-8000-000000000004',now(),true);
insert into public.italia_memberships(user_id,status) select id,'active' from auth.users;
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$
declare r jsonb;
begin
 if (select count(*) from public.italia_memberships) <> 1 then raise exception 'FAIL membership isolation'; end if;
 if exists(select 1 from public.italia_progress) then raise exception 'FAIL initial read'; end if;
 r:=public.italia_write_progress(0,'{"app":"ITALIA-MU","version":1,"progress":{"test":"A"}}');
 if r->>'status'<>'ok' or (r->>'revision')::int<>1 then raise exception 'FAIL first write'; end if;
 r:=public.italia_write_progress(0,'{"app":"ITALIA-MU","version":1,"progress":{"test":"stale"}}');
 if r->>'status'<>'conflict' or (r->>'revision')::int<>1 then raise exception 'FAIL CAS conflict'; end if;
 if (select envelope#>>'{progress,test}' from public.italia_progress)<>'A' then raise exception 'FAIL stale overwrite'; end if;
 begin
  perform public.italia_write_progress(1,'{"app":"ITALIA-MU","version":1,"progress":[]}'::jsonb);
  raise exception 'FAIL malformed payload accepted';
 exception when invalid_parameter_value then null;
 end;
 begin
  update public.italia_progress set revision=99;
  raise exception 'FAIL direct write granted';
 exception when insufficient_privilege then null;
 end;
 begin
  update public.italia_memberships set role='admin';
  raise exception 'FAIL promotion granted';
 exception when insufficient_privilege then null;
 end;
 raise notice 'PASS account A, read, CAS, invalid payload, direct writes and promotion';
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000002',true);
do $$
declare r jsonb;
begin
 if exists(select 1 from public.italia_progress) then raise exception 'FAIL cross-account read'; end if;
 r:=public.italia_write_progress(0,'{"app":"ITALIA-MU","version":1,"progress":{"test":"B"}}');
 if r->>'status'<>'ok' then raise exception 'FAIL B write'; end if;
 if (select count(*) from public.italia_progress)<>1 or (select envelope#>>'{progress,test}' from public.italia_progress)<>'B' then raise exception 'FAIL B isolation'; end if;
 raise notice 'PASS account B isolated';
end $$;
reset role;
update public.italia_memberships set status='suspended' where user_id='00000000-0000-4000-8000-000000000001';
set local role authenticated;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000001',true);
do $$ begin
 if exists(select 1 from public.italia_progress) then raise exception 'FAIL suspended read'; end if;
 begin
  perform public.italia_write_progress(1,'{"app":"ITALIA-MU","version":1,"progress":{}}');
  raise exception 'FAIL suspended write';
 exception when insufficient_privilege then null; end;
 raise notice 'PASS suspension with same identity';
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000003',true);
do $$ begin
 if exists(select 1 from public.italia_memberships) then raise exception 'FAIL unverified read'; end if;
 begin
  perform public.italia_write_progress(0,'{"app":"ITALIA-MU","version":1,"progress":{}}');
  raise exception 'FAIL unverified write';
 exception when insufficient_privilege then null; end;
 raise notice 'PASS unverified identity refused';
end $$;
select set_config('request.jwt.claim.sub','00000000-0000-4000-8000-000000000004',true);
do $$ begin
 if exists(select 1 from public.italia_memberships) then raise exception 'FAIL anonymous identity read'; end if;
 begin
  perform public.italia_write_progress(0,'{"app":"ITALIA-MU","version":1,"progress":{}}');
  raise exception 'FAIL anonymous identity write';
 exception when insufficient_privilege then null; end;
 raise notice 'PASS anonymous identity refused';
end $$;
reset role;
set local role anon;
select set_config('request.jwt.claim.sub','',true);
do $$ begin
 begin
  perform public.italia_write_progress(0,'{"app":"ITALIA-MU","version":1,"progress":{}}');
  raise exception 'FAIL anonymous RPC';
 exception when insufficient_privilege then null; end;
 begin
  perform 1 from public.italia_progress;
  raise exception 'FAIL anonymous table';
 exception when insufficient_privilege then null; end;
 raise notice 'PASS anonymous role denied';
end $$;
reset role;
rollback;
