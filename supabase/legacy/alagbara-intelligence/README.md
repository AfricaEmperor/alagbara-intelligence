# Legacy evidence: alagbara-intelligence Supabase project

**Do not apply these files.** They are a record, not a migration path.

The 15 SQL files in `migrations/` were recovered read-only from the migration
ledger (`supabase_migrations.schema_migrations`) of the legacy Supabase project
`alagbara-intelligence` (`hbcxiyyuqgjokvypqrqr`) on 2026-10-09, and are kept
exactly as recovered (see draft PR #2, `docs/SCHEMA_RECONCILIATION.md`).

That project is paused and is being consolidated into **ALAGBARA Development**
(`pvpaxhaflkdvcxghpndz`), the single ALAGBARA database. The intelligence
endpoint's schema now lives in the AfricaEmperor/alagbara repository:
`supabase/migrations/20261216200414_big_intelligence_canonical.sql`.

On 2026-12-16 these 15 files replayed cleanly on a disposable PostgreSQL 16.
That replay showed `anon` able to execute `create_big_intelligence_request`,
`complete_big_intelligence_request` and `get_recent_big_intelligence_memory`.

The legacy project's rows are not migrated. Restoring, copying from or
deleting that project needs the owner's explicit authorization.
