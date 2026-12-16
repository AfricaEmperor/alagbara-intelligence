// Static contract: every database function the route calls is defined in a
// migration, and the latest grant for each lifecycle function excludes anon.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';

const route = readFileSync(new URL('../app/api/intelligence-request/route.js', import.meta.url), 'utf8');
const dir = new URL('../supabase/migrations/', import.meta.url);
const files = readdirSync(dir).filter(f => f.endsWith('.sql')).sort();
const sql = files.map(f => readFileSync(new URL(f, dir), 'utf8')).join('\n');

test('migrations are timestamp-ordered with unique versions', () => {
  const versions = files.map(f => f.split('_')[0]);
  assert.equal(new Set(versions).size, versions.length);
  for (const v of versions) assert.match(v, /^\d{14}$/);
});

test('every rpc the route calls is defined by a migration', () => {
  const names = [...route.matchAll(/\.rpc\('([a-z_]+)'/g)].map(m => m[1]);
  assert.ok(names.length >= 5);
  for (const name of new Set(names)) {
    assert.match(sql, new RegExp('create or replace function public\\.' + name + '\\b'), name + ' has no migration');
  }
});

test('the route never reads tables directly or uses the public key', () => {
  assert.doesNotMatch(route, /\.from\(/);
  assert.doesNotMatch(route, /SUPABASE_ANON_KEY|PUBLISHABLE_KEY/);
  assert.doesNotMatch(route, /get_recent_big_intelligence_memory/);
});

test('the final grant or revoke for each lifecycle function leaves client roles out', () => {
  for (const fn of ['create_big_intelligence_request', 'update_big_intelligence_request_status', 'record_big_intelligence_evidence', 'complete_big_intelligence_request', 'admit_big_intelligence_request', 'get_recent_big_intelligence_memory']) {
    const stmts = [...sql.matchAll(new RegExp('(grant execute|revoke all) on function public\\.' + fn + '\\([^)]*\\) (?:to|from) ([^;]+);', 'g'))];
    const revokedFromClients = stmts.filter(m => m[1] === 'revoke all' && /\banon\b/.test(m[2]) && /\bauthenticated\b/.test(m[2]));
    assert.ok(revokedFromClients.length, fn + ' is never revoked from client roles');
    const lastRevoke = stmts.lastIndexOf(revokedFromClients.at(-1));
    for (const later of stmts.slice(lastRevoke + 1)) {
      assert.doesNotMatch(later[2], /\banon\b|\bauthenticated\b/, fn + ' is granted to a client role again: ' + later[0]);
    }
  }
});
