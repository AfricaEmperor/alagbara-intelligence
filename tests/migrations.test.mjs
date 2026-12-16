// Contract between the route and the canonical database. The functions below
// are defined in AfricaEmperor/alagbara,
// supabase/migrations/20261216200414_big_intelligence_canonical.sql and the EmpireOps migration
// after it, where a replay test checks they exist and are executable by service_role only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const CANONICAL_RPCS = [
  'admit_big_intelligence_request',
  'create_big_intelligence_request',
  'update_big_intelligence_request_status',
  'record_big_intelligence_evidence',
  'complete_big_intelligence_request',
  'write_big_intelligence_empire_ops',
  'read_big_intelligence_empire_ops'
];
const route = readFileSync(new URL('../app/api/intelligence-request/route.js', import.meta.url), 'utf8')
  + readFileSync(new URL('../app/api/empire-ops/route.js', import.meta.url), 'utf8');

test('the routes call only functions defined on ALAGBARA Development', () => {
  const names = new Set([...route.matchAll(/\.rpc\('([a-z_]+)'/g)].map(m => m[1]));
  assert.deepEqual([...names].sort(), [...CANONICAL_RPCS].sort());
});

test('the routes never read tables directly, uses the public key, or reads cross-client memory', () => {
  assert.doesNotMatch(route, /\.from\(/);
  assert.doesNotMatch(route, /SUPABASE_ANON_KEY|PUBLISHABLE_KEY|NEXT_PUBLIC_SUPABASE_URL/);
  assert.doesNotMatch(route, /get_recent_big_intelligence_memory/);
});

test('legacy migrations are kept as evidence, not as an applicable migration path', () => {
  assert.equal(existsSync(new URL('../supabase/migrations/', import.meta.url)), false);
  assert.ok(existsSync(new URL('../supabase/legacy/alagbara-intelligence/README.md', import.meta.url)));
});
