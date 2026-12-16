// Exercises the EmpireOps transition route with a fake Supabase client.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { calls } from './helpers/fake-supabase.mjs';
import { createLoop, createPulse, mapEffect, verifyAuditTrail } from '../empireOpsLoop.js';

const { POST } = await import('../app/api/empire-ops/route.js');
const TOKEN = 'k'.repeat(43);

function storedLoop() {
  const loop = createLoop({ signal: 'Salt demand in Parakou', source: 'TEST' });
  createPulse(loop, { observed: 'p', facts: [], unknowns: [], assumptions: [], evidence: [] });
  mapEffect(loop, { effects: ['r'] });
  loop.state.lifecycle = loop.status;
  return { id: 'req-1', empire_ops_loop_id: loop.loop_id, empire_ops_status: loop.status, empire_ops_state: loop.state, empire_ops_events: loop.events };
}

function post(body) {
  return new Request('https://alagbara-intelligence.example/api/empire-ops', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
}

beforeEach(() => {
  calls.length = 0;
  Object.assign(process.env, { SUPABASE_URL: 'https://project.example', SUPABASE_SERVICE_ROLE_KEY: 'service-key' });
});

test('a human decision is appended and written back with the same token', async () => {
  const row = storedLoop();
  globalThis.__fakeRpc = (name) => name === 'read_big_intelligence_empire_ops' ? { data: row, error: null } : { data: true, error: null };
  const res = await POST(post({ request_id: 'req-1', empire_ops_token: TOKEN, transition: 'human_decision', payload: { choice: 'approve', decided_by: 'Admiral' } }));
  assert.equal(res.status, 200);
  const body = await res.json();
  assert.equal(body.status, 'DECISION_APPROVED');
  assert.equal(body.audit.ok, true);
  const write = calls.find(c => c.name === 'write_big_intelligence_empire_ops').args;
  assert.equal(write.p_token, TOKEN);
  assert.equal(write.p_events.length, row.empire_ops_events.length + 1);
  assert.deepEqual(write.p_events.slice(0, row.empire_ops_events.length), row.empire_ops_events, 'existing events untouched');
  assert.equal(verifyAuditTrail({ events: write.p_events }).ok, true);
  assert.equal(calls.find(c => c.type === 'client').key, 'service-key');
});

test('bad input is refused before any database call', async () => {
  globalThis.__fakeRpc = () => { throw new Error('no rpc expected'); };
  assert.equal((await POST(post({ request_id: 'req-1', empire_ops_token: 'short', transition: 'result' }))).status, 400);
  assert.equal((await POST(post({ request_id: 'req-1', empire_ops_token: TOKEN, transition: 'toString' }))).status, 400);
  assert.equal((await POST(post({ empire_ops_token: TOKEN, transition: 'result' }))).status, 400);
  assert.equal(calls.length, 0);
});

test('an unknown request or wrong token returns 404 and writes nothing', async () => {
  globalThis.__fakeRpc = (name) => name === 'read_big_intelligence_empire_ops' ? { data: null, error: { message: 'case not found or invalid EmpireOps token' } } : { data: true, error: null };
  const res = await POST(post({ request_id: 'req-1', empire_ops_token: TOKEN, transition: 'human_decision', payload: {} }));
  assert.equal(res.status, 404);
  assert.ok(!calls.some(c => c.name === 'write_big_intelligence_empire_ops'));
});

test('an out-of-order transition is rejected without writing', async () => {
  const row = storedLoop();
  globalThis.__fakeRpc = (name) => name === 'read_big_intelligence_empire_ops' ? { data: row, error: null } : { data: true, error: null };
  const res = await POST(post({ request_id: 'req-1', empire_ops_token: TOKEN, transition: 'result', payload: { status: 'success' } }));
  assert.equal(res.status, 409);
  assert.ok(!calls.some(c => c.name === 'write_big_intelligence_empire_ops'));
});

test('without the server key the route refuses', async () => {
  delete process.env.SUPABASE_SERVICE_ROLE_KEY;
  const res = await POST(post({ request_id: 'req-1', empire_ops_token: TOKEN, transition: 'human_decision', payload: {} }));
  assert.equal(res.status, 500);
});
