import { createClient } from '@supabase/supabase-js';
import { randomBytes } from 'node:crypto';
import { buildAILEnvelope, validateAIL } from '../../../ail/runtime.js';
import { createLoop, createPulse, mapEffect } from '../../../empireOpsLoop.js';
import { normalizeInput, clientHash, corsHeaders, parseScout, parseAnalysis, validatedEvidence, readPositiveInt } from '../../../lib/intelligence.mjs';

const SCOUT_SYSTEM = `You are SCOUT, the evidence-retrieval layer of ALAGBARA. Your job is to observe current external reality, not to analyze or recommend.

Use the web search tool. Search the user's economic question and prioritize primary and authoritative sources: regulators, exchanges, issuers, official disclosures, government sources, and clearly attributable market sources. Prefer recent information when the question is time-sensitive.

Return ONLY raw JSON:
{"observed_at":"ISO-8601 timestamp","evidence":[{"source_url":"URL","source_title":"title","source_domain":"domain","source_type":"official|regulator|exchange|issuer|market|other","published_at":"ISO-8601 or null","claim":"one factual claim directly supported by the source","excerpt":"short supporting excerpt or faithful paraphrase","reliability":"high|medium|low","evidence_status":"observed"}],"unknowns":["material information not established by the searched sources"]}

Rules:
- Do not invent URLs, quotations, dates, figures, or source titles.
- Evidence URLs must be sources actually returned/used by web search.
- Keep claims factual and attributable.
- Do not provide investment advice, recommendations, forecasts, or opinions.
- Preserve contradictions between sources rather than resolving them.
- Return up to 12 high-value evidence items.`;

const ANALYSIS_SYSTEM = `You are ANA, the intelligence reasoning layer of ALAGBARA.

SCOUT has already retrieved external evidence. Reason ONLY from the supplied evidence ledger and clearly labeled request context. Do not pretend to have independently verified anything outside the ledger.

BILINGUAL OUTPUT IS MANDATORY. Every human-readable value must contain BOTH languages in this exact pattern:
English text\nFR: Texte français
For array items, apply the same pattern to every item. English comes first; French is the faithful translation second.

Keep these separate:
OBSERVED — directly supported by evidence.
DERIVED — reasoned from observed evidence.
UNVERIFIED — claims/signals not sufficiently established.
UNKNOWN — missing information that could materially change the conclusion.
CONTRADICTIONS — material conflicts between sources; preserve them.

Then produce:
PULSE — a timestamped normalized snapshot of the case state, grounded in the evidence.
ANALYSIS — concise reasoning from the Pulse/evidence.
RECOMMENDATION — a concrete next step for the requester. Do not present financial, legal, or regulatory certainty where evidence is incomplete.
RISKS — what could invalidate the reasoning or next step.
CONFIDENCE — low, medium, or high based on evidence quality.

Return ONLY raw JSON matching exactly:
{"pulse":"English text\\nFR: Texte français","facts":["English observed fact\\nFR: Fait observé français"],"unknowns":["English unknown\\nFR: Inconnue française"],"assumptions":["English derived/assumption\\nFR: Déduction/hypothèse française"],"analysis":"English analysis\\nFR: Analyse française","recommendation":"English next step\\nFR: Prochaine étape en français","risks":["English risk\\nFR: Risque français"],"confidence":"low|medium|high"}`;

const DEFAULT_MODEL = 'gpt-5.6-sol';

export async function OPTIONS(request) { return new Response(null, { status: 204, headers: corsHeaders(request.headers.get('origin'), process.env.ALLOWED_ORIGINS) }); }

export async function POST(request) {
  const headers = corsHeaders(request.headers.get('origin'), process.env.ALLOWED_ORIGINS);
  let requestId = null; let intake = null;

  let body;
  try { body = await request.json(); } catch (_) { return json({ error: 'request body must be valid JSON / le corps de la requête doit être un JSON valide' }, 400, headers); }
  const input = normalizeInput(body);
  if (!input.ok) return json({ error: input.error }, 400, headers);
  const { question, market, decision, useful } = input.value;

  // Server-only credentials for ALAGBARA Development, the canonical ALAGBARA
  // database. Its intelligence RPCs (AfricaEmperor/alagbara migration
  // 20261216200414) are executable by service_role only, so the public key is
  // not accepted. There is deliberately no fallback to the browser-side URL,
  // which still points the field-observation page at the legacy project.
  const supabaseUrl = process.env.SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!supabaseUrl || !serviceKey) return json({ error: 'Supabase server environment is incomplete / environnement serveur Supabase incomplet' }, 500, headers);
  const openaiKey = process.env.OPENAI_API_KEY;
  if (!openaiKey) return json({ error: 'OpenAI environment is incomplete / environnement OpenAI incomplet' }, 500, headers);
  const salt = process.env.RATE_LIMIT_SALT;
  if (!salt) return json({ error: 'Rate limit environment is incomplete / environnement de limitation incomplet' }, 500, headers);

  const supabase = createClient(supabaseUrl, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  // Admission control runs before anything is stored or any model is called.
  const admission = await supabase.rpc('admit_big_intelligence_request', {
    p_client_hash: clientHash(request.headers, salt),
    p_per_client_per_hour: readPositiveInt(process.env.RATE_LIMIT_PER_CLIENT_PER_HOUR, 3),
    p_global_per_day: readPositiveInt(process.env.RATE_LIMIT_GLOBAL_PER_DAY, 50)
  });
  if (admission.error) return json({ error: 'Could not check request limits / impossible de vérifier les limites', detail: admission.error.message }, 502, headers);
  if (admission.data?.admitted !== true) {
    return json({ error: 'Too many requests, please try again later / trop de demandes, veuillez réessayer plus tard', reason: admission.data?.reason || 'limited' }, 429, { ...headers, 'Retry-After': '3600' });
  }

  try {
    const intakeResult = await supabase.rpc('create_big_intelligence_request', { p_question: question, p_market: market || null, p_decision: decision || null, p_useful: useful || null, p_source: 'big-consulting-ui' });
    intake = intakeResult.data;
    if (intakeResult.error || !intake?.id || !intake?.internal_nonce) return json({ error: 'Could not persist intelligence request / impossible d’enregistrer la demande d’intelligence', detail: intakeResult.error?.message || 'No request id returned' }, 502, headers);
    requestId = intake.id;
    await setStatus(supabase, requestId, intake.internal_nonce, 'scouting');

    const model = process.env.OPENAI_MODEL || DEFAULT_MODEL;
    const requestContext = { id: requestId, question, market: market || null, decision: decision || null, useful: useful || null };
    const scout = await callScout(openaiKey, { request: requestContext }, model);
    const scoutParsed = parseScout(scout.outputText);
    if (!scoutParsed.ok) throw new Error(scoutParsed.reason);

    const evidence = validatedEvidence(scoutParsed.value.evidence, scout.sourceUrls, requestId);
    if (!evidence.length) throw new Error('Scout returned no validated evidence / SCOUT n’a retourné aucune preuve validée');

    const { error: evidenceError } = await supabase.rpc('record_big_intelligence_evidence', { p_id: requestId, p_nonce: intake.internal_nonce, p_evidence: evidence });
    if (evidenceError) throw new Error('Could not persist evidence ledger / impossible d’enregistrer le registre de preuves: ' + evidenceError.message);
    await setStatus(supabase, requestId, intake.internal_nonce, 'pulsed');

    // Cross-request memory is intentionally not read: it held other clients'
    // questions with no owner boundary. Reasoning uses this request's evidence only.
    await setStatus(supabase, requestId, intake.internal_nonce, 'analyzing');
    const raw = await callANA(openaiKey, JSON.stringify({ request: requestContext, evidence_ledger: evidence, scout_unknowns: scoutParsed.value.unknowns || [] }), model);
    const parsed = parseAnalysis(raw); if (!parsed.ok) throw new Error(parsed.reason); const a = parsed.value;

    const ail = buildAILEnvelope({ request: { id: requestId, question, market: market || null, decision: decision || null }, scout: scoutParsed.value, intelligence: a });
    const ailValidation = validateAIL(ail);
    if (!ailValidation.ok) throw new Error('AIL validation failed / validation AIL échouée: ' + ailValidation.errors.join('; '));

    const { data: completed, error: completionError } = await supabase.rpc('complete_big_intelligence_request', { p_id: requestId, p_nonce: intake.internal_nonce, p_status: 'response_ready', p_pulse: a.pulse, p_facts: a.facts, p_unknowns: a.unknowns, p_assumptions: a.assumptions, p_analysis: a.analysis, p_recommendation: a.recommendation, p_risks: a.risks, p_confidence: a.confidence, p_outcome: null });
    if (completionError || completed !== true) throw new Error('Reasoning succeeded but persistence completion failed / le raisonnement a réussi mais la finalisation a échoué: ' + (completionError?.message || 'request could not be updated'));

    // EmpireOps loop. The token is a fresh random capability, returned once to
    // the caller and stored by the database only as a SHA-256 hash. (The legacy
    // branch reused the request nonce and stored it in clear.)
    const loop = createLoop({ signal: question, source: 'ALAGBARA_INTELLIGENCE_RUNTIME', actor: 'SCOUT' });
    createPulse(loop, { observed: a.pulse, facts: a.facts, unknowns: a.unknowns, assumptions: a.assumptions, evidence: evidence.map(item => item.source_url) });
    mapEffect(loop, { effects: [a.recommendation], risks: a.risks, opportunities: [a.recommendation] });
    loop.state.lifecycle = loop.status;
    const empireOpsToken = randomBytes(32).toString('base64url');
    const { data: loopSaved, error: loopError } = await supabase.rpc('write_big_intelligence_empire_ops', { p_id: requestId, p_token: empireOpsToken, p_loop_id: loop.loop_id, p_status: loop.status, p_state: loop.state, p_events: loop.events });
    if (loopError || loopSaved !== true) throw new Error('EmpireOps initialization failed / initialisation EmpireOps échouée: ' + (loopError?.message || 'not authorized'));

    return json({ request_id: requestId, status: 'response_ready', empire_ops: { loop_id: loop.loop_id, status: loop.status, events: loop.events.length, token: empireOpsToken }, scout: { observed_at: scoutParsed.value.observed_at, evidence_count: evidence.length, sources: evidence.map(({ request_id: _id, ...item }) => item) }, intelligence: a, ail }, 200, headers);
  } catch (error) {
    console.error('[intelligence-request]', requestId, error);
    return json({ error: error.message || 'Intelligence processing failed after request persistence / échec du traitement après enregistrement', request_id: requestId }, 502, headers);
  }
}

// Restored: this helper was removed in 330a196 while the route kept calling it,
// so every request threw a ReferenceError right after intake.
async function setStatus(supabase, id, nonce, status) {
  const { data, error } = await supabase.rpc('update_big_intelligence_request_status', { p_id: id, p_nonce: nonce, p_status: status });
  if (error || data !== true) throw new Error('Could not advance intelligence status to ' + status + ' / impossible de faire avancer le statut: ' + (error?.message || 'request not found'));
}

async function callScout(apiKey, userContent, model) {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, input: [{ role: 'system', content: [{ type: 'input_text', text: SCOUT_SYSTEM }] }, { role: 'user', content: [{ type: 'input_text', text: JSON.stringify(userContent) }] }], tools: [{ type: 'web_search', search_context_size: 'high' }], tool_choice: 'required', max_output_tokens: 2600 })
  });
  return parseOpenAIResponse(response, 'SCOUT');
}

async function callANA(apiKey, userContent, model) {
  const response = await fetch('https://api.openai.com/v1/responses', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({ model, input: [{ role: 'system', content: [{ type: 'input_text', text: ANALYSIS_SYSTEM }] }, { role: 'user', content: [{ type: 'input_text', text: userContent }] }], max_output_tokens: 1800 })
  });
  const result = await parseOpenAIResponse(response, 'ANA');
  return result.outputText;
}

async function parseOpenAIResponse(response, stage) {
  if (!response.ok) {
    let detail = 'status ' + response.status;
    try { const data = await response.json(); if (data?.error?.message) detail = data.error.message; } catch (_) {}
    throw new Error(stage + ' OpenAI request failed / requête OpenAI échouée — ' + detail);
  }
  const data = await response.json();
  const outputText = typeof data.output_text === 'string' ? data.output_text : (data.output || []).flatMap(item => item.content || []).filter(part => part.type === 'output_text').map(part => part.text).join('\n');
  const sourceUrls = [];
  for (const item of data.output || []) {
    if (item.type !== 'web_search_call') continue;
    const sources = item.action?.sources || [];
    for (const source of sources) if (typeof source.url === 'string') sourceUrls.push(source.url);
  }
  return { outputText, sourceUrls: [...new Set(sourceUrls)] };
}

function json(body, status, headers) { return new Response(JSON.stringify(body), { status, headers }); }
