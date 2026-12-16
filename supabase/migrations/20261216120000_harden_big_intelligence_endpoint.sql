-- Harden the BIG intelligence endpoint (forward-only; does not rewrite history).
--
-- 1. Request lifecycle functions become server-only (service_role). Before this
--    migration anyone holding the public anon key could create, advance, add
--    evidence to and complete requests directly.
-- 2. The cross-request memory function is closed to every client role. It
--    returned other people's questions, markets and recommendations with no
--    owner filter, and the endpoint fed them into each new answer.
-- 3. A database-backed admission check gives a per-client hourly limit and a
--    global daily ceiling, so a public form cannot run up unbounded model and
--    web-search spend.
-- 4. Functions pin search_path to '' and use schema-qualified names.


-- Tables: no direct client access, server role only.
revoke all on table public.big_intelligence_requests from public, anon, authenticated;
revoke all on table public.big_intelligence_evidence from public, anon, authenticated;
grant all on table public.big_intelligence_requests to service_role;
grant all on table public.big_intelligence_evidence to service_role;

create or replace function public.create_big_intelligence_request(
  p_question text,
  p_market text default null,
  p_decision text default null,
  p_useful text default null,
  p_source text default 'big-consulting-ui'
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_id uuid;
  v_nonce text := gen_random_uuid()::text;
begin
  if p_question is null or char_length(trim(p_question)) < 1 or char_length(trim(p_question)) > 4000 then
    raise exception 'question must be between 1 and 4000 characters';
  end if;
  if char_length(coalesce(p_market, '')) > 1000 or char_length(coalesce(p_decision, '')) > 1000
     or char_length(coalesce(p_useful, '')) > 1000 then
    raise exception 'market, decision and useful must each be at most 1000 characters';
  end if;

  insert into public.big_intelligence_requests(question, market, decision, useful, source, metadata)
  values (
    trim(p_question),
    nullif(trim(p_market), ''),
    nullif(trim(p_decision), ''),
    nullif(trim(p_useful), ''),
    coalesce(nullif(trim(p_source), ''), 'big-consulting-ui'),
    jsonb_build_object('internal_nonce', v_nonce)
  )
  returning id into v_id;

  return jsonb_build_object('id', v_id, 'internal_nonce', v_nonce);
end;
$function$;

create or replace function public.update_big_intelligence_request_status(
  p_id uuid, p_nonce text, p_status text
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
begin
  if p_status not in ('received','scouting','pulsed','analyzing','response_ready','engagement_proposed','engaged','completed') then
    raise exception 'invalid intelligence status';
  end if;
  update public.big_intelligence_requests
  set status = p_status
  where id = p_id and metadata->>'internal_nonce' = p_nonce;
  return found;
end;
$function$;

create or replace function public.record_big_intelligence_evidence(
  p_id uuid, p_nonce text, p_evidence jsonb
)
returns integer
language plpgsql
security definer
set search_path to ''
as $function$
declare
  inserted_count integer := 0;
  item jsonb;
  source_url_value text;
  claim_value text;
begin
  if not exists (
    select 1 from public.big_intelligence_requests
    where id = p_id and metadata->>'internal_nonce' = p_nonce
  ) then
    raise exception 'invalid request authorization';
  end if;
  if jsonb_typeof(p_evidence) <> 'array' then raise exception 'evidence must be an array'; end if;

  for item in select value from jsonb_array_elements(p_evidence) loop
    source_url_value := nullif(trim(item->>'source_url'), '');
    claim_value := nullif(trim(item->>'claim'), '');
    if source_url_value is null or claim_value is null then continue; end if;

    insert into public.big_intelligence_evidence(
      request_id, source_url, source_title, source_domain, source_type,
      published_at, claim, excerpt, reliability, evidence_status, metadata
    ) values (
      p_id, source_url_value, nullif(item->>'source_title',''),
      nullif(item->>'source_domain',''), coalesce(nullif(item->>'source_type',''),'web'),
      case when nullif(item->>'published_at','') is null then null else (item->>'published_at')::timestamptz end,
      claim_value, nullif(item->>'excerpt',''), coalesce(nullif(item->>'reliability',''),'unrated'),
      coalesce(nullif(item->>'evidence_status',''),'observed'), coalesce(item->'metadata','{}'::jsonb)
    );
    inserted_count := inserted_count + 1;
  end loop;
  return inserted_count;
end;
$function$;

-- Keeps the live behaviour of clearing the nonce on completion, so a finished
-- request cannot be rewritten.
create or replace function public.complete_big_intelligence_request(
  p_id uuid, p_nonce text, p_status text, p_pulse text, p_facts jsonb,
  p_unknowns jsonb, p_assumptions jsonb, p_analysis text, p_recommendation text,
  p_risks jsonb, p_confidence text, p_outcome text default null
)
returns boolean
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_updated integer;
begin
  update public.big_intelligence_requests
  set status = p_status, pulse = p_pulse, facts = p_facts, unknowns = p_unknowns,
      assumptions = p_assumptions, analysis = p_analysis, recommendation = p_recommendation,
      risks = p_risks, confidence = p_confidence, outcome = p_outcome,
      metadata = coalesce(metadata, '{}'::jsonb) - 'internal_nonce'
  where id = p_id and metadata->>'internal_nonce' = p_nonce;
  get diagnostics v_updated = row_count;
  return v_updated = 1;
end;
$function$;

-- Admission control. One row per admitted request; the client is identified
-- only by a salted hash computed by the server (never a raw IP).
create table if not exists public.big_intelligence_intake_log (
  id bigint generated always as identity primary key,
  client_hash text not null check (char_length(client_hash) between 16 and 128),
  created_at timestamptz not null default now()
);
create index if not exists idx_big_intelligence_intake_log_client
  on public.big_intelligence_intake_log(client_hash, created_at desc);
create index if not exists idx_big_intelligence_intake_log_created
  on public.big_intelligence_intake_log(created_at desc);
alter table public.big_intelligence_intake_log enable row level security;
revoke all on table public.big_intelligence_intake_log from public, anon, authenticated;
grant all on table public.big_intelligence_intake_log to service_role;

create or replace function public.admit_big_intelligence_request(
  p_client_hash text,
  p_per_client_per_hour integer default 3,
  p_global_per_day integer default 50
)
returns jsonb
language plpgsql
security definer
set search_path to ''
as $function$
declare
  v_client_count integer;
  v_global_count integer;
begin
  if p_client_hash is null or char_length(p_client_hash) not between 16 and 128 then
    raise exception 'a server-computed client hash is required';
  end if;
  if p_per_client_per_hour < 1 or p_global_per_day < 1 then
    raise exception 'limits must be positive';
  end if;

  -- Serialise admissions so two concurrent requests cannot both pass the last slot.
  perform pg_advisory_xact_lock(hashtext('big_intelligence_admission'));

  select count(*) into v_global_count
  from public.big_intelligence_intake_log
  where created_at > now() - interval '24 hours';
  if v_global_count >= p_global_per_day then
    return jsonb_build_object('admitted', false, 'reason', 'global_daily_limit');
  end if;

  select count(*) into v_client_count
  from public.big_intelligence_intake_log
  where client_hash = p_client_hash and created_at > now() - interval '1 hour';
  if v_client_count >= p_per_client_per_hour then
    return jsonb_build_object('admitted', false, 'reason', 'client_hourly_limit');
  end if;

  insert into public.big_intelligence_intake_log(client_hash) values (p_client_hash);
  return jsonb_build_object('admitted', true);
end;
$function$;

-- Execution rights: server role only. Supabase grants new functions to anon
-- and authenticated by default, so every revoke below is explicit.
revoke all on function public.create_big_intelligence_request(text,text,text,text,text) from public, anon, authenticated;
revoke all on function public.update_big_intelligence_request_status(uuid,text,text) from public, anon, authenticated;
revoke all on function public.record_big_intelligence_evidence(uuid,text,jsonb) from public, anon, authenticated;
revoke all on function public.complete_big_intelligence_request(uuid,text,text,text,jsonb,jsonb,jsonb,text,text,jsonb,text,text) from public, anon, authenticated;
revoke all on function public.admit_big_intelligence_request(text,integer,integer) from public, anon, authenticated;

grant execute on function public.create_big_intelligence_request(text,text,text,text,text) to service_role;
grant execute on function public.update_big_intelligence_request_status(uuid,text,text) to service_role;
grant execute on function public.record_big_intelligence_evidence(uuid,text,jsonb) to service_role;
grant execute on function public.complete_big_intelligence_request(uuid,text,text,text,jsonb,jsonb,jsonb,text,text,jsonb,text,text) to service_role;
grant execute on function public.admit_big_intelligence_request(text,integer,integer) to service_role;

-- Cross-request memory: closed to every role until an owner/tenant boundary exists.
revoke all on function public.get_recent_big_intelligence_memory(integer) from public, anon, authenticated, service_role;

-- EmpireOps functions exist on the live project but are not in its migration
-- ledger, so they may be absent on a clean replay. Close them where present.
do $$
begin
  if to_regprocedure('public.read_big_intelligence_empire_ops(uuid,text)') is not null then
    execute 'revoke all on function public.read_big_intelligence_empire_ops(uuid,text) from public, anon, authenticated';
    execute 'grant execute on function public.read_big_intelligence_empire_ops(uuid,text) to service_role';
  end if;
  if to_regprocedure('public.write_big_intelligence_empire_ops(uuid,text,uuid,text,jsonb,jsonb)') is not null then
    execute 'revoke all on function public.write_big_intelligence_empire_ops(uuid,text,uuid,text,jsonb,jsonb) from public, anon, authenticated';
    execute 'grant execute on function public.write_big_intelligence_empire_ops(uuid,text,uuid,text,jsonb,jsonb) to service_role';
  end if;
end $$;

