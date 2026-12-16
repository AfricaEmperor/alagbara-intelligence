import { createClient } from '@supabase/supabase-js';
import { recordDecision, authorizeAction, recordOutcome, emitNextSignal, resumeLoop, verifyAuditTrail } from '../../../empireOpsLoop.js';
import { corsHeaders } from '../../../lib/intelligence.mjs';

// Advances the EmpireOps loop of one intelligence request. Ported from the
// legacy feat/ail-runtime-v0.2 branch. Differences: ALAGBARA Development with
// a server-only key (no public-key fallback, no hard-coded project), the same
// origin allow-list as the intelligence route, and a token-length check.
// Holding the request's EmpireOps token is the authorization, as before.

const TRANSITIONS = {
  human_decision: recordDecision,
  execution: authorizeAction,
  result: recordOutcome,
  next_signal: emitNextSignal
};

function json(body, status, headers) { return new Response(JSON.stringify(body), { status, headers }); }

export async function OPTIONS(request) { return new Response(null, { status: 204, headers: corsHeaders(request.headers.get('origin'), process.env.ALLOWED_ORIGINS) }); }

export async function POST(request) {
  const headers = corsHeaders(request.headers.get('origin'), process.env.ALLOWED_ORIGINS);
  let body;
  try { body = await request.json(); } catch (_) { return json({ error: 'request body must be valid JSON' }, 400, headers); }
  const id = typeof body?.request_id === 'string' ? body.request_id : '';
  const token = typeof body?.empire_ops_token === 'string' ? body.empire_ops_token : '';
  const transition = body?.transition;
  if (!id || token.length < 32 || token.length > 256) return json({ error: 'request_id and empire_ops_token are required' }, 400, headers);
  const apply = Object.hasOwn(TRANSITIONS, transition) ? TRANSITIONS[transition] : null;
  if (!apply) return json({ error: 'transition must be human_decision, execution, result, or next_signal' }, 400, headers);

  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return json({ error: 'Supabase server environment is incomplete' }, 500, headers);
  const db = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  try {
    const { data: row, error } = await db.rpc('read_big_intelligence_empire_ops', { p_id: id, p_token: token });
    if (error || !row) return json({ error: 'case not found' }, 404, headers);
    if (!Array.isArray(row.empire_ops_events) || !row.empire_ops_events.length) return json({ error: 'case has no EmpireOps loop' }, 409, headers);

    const loop = resumeLoop({ loop_id: row.empire_ops_loop_id, version: '0.1.0', state: row.empire_ops_state || {}, events: row.empire_ops_events });
    apply(loop, body.payload || {});
    loop.state.lifecycle = loop.status;
    const audit = verifyAuditTrail(loop);
    if (!audit.ok) return json({ error: 'audit verification failed', detail: audit.reason }, 500, headers);

    const { data: updated, error: updateError } = await db.rpc('write_big_intelligence_empire_ops', { p_id: id, p_token: token, p_loop_id: loop.loop_id, p_status: loop.status, p_state: loop.state, p_events: loop.events });
    if (updateError || updated !== true) return json({ error: 'could not persist EmpireOps transition', detail: updateError?.message || 'not authorized' }, 502, headers);
    return json({ request_id: id, transition, status: loop.status, loop_id: loop.loop_id, audit }, 200, headers);
  } catch (error) {
    return json({ error: error.message || 'EmpireOps transition failed' }, 409, headers);
  }
}
