# BIG intelligence endpoint: hardening notes

`POST /api/intelligence-request` serves the Ask BIG form on big-consulting-ui.

## What changed (2026-12-16)

- **Crash fixed.** `setStatus` was removed in `330a196` while the route still called it, so every request failed with a ReferenceError right after it was saved. It is restored, and a failed status update now stops the request.
- **Database source in git.** The 15 migrations applied to the live project were recovered read-only from its migration ledger (see draft PR #2, `docs/SCHEMA_RECONCILIATION.md` there) and are added here unchanged, so the repo can rebuild the schema.
- **Server-only database access.** Migration `20261216120000_harden_big_intelligence_endpoint.sql` revokes every request-lifecycle function from `anon` and `authenticated`. The route now requires `SUPABASE_SERVICE_ROLE_KEY` and no longer falls back to the public key.
- **No cross-client memory.** `get_recent_big_intelligence_memory` returned other people's questions to anyone with the public key, and the route fed them into each new answer. It is now closed to every role and the route no longer calls it.
- **Rate limit and spending ceiling.** `admit_big_intelligence_request` allows a set number of requests per client per hour and a global number per 24 hours, checked before anything is stored or any model is called. Clients are identified by a salted SHA-256 of their IP; raw IPs are never stored.
- **Input caps.** `market`, `decision` and `useful` are limited to 1000 characters, in the route and in the database.

## Deploy order (each step needs the owner's go-ahead)

1. Restore the paused Supabase project `alagbara-intelligence`. While the old code and grants are live, restoring it also brings the public memory read back, so apply step 2 straight after.
2. Apply `20261216120000_harden_big_intelligence_endpoint.sql` to that project.
3. In the Vercel project serving `alagbara-intelligence.vercel.app`, set `SUPABASE_SERVICE_ROLE_KEY`, `RATE_LIMIT_SALT` (and optionally the limit and origin settings), then deploy this branch.
4. Send one real request from the Ask BIG form and check it reaches `response_ready`.

## Tests

- `npm test` runs unit tests, a migration contract check and route tests with a fake Supabase client and fake model responses. No network, no installed packages needed.
- `PGURL=postgres://postgres@localhost:5432/postgres npm run test:db` replays every migration on a **disposable** PostgreSQL and checks privileges, the request lifecycle and the rate limit. It refuses Supabase hosts.

## Known limits

- Replay was run on PostgreSQL 16 with Supabase role stand-ins; the live project runs PostgreSQL 17.
- The EmpireOps functions exist on the live project but in no migration; the hardening migration closes them where present.
- The default model name `gpt-5.6-sol` is unchanged and unverified.
- The limit is per IP. Shared networks (offices, mobile carriers) share one allowance.
