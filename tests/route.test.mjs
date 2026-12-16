// Exercises the real route with a fake Supabase client and a fake fetch.
// Run with: node --import ./tests/helpers/register.mjs --test tests/
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { calls } from './helpers/fake-supabase.mjs';

const { POST } = await import('../app/api/intelligence-request/route.js');

const SOURCE = 'https://www.example.gov/salt-report';
const ANALYSIS = { pulse: 'p\nFR: p', facts: ['f\nFR: f'], unknowns: [], assumptions: [], analysis: 'a\nFR: a', recommendation: 'r\nFR: r', risks: [], confidence: 'low' };

function post(body, ip = '203.0.113.7') {
  return new Request('https://alagbara-intelligence.example/api/intelligence-request', {
    method: 'POST', headers: { 'Content-Type': 'application/json', 'x-forwarded-for': ip }, body: typeof body === 'string' ? body : JSON.stringify(body)
  });
}

function fakeOpenAI() {
  const seen = [];
  globalThis.fetch = async (url, init) => {
    const body = JSON.parse(init.body);
    seen.push(body);
    const isScout = Array.isArray(body.tools);
    const output = isScout
      ? [{ type: 'web_search_call', action: { sources: [{ url: SOURCE }] } }, { type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ evidence: [{ source_url: SOURCE, claim: 'Salt imports rose' }, { source_url: 'https://invented.example', claim: 'made up' }], unknowns: [] }) }] }]
      : [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify(ANALYSIS) }] }];
    return new Response(JSON.stringify({ output }), { status: 200, headers: { 'Content-Type': 'application/json' } });
  };
  return seen;
}

function happyRpc(overrides = {}) {
  globalThis.__fakeRpc = (name, args) => {
    if (overrides[name]) return overrides[name](args);
    switch (name) {
      case 'admit_big_intelligence_request': return { data: { admitted: true }, error: null };
      case 'create_big_intelligence_request': return { data: { id: 'req-1', internal_nonce: 'nonce-1' }, error: null };
      case 'update_big_intelligence_request_status': return { data: true, error: null };
      case 'record_big_intelligence_evidence': return { data: args.p_evidence.length, error: null };
      case 'complete_big_intelligence_request': return { data: true, error: null };
      case 'write_big_intelligence_empire_ops': return { data: true, error: null };
      default: return { data: null, error: { message: 'unexpected rpc ' + name } };
    }
  };
}

beforeEach(() => {
  calls.length = 0;
  Object.assign(process.env, { SUPABASE_URL: 'https://project.example', SUPABASE_SERVICE_ROLE_KEY: 'service-key', OPENAI_API_KEY: 'openai-key', RATE_LIMIT_SALT: 'salt' });
  delete process.env.SUPABASE_ANON_KEY;
  delete process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
});

test('a valid request runs the whole lifecycle with the server key only', async () => {
  happyRpc();
  const sent = fakeOpenAI();
  const res = await POST(post({ question: 'Is salt demand rising in Parakou?' }));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'response_ready');
  assert.equal(body.scout.evidence_count, 1, 'invented source is dropped');

  const client = calls.find(c => c.type === 'client');
  assert.equal(client.key, 'service-key');
  const rpcs = calls.filter(c => c.type === 'rpc').map(c => c.name);
  assert.deepEqual(rpcs, ['admit_big_intelligence_request', 'create_big_intelligence_request', 'update_big_intelligence_request_status', 'record_big_intelligence_evidence', 'update_big_intelligence_request_status', 'update_big_intelligence_request_status', 'complete_big_intelligence_request', 'write_big_intelligence_empire_ops']);
  assert.equal(typeof body.ail, 'object', 'AIL envelope returned');
  assert.ok(body.ail);
  const write = calls.find(c => c.name === 'write_big_intelligence_empire_ops').args;
  assert.equal(write.p_token, body.empire_ops.token);
  assert.notEqual(write.p_token, 'nonce-1', 'EmpireOps token is not the request nonce');
  assert.ok(write.p_token.length >= 32);
  assert.equal(body.empire_ops.status, 'EFFECT_MAPPED');
  assert.equal(write.p_events.length, 3);
  assert.ok(!rpcs.includes('get_recent_big_intelligence_memory'), 'no cross-client memory read');
  const anaInput = JSON.parse(sent[1].input[1].content[0].text);
  assert.equal(anaInput.recent_intelligence_memory, undefined, 'no other clients in the prompt');
});

test('a refused admission returns 429 and stores nothing', async () => {
  happyRpc({ admit_big_intelligence_request: () => ({ data: { admitted: false, reason: 'client_hourly_limit' }, error: null }) });
  let fetched = false; globalThis.fetch = async () => { fetched = true; throw new Error('no model call expected'); };
  const res = await POST(post({ question: 'q' }));
  assert.equal(res.status, 429);
  assert.equal((await res.json()).reason, 'client_hourly_limit');
  assert.deepEqual(calls.filter(c => c.type === 'rpc').map(c => c.name), ['admit_big_intelligence_request']);
  assert.equal(fetched, false);
});

test('without the service key the route refuses, even if the anon key is set', async () => {
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  process.env.SUPABASE_ANON_KEY = 'anon-key';
  happyRpc();
  const res = await POST(post({ question: 'q' }));
  assert.equal(res.status, 500);
  assert.equal(calls.length, 0);
});

test('without a rate-limit salt the route refuses', async () => {
  delete process.env.RATE_LIMIT_SALT;
  happyRpc();
  assert.equal((await POST(post({ question: 'q' }))).status, 500);
});

test('malformed JSON and invalid input return 400 before any database call', async () => {
  happyRpc();
  assert.equal((await POST(post('{not json'))).status, 400);
  assert.equal((await POST(post({ question: '' }))).status, 400);
  assert.equal((await POST(post({ question: 'q', market: 'm'.repeat(1001) }))).status, 400);
  assert.equal(calls.length, 0);
});

test('a failed status update stops the request instead of continuing silently', async () => {
  happyRpc({ update_big_intelligence_request_status: () => ({ data: false, error: null }) });
  let fetched = false; globalThis.fetch = async () => { fetched = true; throw new Error('no model call expected'); };
  const res = await POST(post({ question: 'q' }));
  assert.equal(res.status, 502);
  assert.equal((await res.json()).request_id, 'req-1');
  assert.equal(fetched, false);
});

test('a failed EmpireOps write fails the request, as on the live branch', async () => {
  happyRpc({ write_big_intelligence_empire_ops: () => ({ data: false, error: null }) });
  fakeOpenAI();
  const res = await POST(post({ question: 'q' }));
  assert.equal(res.status, 502);
  assert.match((await res.json()).error, /EmpireOps initialization failed/);
});
