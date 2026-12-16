import { test } from 'node:test';
import assert from 'node:assert/strict';
import { normalizeInput, clientHash, corsHeaders, parseScout, parseAnalysis, validatedEvidence, readPositiveInt } from '../lib/intelligence.mjs';

test('normalizeInput trims and accepts a valid request', () => {
  const r = normalizeInput({ question: '  Salt demand in Parakou?  ', market: ' Benin ' });
  assert.equal(r.ok, true);
  assert.deepEqual(r.value, { question: 'Salt demand in Parakou?', market: 'Benin', decision: '', useful: '' });
});

test('normalizeInput rejects missing, oversized and non-object input', () => {
  assert.equal(normalizeInput({ question: '   ' }).ok, false);
  assert.equal(normalizeInput({ question: 'x'.repeat(4001) }).ok, false);
  assert.equal(normalizeInput({ question: 'ok', useful: 'u'.repeat(1001) }).ok, false);
  assert.equal(normalizeInput(null).ok, false);
  assert.equal(normalizeInput(['question']).ok, false);
});

test('clientHash is salted, stable, and never contains the raw IP', () => {
  const h = new Headers({ 'x-forwarded-for': '203.0.113.7, 10.0.0.1' });
  const a = clientHash(h, 'salt-1');
  assert.equal(a, clientHash(h, 'salt-1'));
  assert.notEqual(a, clientHash(h, 'salt-2'));
  assert.notEqual(a, clientHash(new Headers({ 'x-forwarded-for': '198.51.100.9' }), 'salt-1'));
  assert.match(a, /^[0-9a-f]{64}$/);
  assert.ok(!a.includes('203.0.113.7'));
});

test('corsHeaders stays open when unset and restricts when configured', () => {
  assert.equal(corsHeaders('https://x.example', '')['Access-Control-Allow-Origin'], '*');
  const allowed = corsHeaders('https://big.example', 'https://big.example, https://other.example');
  assert.equal(allowed['Access-Control-Allow-Origin'], 'https://big.example');
  assert.equal(corsHeaders('https://evil.example', 'https://big.example')['Access-Control-Allow-Origin'], undefined);
});

test('parseScout keeps only usable http evidence', () => {
  const r = parseScout('```json\n{"evidence":[{"source_url":"https://a.example","claim":"c"},{"source_url":"ftp://b","claim":"c"},{"claim":"no url"}]}\n```');
  assert.equal(r.ok, true);
  assert.equal(r.value.evidence.length, 1);
  assert.ok(r.value.observed_at);
  assert.equal(parseScout('not json').ok, false);
  assert.equal(parseScout('{"evidence":[]}').ok, false);
});

test('parseAnalysis enforces the response contract', () => {
  const good = { pulse: 'p', facts: [], unknowns: [], assumptions: [], analysis: 'a', recommendation: 'r', risks: [], confidence: 'medium' };
  assert.equal(parseAnalysis(JSON.stringify(good)).ok, true);
  assert.equal(parseAnalysis(JSON.stringify({ ...good, confidence: 'certain' })).ok, false);
  assert.equal(parseAnalysis(JSON.stringify({ ...good, facts: 'x' })).ok, false);
  assert.equal(parseAnalysis(JSON.stringify({ ...good, analysis: ' ' })).ok, false);
});

test('validatedEvidence drops URLs the search tool did not return', () => {
  const out = validatedEvidence([{ source_url: 'https://a', claim: '1' }, { source_url: 'https://made-up', claim: '2' }], ['https://a'], 'req-1');
  assert.deepEqual(out, [{ source_url: 'https://a', claim: '1', request_id: 'req-1' }]);
});

test('readPositiveInt falls back on junk', () => {
  assert.equal(readPositiveInt('7', 3), 7);
  assert.equal(readPositiveInt('0', 3), 3);
  assert.equal(readPositiveInt(undefined, 3), 3);
  assert.equal(readPositiveInt('abc', 3), 3);
});
