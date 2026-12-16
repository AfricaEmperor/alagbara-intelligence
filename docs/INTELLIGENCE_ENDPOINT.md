# BIG intelligence endpoint: hardening notes

`POST /api/intelligence-request` serves the Ask BIG form on big-consulting-ui.

## Target database

ALAGBARA Development is the single ALAGBARA database. The endpoint's tables and
functions are defined there by AfricaEmperor/alagbara
`supabase/migrations/20261216200414_big_intelligence_canonical.sql`
(audit: `supabase/INTELLIGENCE_CONSOLIDATION.md` in that repo). The legacy
`alagbara-intelligence` project is paused and is not a target; its recovered
migrations are kept as evidence in `supabase/legacy/alagbara-intelligence/`.

## What changed in the route (2026-12-16)

- **Crash fixed.** `setStatus` was removed in `330a196` while the route still called it, so every request failed right after it was saved. It is restored, and a failed status update now stops the request.
- **Server key only.** The route requires `SUPABASE_URL` (ALAGBARA Development) and `SUPABASE_SERVICE_ROLE_KEY`, with no fallback to public values.
- **No cross-client memory.** The route no longer reads other clients' requests or feeds them into the prompt.
- **Rate limit.** `admit_big_intelligence_request` is checked before anything is stored or any model is called. Clients are identified by a salted SHA-256 of their IP; raw IPs are never stored. Over the limit, the route returns 429.
- **Input caps.** `market`, `decision` and `useful` are limited to 1000 characters.

## EmpireOps and AIL (ported from the live branch)

The live site runs `feat/ail-runtime-v0.2` (commit `d7cfca9`), not `main`. Its EmpireOps loop and AIL envelope are ported here so going live from this branch loses nothing:

- `empireOpsLoop.js` and `ail/` are copied unchanged from `d7cfca9`.
- After completion, the intelligence route creates the loop (signal, pulse, effect) and saves it with `write_big_intelligence_empire_ops`. The response carries `empire_ops` (loop id, status, event count, token) and `ail`, as before.
- The EmpireOps token is now a fresh 32-byte random value, stored by the database only as a SHA-256 hash. The legacy branch reused the request nonce and stored it in clear.
- `POST /api/empire-ops` advances the loop (`human_decision`, `execution`, `result`, `next_signal`) for whoever holds the token. It uses the server key only, and the database refuses any write that changes or drops existing events.

## Deploy order (each step needs the owner's go-ahead)

1. Done 2026-12-16: the canonical migration is applied to ALAGBARA Development and its privileges were checked live.
2. On the Vercel project `alagbara-intelligence`, set `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` for ALAGBARA Development, and `RATE_LIMIT_SALT` (optionally the limit and origin settings).
3. Deploy this branch and send one real request from Ask BIG.

## Tests

`npm test` runs unit tests, the route-to-database contract and route tests with a fake Supabase client and fake model responses. The database replay test lives with the migration in AfricaEmperor/alagbara.

## Known limits

- The field-observation page (`app/page.js`) still reads the legacy project through its public keys and is outside this change.
- The default model name `gpt-5.6-sol` is unchanged and unverified.
- The limit is per IP. Shared networks share one allowance.
