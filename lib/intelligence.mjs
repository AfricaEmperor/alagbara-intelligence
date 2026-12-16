// Pure helpers for the BIG intelligence endpoint. No network, no secrets, so
// they can be unit-tested with `node --test`.
import { createHash } from 'node:crypto';

export const LIMITS = { question: 4000, field: 1000 };

export function readPositiveInt(value, fallback) {
  const n = Number.parseInt(value, 10);
  return Number.isFinite(n) && n > 0 ? n : fallback;
}

// Validates and trims the public form input. Returns { ok, value } or { ok:false, error }.
export function normalizeInput(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return { ok: false, error: 'request body must be a JSON object / le corps de la requête doit être un objet JSON' };
  }
  const text = (v) => (typeof v === 'string' ? v.trim() : '');
  const value = { question: text(body.question), market: text(body.market), decision: text(body.decision), useful: text(body.useful) };
  if (!value.question || value.question.length > LIMITS.question) {
    return { ok: false, error: 'question is required and must be 1–4000 characters / la question est obligatoire et doit contenir 1 à 4000 caractères' };
  }
  for (const key of ['market', 'decision', 'useful']) {
    if (value[key].length > LIMITS.field) {
      return { ok: false, error: key + ' must be at most 1000 characters / ' + key + ' doit contenir au plus 1000 caractères' };
    }
  }
  return { ok: true, value };
}

// The client is identified by a salted SHA-256 of its first forwarded IP, so
// no raw address is ever stored. Without a salt the hash is still stable but
// easier to reverse, which is why the salt is a required setting in production.
export function clientHash(headers, salt) {
  const get = (name) => (typeof headers?.get === 'function' ? headers.get(name) : headers?.[name]) || '';
  const forwarded = String(get('x-forwarded-for')).split(',')[0].trim();
  const ip = forwarded || String(get('x-real-ip')).trim() || 'unknown';
  return createHash('sha256').update(String(salt || '') + '|' + ip).digest('hex');
}

// ALLOWED_ORIGINS is a comma-separated list. Unset keeps the previous open
// behaviour ('*') so the existing BIG Consulting site keeps working.
export function corsHeaders(origin, allowedOrigins) {
  const allowed = String(allowedOrigins || '').split(',').map((s) => s.trim()).filter(Boolean);
  const headers = { 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Content-Type': 'application/json' };
  if (!allowed.length) headers['Access-Control-Allow-Origin'] = '*';
  else if (origin && allowed.includes(origin)) { headers['Access-Control-Allow-Origin'] = origin; headers.Vary = 'Origin'; }
  return headers;
}

export function parseScout(text) {
  const clean = String(text || '').replace(/```json|```/g, '').trim();
  try {
    const value = JSON.parse(clean);
    if (!value || typeof value !== 'object' || !Array.isArray(value.evidence)) return { ok: false, reason: 'Scout response was not a valid evidence object / réponse SCOUT invalide' };
    if (typeof value.observed_at !== 'string' || !value.observed_at.trim()) value.observed_at = new Date().toISOString();
    value.unknowns = Array.isArray(value.unknowns) ? value.unknowns : [];
    value.evidence = value.evidence.filter(item => item && typeof item === 'object' && typeof item.source_url === 'string' && typeof item.claim === 'string' && item.source_url.startsWith('http'));
    if (!value.evidence.length) return { ok: false, reason: 'Scout returned no usable evidence / SCOUT n’a retourné aucune preuve exploitable' };
    return { ok: true, value };
  } catch (error) { return { ok: false, reason: 'Scout response was not valid JSON / réponse SCOUT JSON invalide: ' + error.message }; }
}

export function parseAnalysis(text) {
  const clean = String(text || '').replace(/```json|```/g, '').trim();
  try {
    const value = JSON.parse(clean);
    if (!value || typeof value !== 'object' || Array.isArray(value)) return { ok: false, reason: 'model response was not an object / la réponse du modèle n’est pas un objet' };
    for (const field of ['facts', 'unknowns', 'assumptions', 'risks']) if (!Array.isArray(value[field])) return { ok: false, reason: field + ' must be an array / doit être un tableau' };
    for (const field of ['pulse', 'analysis', 'recommendation']) if (typeof value[field] !== 'string' || !value[field].trim()) return { ok: false, reason: field + ' must be a non-empty string / doit être une chaîne non vide' };
    if (!['low', 'medium', 'high'].includes(value.confidence)) return { ok: false, reason: 'confidence must be low, medium, or high / doit être low, medium ou high' };
    return { ok: true, value };
  } catch (error) { return { ok: false, reason: 'model response was not valid JSON / réponse JSON invalide: ' + error.message }; }
}

// Keeps only evidence whose URL the web-search tool actually returned.
export function validatedEvidence(evidence, sourceUrls, requestId) {
  const allowed = new Set(sourceUrls);
  return evidence.filter(item => allowed.has(item.source_url)).map(item => ({ ...item, request_id: requestId }));
}
