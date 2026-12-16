-- Assertions run after every migration has been replayed. Any failure raises.
\set ON_ERROR_STOP on

-- 1. No client role can touch the tables directly.
do $$
declare r text; t text;
begin
  foreach r in array array['anon','authenticated'] loop
    foreach t in array array['public.big_intelligence_requests','public.big_intelligence_evidence','public.big_intelligence_intake_log'] loop
      if has_table_privilege(r, t, 'select') or has_table_privilege(r, t, 'insert')
         or has_table_privilege(r, t, 'update') or has_table_privilege(r, t, 'delete') then
        raise exception 'role % still has direct access to %', r, t;
      end if;
    end loop;
  end loop;
end $$;

-- 2. Lifecycle functions: server role only.
do $$
declare r text; f text;
begin
  foreach f in array array[
    'public.create_big_intelligence_request(text,text,text,text,text)',
    'public.update_big_intelligence_request_status(uuid,text,text)',
    'public.record_big_intelligence_evidence(uuid,text,jsonb)',
    'public.complete_big_intelligence_request(uuid,text,text,text,jsonb,jsonb,jsonb,text,text,jsonb,text,text)',
    'public.admit_big_intelligence_request(text,integer,integer)'
  ] loop
    foreach r in array array['anon','authenticated'] loop
      if has_function_privilege(r, f, 'execute') then raise exception 'role % can still execute %', r, f; end if;
    end loop;
    if not has_function_privilege('service_role', f, 'execute') then raise exception 'service_role cannot execute %', f; end if;
  end loop;
end $$;

-- 3. Cross-request memory is closed to everyone, the server included.
do $$
declare r text;
begin
  foreach r in array array['anon','authenticated','service_role'] loop
    if has_function_privilege(r, 'public.get_recent_big_intelligence_memory(integer)', 'execute') then
      raise exception 'role % can still read cross-request memory', r;
    end if;
  end loop;
end $$;

-- 4. Hardened functions pin an empty search_path.
do $$
declare f record;
begin
  for f in select p.oid::regprocedure as sig, p.proconfig from pg_proc p join pg_namespace n on n.oid = p.pronamespace
           where n.nspname = 'public' and (p.proname like '%big_intelligence_request%' or p.proname = 'record_big_intelligence_evidence')
  loop
    if f.proconfig is null or not ('search_path=""' = any(f.proconfig)) then
      raise exception '% does not pin search_path to empty (config: %)', f.sig, f.proconfig;
    end if;
  end loop;
end $$;

-- 5. Full lifecycle works for the server role, and a finished request is sealed.
set role service_role;
do $$
declare intake jsonb; v_id uuid; v_nonce text; n integer; ok boolean;
begin
  intake := public.create_big_intelligence_request('Is there demand for iodised salt in Parakou?', 'Benin', null, null, 'test');
  v_id := (intake->>'id')::uuid; v_nonce := intake->>'internal_nonce';
  if not public.update_big_intelligence_request_status(v_id, v_nonce, 'scouting') then raise exception 'status update failed'; end if;
  if public.update_big_intelligence_request_status(v_id, 'wrong-nonce', 'pulsed') then raise exception 'wrong nonce advanced status'; end if;
  n := public.record_big_intelligence_evidence(v_id, v_nonce,
        '[{"source_url":"https://example.org/a","claim":"A claim"},{"source_url":"","claim":"skipped"}]'::jsonb);
  if n <> 1 then raise exception 'expected 1 evidence row, got %', n; end if;
  ok := public.complete_big_intelligence_request(v_id, v_nonce, 'response_ready', 'p', '[]', '[]', '[]', 'a', 'r', '[]', 'low', null);
  if not ok then raise exception 'completion failed'; end if;
  if public.complete_big_intelligence_request(v_id, v_nonce, 'response_ready', 'x', '[]', '[]', '[]', 'x', 'x', '[]', 'high', null) then
    raise exception 'a completed request was rewritten';
  end if;
  begin
    perform public.create_big_intelligence_request('q', repeat('m', 1001));
    raise exception 'oversized market was accepted';
  exception when raise_exception then
    if sqlerrm = 'oversized market was accepted' then raise; end if;
  end;
end $$;

-- 6. Admission control: per-client hourly limit and global daily ceiling.
do $$
declare r jsonb; i integer;
begin
  for i in 1..2 loop
    r := public.admit_big_intelligence_request('client-aaaaaaaaaaaaaaaa', 2, 5);
    if not (r->>'admitted')::boolean then raise exception 'admission % refused early: %', i, r; end if;
  end loop;
  r := public.admit_big_intelligence_request('client-aaaaaaaaaaaaaaaa', 2, 5);
  if (r->>'admitted')::boolean or r->>'reason' <> 'client_hourly_limit' then raise exception 'client limit not enforced: %', r; end if;
  for i in 1..3 loop
    r := public.admit_big_intelligence_request('client-bbbbbbbbbbbbbbb' || i, 2, 5);
  end loop;
  r := public.admit_big_intelligence_request('client-cccccccccccccccc', 2, 5);
  if (r->>'admitted')::boolean or r->>'reason' <> 'global_daily_limit' then raise exception 'global ceiling not enforced: %', r; end if;
end $$;
reset role;

-- 7. A client role really is refused at execution time.
set role anon;
do $$
begin
  begin
    perform public.create_big_intelligence_request('should fail');
    raise exception 'anon was able to create a request';
  exception when insufficient_privilege then null;
  end;
  begin
    perform * from public.get_recent_big_intelligence_memory(5);
    raise exception 'anon was able to read memory';
  exception when insufficient_privilege then null;
  end;
end $$;
reset role;
