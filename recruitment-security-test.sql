-- Run only on an isolated Supabase test database after recruitment-security.sql.
-- Transaction rolls back all test data; no external services are called.
begin;
do $$
declare c uuid; role_name text; table_name text;
begin
  if not exists (select 1 from vf_recruitment.controls where singleton and paused and not discovery_enabled and daily_budget_cents=0) then
    raise exception 'Unsafe recruitment defaults';
  end if;
  foreach role_name in array array['anon','authenticated'] loop
    if has_schema_privilege(role_name,'vf_recruitment','USAGE') then
      raise exception 'Client schema access: %', role_name;
    end if;
    foreach table_name in array array['controls','creators','opt_outs','drafts','audit_events'] loop
      if has_table_privilege(role_name,'vf_recruitment.'||table_name,'SELECT,INSERT,UPDATE,DELETE,TRUNCATE,REFERENCES,TRIGGER') then
        raise exception 'Client table access: % %',role_name,table_name;
      end if;
    end loop;
  end loop;
  if (select count(*) from pg_class t join pg_namespace n on n.oid=t.relnamespace where n.nspname='vf_recruitment' and t.relname in ('controls','creators','opt_outs','drafts','audit_events') and t.relrowsecurity) <> 5 then
    raise exception 'Missing row security';
  end if;
  insert into vf_recruitment.creators(platform,platform_account_id,source_url)
    values ('test',gen_random_uuid()::text,'https://example.invalid/test') returning id into c;
  begin
    insert into vf_recruitment.creators(platform,platform_account_id,source_url)
      select platform,platform_account_id,source_url from vf_recruitment.creators where id=c;
    raise exception 'Duplicate accepted';
  exception when unique_violation then null;
  end;
  begin
    update vf_recruitment.controls set daily_budget_cents=-1 where singleton;
    raise exception 'Negative budget accepted';
  exception when check_violation then null;
  end;
  begin
    update vf_recruitment.controls set discovery_enabled=true where singleton;
    raise exception 'Discovery enabled while paused';
  exception when check_violation then null;
  end;
end $$;
rollback;
