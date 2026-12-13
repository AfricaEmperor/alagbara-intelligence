# ANA-ACWM-ARCHITECTURE-DECISION-RECORD-001

**Mission:** ANA-ACWM-ARCHITECTURE-REVIEW-001 — Final Architecture Validation & Decision Closure Preparation
**Project:** African City World Model (ACWM-001) · First city instance: Abuja, Nigeria
**Reviewed:** `ABUJA-WORLD-MODEL-001.md` (commit `98a841a`) and `ACWM-001-REV1-AMENDMENT.md` (uncommitted)
**Date of evidence:** 2026-12-13
**Status:** DRAFT for ANA decision. **Documentation only.** This record creates no schema, migration, branch, repository, deployment or Supabase change, and authorizes none.
**Rev 2 note:** `ABUJA-WORLD-MODEL-001.md` and `ACWM-001-REV1-AMENDMENT.md` were revised to Rev 2 under ANA-ACWM-REV2-001 to incorporate this record. Their Rev 1 statements cited in §1–§2 (e.g. "greenfield", "all empty", `inferred`) are the corrected items. Seed counts in E4 were re-verified against the migration source (1 world, 13 objects, 15 relationships, 13 evidence rows). This record's classifications are unchanged; none is asserted CLOSED except O-3.

Classification vocabulary: **CLOSED** (evidence + sufficient authorization) · **CONDITIONALLY CLOSED** (architecture established, external condition remains) · **OPEN** (human decision required) · **REJECTED** (evidence contradicts the proposal).
Evidence labels: **[V]** verified in this mission from a primary artifact · **[P]** previously observed, *not* re-verified this mission (stated reason) · **[A]** assumption / inference.

---

## 1. Executive architectural assessment

**The direction is sound; the specification set is not yet closable as written.**

The decomposition (city-independent core / per-city pack / per-city instance data), the evidence-before-model layering, the five-state evidence vocabulary with a human-only `verified`, and the tiered source-authority register are technically defensible and consistent with ALAGBARA's existing doctrine (SCOUT observation contract, AIL laws, Media Foundry provenance rules). Nothing found contradicts the target architecture.

However, independent verification found that the two documents rest on an **incomplete and in places incorrect picture of what already exists**:

1. **v001 is not empty and not a stub.** Its first migration seeds data (1 world, 13 objects, 15 relationships, 13 evidence rows). The amendment's "all empty" came from a table-statistics estimate that was never verified, and is contradicted by the migration source [V].
2. **A live, documented, unremediated privilege exposure exists** on the very seven tables and in the very Supabase project proposed to host ACWM (SEC-001: `TRUNCATE` for `anon` and `authenticated`; remediation package *not applied*) [V from repo; live state P].
3. **Three overlapping evidence vocabularies already exist** (SCOUT: 4 states; AIL: 5 incl. `contradiction`; v001: free text). The specs introduced a fourth wording (`inferred`) where the house term is `derived` [V].
4. **Two further overlapping systems were not assessed:** the ALAGBARA entity graph (`alagbara_entities/relationships/claims`) and the Pulse Lagos×Abuja MVP [V].
5. **Migration source drift is a documented recurring failure** in this organisation (live ledger ahead of Git on two projects) [V].
6. **The Phase 0 plan contradicts the strategic directive on the video** (hash-only *registration* vs. "no registration") [V].

None of these invalidates the architecture. All must be corrected before decisions can be closed. Section 9 lists the human decisions that remain.

**Verdict:** *Technically sound in direction; conditionally sound once contradictions C-1…C-12 (§C of the final report / §8) are corrected and four human decisions are made.*

---

## 2. Repository evidence ledger

| # | Repo / Branch | File path | Symbol / section | Evidence | Architectural implication | Label |
|---|---|---|---|---|---|---|
| E1 | `alagbara-intelligence` / `claude/stoic-sagan-frzogo` @ `98a841a` | `abuja-world-model/ABUJA-WORLD-MODEL-001.md` | §1 "greenfield" | File byte-identical to commit; claim made without remote-branch or DB inventory | Claim false for the database; spec needs correction | V |
| E2 | same (untracked) | `abuja-world-model/ACWM-001-REV1-AMENDMENT.md` | §2 "All empty; RLS enabled" | `git status` shows file untracked; "empty" contradicted by E4 | Amendment must be corrected before commit | V |
| E3 | `alagbara` / `feat/abuja-world-model-001` @ `a8f8342` | 11 files (`api/world/*`, `src/AbujaWorld.jsx`, 4 migrations, 1 test) | PR #4 "feat: bootstrap Abuja World Model 001" | 2 commits ahead of `main`, 0 behind; draft PR; `main` and branch reported unprotected (SEC-001 context) | v001 exists, unmerged; live DB is ahead of `main` | V |
| E4 | same | `supabase/migrations/20261104031912_abuja_world_model_001.sql` | `insert into world_models/world_objects/world_relationships/world_evidence … on conflict` | Seeds `abuja-001` world, 13 objects (1 city, 10 districts, 1 cadastral zone, 1 institution), 15 relationships, 13 evidence rows | v001 holds real (if modest) content; "empty" claim retracted. Rows reported as 0 earlier were an estimate | V (source) / P (live) |
| E5 | same | `…032545_world_mission_write_hardening.sql`, `…032600_…invoker_restore.sql` | `grant update (status, decision, execution, result, lesson, updated_at) … to authenticated` | Column-level UPDATE on `status`/`result` plus owner-only UPDATE policy | A user can PATCH mission status directly; the approval state machine is enforced only in `api/world/missions/[id].js`, not in the database. Self-approval: requester = approver | V (SQL) / A (live effect) |
| E6 | same | `…031912_…sql` policies; `src/AbujaWorld.jsx` `supabase.auth.signUp` | `… for select to authenticated using(true)` on `world_models/objects/relationships` | Any authenticated user reads the whole shared model; the UI offers self-signup | `authenticated` ≠ authorized. Whether public signup is enabled is **unknown** | V / unknown |
| E7 | same | `…031912_…sql` | `grant execute on all functions in schema extensions to authenticated` | Broad grant of all PostGIS functions | Over-broad; should be allow-listed | V |
| E8 | `alagbara` / `review/alagbara-sec-001-privilege-remediation` | `supabase/security/SEC-001-v1/{README,threat-model,repository-context}.md` | "Confirmed exposure" | `TRUNCATE` effective for `anon` and `authenticated` on all seven world tables (audit 2026-11-12); package "REVIEW PACKAGE — NOT APPLIED" | Live privilege exposure in the proposed host project. The 2026-12-13 ledger read (4 migrations only) suggests it is still unapplied | V (docs) / P (live) |
| E9 | `alagbara` / `feat/abuja-world-model-001` | `api/world/abuja.js` `WORLD_SLUG='abuja-001'`; `api/world/recommendation.js` `WUSE_II_ID`; `src/main.jsx` `?world=abuja` | hard-coded city | City literal at API, logic and UI layers | v001 is not city-agnostic at its application layer | V |
| E10 | same | `tests/world-recommendation.test.js`; `package.json` | 3 `node:test` cases | Executed in an isolated scratchpad copy: **3/3 pass**. `package.json` has **no `test` script**; GitHub Actions runs on `alagbara` show `startup_failure` | Tests are real and meaningful; no CI evidence anywhere | V |
| E11 | Vercel (read-only) | team project list | — | **0 projects** visible; `alagbara` README: Vercel deployment "blocked separately" | No deployment evidence for v001 | V |
| E12 | `alagbara-intelligence` / `main` + reference branch | `scout-intelligence-fabric/schemas/observation.schema.json`, `src/scout_fabric/models.py` | `EvidenceState`, `Provenance.validate` | States `observed/derived/unverified/unknown`; `source_url` required absolute HTTP(S); `additionalProperties:false`; schema and dataclass agree | ACWM must be a strict superset; use `derived` not `inferred`; non-URL sources need a documented extension | V |
| E13 | `alagbara-intelligence` / `fix/security-boundary-v0.1` | `ail/README.md`, `ail/schema.json` | AIL 0.2.0 "Core laws"; states incl. `contradiction` | 10 laws ("NO CLAIM WITHOUT PROVENANCE", "DECISION ≠ AUTHORIZATION", "CONTRADICTION MUST REMAIN REPRESENTABLE") | The governing exchange contract; ACWM states must map onto it. Contradiction is a first-class state, not just a link | V |
| E14 | same | `docs/SCHEMA_RECONCILIATION.md` | "Reconciliation result" | Live ledger held 15 migrations absent from Git; recovered read-only; clean-replay unproven | Documented drift precedent → ledger/source parity must be a gate | V |
| E15 | same | `supabase/migrations/20260925112749_alagbara_entity_graph.sql` | `alagbara_entities`, `alagbara_relationships` | Per-user ownership (`user_id`), unique `(user_id,type,name)`, `evidence_ids[]` | A second graph with a **per-user** tenancy model; semantically different from a shared city world. Lives on project `hbcx…` (INACTIVE) | V |
| E16 | `alagbara-intelligence` / `main` | `supabase/migration.sql` | `"anon can insert field observations"` | Anonymous INSERT with `check(true)` | Anti-pattern; must not be reused | V |
| E17 | `pulse-l1` / `feat/pulse-lagos-abuja-intelligence-mvp` | `app/(admin)/admin/intelligence/page.tsx` | `type City = "Lagos" \| "Abuja"`; records tagged `fixture:true` | UI-only demo, client state, fictional records; no DB | Not a data source. City as a compile-time union is exactly the coupling a city pack must avoid | V |
| E18 | same | `docs/PULSE_INTELLIGENCE_COMMAND_CENTER.md` | "Repository and infrastructure audit" | States no admin auth guard exists; Actions `startup_failure`; text says "Lagos and Cotonou" while the page says Lagos/Abuja | Doc/code mismatch; route must not be deployed operationally | V |
| E19 | `media-foundry` | `DOCTRINE.md`, `schemas/asset-manifest.schema.json` | Rules 1–6; `asset_class` SOURCE/DERIVED | "Provenance survives transformation"; "Source beats reconstruction" | Vocabulary available for keyframe lineage *if* video use is ever authorized | V |
| E20 | Supabase `ALAGBARA Development` (`pvpaxhaflkdvcxghpndz`) | — | PostGIS, ledger, tables | Earlier in the session (read-only): PostGIS 3.3.7 installed; ledger shows the 4 v001 migrations; `rows:0` per table | **Not re-verified** — this mission permits zero Supabase operations. Row counts are suspect (see E4) | P |
| E21 | external, primary pages | HDX `cod-ab-nga`; `docs.humdata.org/about/data-licenses`; GRID3 item page; `github.com/microsoft/KenyaNigeriaBuildingFootprints`; `docs.overturemaps.org/attribution` | licence statements | See §6.2 | Source register inputs | V |

---

## 3. Existing v001 assessment

### 3.1 Capabilities (verified)
- **Typed object graph with PostGIS geometry** (`Geometry,4326` + GeoJSON mirror, GiST index), world-scoped (`world_id`).
- **Epistemically disciplined recommender** (`api/world/recommendation.js`): refuses live-state claims from historical evidence, reports unknowns/assumptions/risks, `confidence` always `low` without live feeds. Three tests encode this.
- **Auth-correct API pattern** (`api/lib/supabase.js`): JWT validated server-side; user-scoped client so RLS applies.
- **Mission lifecycle with audit trail:** missions, append-only-style events and revisions, atomic `record_world_mission_result` (invoker, pinned `search_path`, execute revoked from `anon/public`).
- **Private→shared evidence separation:** users can only insert `private` evidence; `shared` evidence is writable only by privileged paths. This is a reusable review-workflow pattern.
- **Honest data labelling:** seed marks boundaries "not loaded", coordinates as "reference point, not a boundary", historical sample as "timestamp not retained".
- **Security iteration discipline:** three hardening migrations and a separate SEC-001 review package.

### 3.2 Missing against the directive (verified)
| Directive requirement | v001 |
|---|---|
| Verified / derived / unknown separation | `evidence_status` free text (values seen: `working_hypothesis`, `reference_point`, `official_agency_reference`, `operator_reported`, …); no CHECK; no `verified` control |
| Numeric confidence + basis | `low/medium/high` only; basis exists only in free text |
| Provenance per observation | `source_name/url/record_id`, `observed_at`; no collection method, adapter, hash, licence, rights |
| Precision / SRID semantics / region hierarchy | none; only `country_code` |
| Landmarks, buildings, infrastructure, commercial assets | not in `object_type` CHECK |
| Append-only evidence; two-person verification | `world_objects` is mutable and upserted by the seed; mission requester = approver |
| Rights gate, licence layer (ODbL) | none; Wuse II coordinate is OpenStreetMap-derived (via Mapcarta) and sits ungated in a shared table |
| City-agnostic application layer | `WORLD_SLUG`, `WUSE_II_ID`, `?world=abuja` hard-coded |
| Video / scene / keyframe pipeline | none |

### 3.3 Overlapping responsibilities
v001's `world_objects`/`world_evidence`/`world_relationships` **are** a small evidence-and-object store with live consumers (the recommender queries `source_kind='prior_reconnaissance'` and a literal object ID). Therefore v001 is **not merely a consumer** of a future evidence layer.

### 3.4 Data ownership, API boundaries, compatibility
- **Ownership today:** v001 owns its seven tables end-to-end; ACWM would own nothing existing.
- **API boundary:** `/api/world/abuja` (GET aggregate, POST mission), `/api/world/missions/:id` (PATCH decision/execution/result). Coupled to Vite SPA + Vercel-style handlers.
- **Compatibility requirements for any future adapter:** preserve text object IDs (`abuja:district:wuse-ii`), the evidence-status strings the recommender reads, the `private/shared` evidence rule, and the invariant that execution requires human approval.

### 3.5 Migration risks
- Live DB is **ahead of `main`**; only a draft PR carries the SQL.
- Any in-place alteration touches a live schema whose security posture (SEC-001) is unresolved.
- v001 migrations are idempotent upserts; a re-apply would overwrite hand-edited seed rows.

### 3.6 Challenge to the preferred hypothesis
*"ACWM = evidence/knowledge layer; v001 = consumer and mission orchestration layer."*
**Mostly supported as a target; contradicted as a description of the present.** v001 is today a self-contained, city-hard-coded workbench with its own object/evidence store. The consumer relationship does not exist; it must be **built** (read-only adapter) and must not be assumed. Extending v001 into the core is rejected (§7 O-7).

---

## 4. Target architecture

```
                       ┌──────────────────── ACWM CORE (city-independent) ────────────────────┐
 Sources ─► SCOUT/AIL ─►│ EVIDENCE (append-only, hashed) ─► REVIEW GATE ─► MODEL (derived,      │
 (licensed, tiered)     │ provenance · rights · licence_layer      human     versioned)         │
                        │                                                                       │
                        │ Entity registry · geometry+relations · confidence · state machine ·   │
                        │ source-authority registry · rights enforcement · API contracts        │
                        └───────▲───────────────────▲──────────────────────────▲───────────────┘
                                │ config/seed        │ instance rows            │ versioned read API
                      ┌─────────┴────────┐   ┌───────┴────────┐        ┌────────┴─────────────┐
                      │ CITY PACKS       │   │ CITY INSTANCES │        │ CONSUMERS            │
                      │ ng-abuja, …      │   │ rows tagged by │        │ v001 missions, ALAGBARA│
                      │ versioned data   │   │ region_path    │        │ maps, 3D, exports    │
                      └──────────────────┘   └────────────────┘        └──────────────────────┘
```

**Governing laws (adopted from AIL 0.2.0, E13):** no claim or edge without provenance; observed ≠ derived; unknown ≠ false; unverified ≠ true; decision ≠ authorization; contradiction must remain representable.

**State vocabulary (reconciled):** `observed`, `derived`, `unverified`, `unknown`, `contradiction` (AIL/SCOUT-compatible) **plus** `verified` (new; human or Tier-A-authority only). The documents' `inferred` is **renamed `derived`**. Contradictions are first-class rows with state `contradiction`, linked to the conflicting claims.

---

## 5. Core versus city-pack boundaries

| Layer | Contains | Must never contain |
|---|---|---|
| **Core** | Evidence & provenance model; entity/geometry/relation registry; state & confidence rules; DB invariants; review workflow; source-authority *registry mechanism*; rights/licence gates; API contracts and versions; contract tests | City names, district lists, coordinates, source URLs, language lists, CRS choices, reviewer names, country codes in code |
| **City pack** (versioned, schema-validated data) | Region node + admin-level naming; district registry *with cited sources*; approved sources, tiers, licences; CRS and datum; alias languages; reviewer/steward roster; rights policy; export policy | Executable code; observations; credentials |
| **City instance** | Observations, entities, geometries, relations, review events, keyed by `region_path` and `city_pack_version` | Configuration |

### 5.1 Conceptual test: can a second city be added without touching the core?

| Dimension | Abuja (instance #1) | Lagos | Cotonou (Benin) |
|---|---|---|---|
| Admin hierarchy | NG → FCT (state-level) → 6 area councils → districts | NG → Lagos State → LGAs/LCDAs → neighbourhoods. **State ≠ city**, same trap as FCT ≠ Abuja | BJ → département → commune → arrondissement. Different level names, 4-level vs 3-level |
| Language / aliases | English, Hausa/Igbo/Yoruba toponyms | English, Yoruba | **French**, Fon; diacritics |
| CRS (to be confirmed by steward) | UTM 32N | UTM 31N | UTM 31N |
| Authority | FCTA/AGIS (agreement-only) | **Not researched** — do not assume an AGIS equivalent | **Not researched**; existing repo Cotonou work uses field evidence, not authority data |
| Geometry challenges | planned city, clean districts | lagoons, islands, reclaimed land (boundaries change over time → temporal validity) | informal settlements, sparse official data → low tiers dominate |
| Source/licence mix | OCHA COD, GRID3, OSM | heavier OSM exposure → larger ODbL surface | different/no COD equivalent |
| Core change needed | — | **none** if hierarchy depth, temporal validity and per-pack source tiers are configuration | **none** if admin-level count/labels, language set and CRS are configuration |

**Result:** the principle holds *only if* hierarchy depth, level labels, languages, CRS, tiers and rights policy are pack-level data. Two constraints surfaced that the current documents do not state and the core must guarantee: (1) **variable-depth region hierarchy**, (2) **temporal validity on geometries** (Lagos reclamation, boundary revisions). **Counter-evidence in existing code:** v001 (E9) and the Pulse MVP (E17) both hard-code the city, so neither is an instance of this architecture.

---

## 6. Security and licensing controls

### 6.1 Security controls
| ID | Control | Evidence basis |
|---|---|---|
| S-1 | Core in a **private schema** not exposed through PostgREST; read access only through reviewed views/functions in a separate API schema | v001 exposes tables in `public` with broad `authenticated` grants (E6) |
| S-2 | **No `anon` access** to ACWM objects; no `TRUNCATE`/`DELETE` to application roles; default ACLs in the new schema set explicitly | E8 |
| S-3 | Authorization by **role table or `app_metadata` claims, never `user_metadata`** (user-editable), never by "is authenticated" | E6 |
| S-4 | **Separation of duties:** proposer ≠ verifier; high-impact `verified` needs two humans | E5 (requester=approver) |
| S-5 | State transitions enforced **in the database** (constraint/function), not only in API code | E5 |
| S-6 | Evidence append-only (no UPDATE/DELETE for app roles); corrections are new rows | E4 (mutable upserts) |
| S-7 | **Rights gate** at query layer: `rights_status ∈ {unknown, restricted}` and `region_state ≠ assigned` rows are excluded from API, export and public map | O-3 |
| S-8 | Export is a **separate privileged capability**, logged, licence-layer-aware | — |
| S-9 | Function execute grants **allow-listed**, never `all functions in schema` | E7 |
| S-10 | Migrations authored in Git on `main` **before** application; ledger/source parity check pre- and post-apply | E3, E14 |

### 6.2 Source-authority register (candidate; **no source is approved**)

All entries are per the cited page's text; none is legal advice. Authority, accuracy, licence and rights are deliberately separate columns.

| Source | Authority | Accuracy evidence | Published licence **[V]** | Commercial use | Redistribution | Derived-database obligation | Status |
|---|---|---|---|---|---|---|---|
| **OCHA COD-AB Nigeria** (HDX `cod-ab-nga`) | Humanitarian-community standard; underlying source OSGOF (national surveyor) + Ehealth + UNCS | Admin 0–2 reviewed 30 Oct 2025; boundaries "created by source" 1996; admin 3 wards partial and "operational only" | **CC BY-IGO**; HDX text: share/adapt "for any purpose, even commercially" with credit, licence link, change notice; no legal/technical restriction of others; IGO mediation/arbitration clause | Permitted (per HDX text) | Permitted with attribution | None share-alike | **Not approved.** Candidate Tier A for admin 0–2 |
| **GRID3 Nigeria** (LGA boundaries et al.) | Self-labelled "Administrative (non-authoritative)" | Dataset updated Sept 2025; roads v1.0 dated 2021 | **CC BY 4.0** (item page) | Permitted with attribution | Permitted | None | **Not approved.** Tier B |
| **Google Open Buildings v3** | ML-derived, not an authority | Confidence score per polygon; no type/address/height | **CC BY 4.0 or ODbL (user's choice)** (project page, search excerpt) | Permitted | Permitted | Only if ODbL is chosen | **Not approved.** Tier C. Choosing CC BY avoids share-alike |
| **Microsoft Nigeria footprints** | ML-derived | Published precision 95.3% / recall ~69%, imagery 2020–21 | **ODbL** — stated in the repository README **[V]**. The earlier "CDLA-Permissive-2.0" claim came from a secondary article and is **retracted** | Permitted | Permitted | **Share-alike** on public derivative databases | **Not approved.** Tier C, ODbL layer |
| **Overture Maps** | Conflated aggregate | Source mix varies | Theme licences per attribution page **[V]**: buildings, base, divisions, transportation = **ODbL**; places = per-source permissive (CDLA-Permissive-2.0, Apache-2.0, CC0; no theme-level ODbL line seen) | Permitted | Permitted | **Share-alike** for ODbL themes; none for places | **Not approved.** Tier B; segregate by theme |
| **OpenStreetMap** | Community | Varies; coverage not measured here | **ODbL** | Permitted | Permitted | Share-alike for derivative databases publicly used; produced works → attribution + offer data | **Not approved.** Tier B, ODbL layer |
| **AGIS / FCT Lands (FCTA)** | **Official** FCT cadastre provider (self-described) | "680k+ parcels" is a self-claim, unverified | **None found.** Homepage describes certified maps/survey data sold to "authorised parties"; terms page and API not reviewed | **Unknown** | **Unknown — assume restricted** | Unknown | **Not approved.** Authority is highest, access is by **agreement only** |

**ODbL controls:** tag every ODbL-derived row `license_layer = odbl_separable`; never merge non-ODbL attributes *into* such a row; the ODbL layer must be excludable from any API/export without breaking others; attribution strings stored per source. **v001 already contains one ODbL-derived coordinate (Wuse II, via Mapcarta/OSM node)** with no layer tag (E4).

**Legal/commercial decisions requiring human ownership:** (a) whether serving ODbL-derived data to ALAGBARA clients is "Public Use" of a Derivative Database; (b) whether to adopt ODbL sources at all or confine to CC BY/CC0/permissive; (c) AGIS data-sharing agreement; (d) rights to the supplied video.

---

## 7. Decision records

### O-1 — Database and spatial infrastructure · **CONDITIONALLY CLOSED**
**Validated [P unless noted]:** PostGIS 3.3.7 installed on `ALAGBARA Development`; v001's own migration also creates PostGIS `with schema extensions` **[V]**; `public.world_*` are the only application tables; no `acwm`-named schema existed. RLS is enabled on all seven tables **[V from migration]**.
**Not re-verified (zero Supabase operations permitted):** PostGIS state, row counts, ledger, exposed-schemas setting, backups/PITR.
**Recommendation (definitive):** build ACWM in a **new private schema** in the Supabase project that is the sanctioned development environment; **do not** place any ACWM object in `public`; **do not** alter `public.world_*`. Expose only a curated API schema. Never use `himma-*` or other products' projects.
**Conditions:**
1. **SEC-001 disposition** by the data owner (apply / supersede / accept risk). Hosting ACWM beside an unremediated `TRUNCATE` exposure is not acceptable by default; the new schema must not inherit `public` default ACLs.
2. **Ledger/source parity:** ACWM migrations are merged to a protected `main` *before* application.
3. Confirm PostgREST **exposed-schemas** configuration and backup/PITR on the target project.
4. Written **database authorization** (§10 G4).
5. A promotion path to a non-development project must exist before any non-synthetic data is loaded. Today only two projects are active and none is designated production.
**Owner:** data/platform owner (unnamed).

### O-2 — Reference sources and licensing · **OPEN**
The *framework* (authority tier ≠ accuracy ≠ licence ≠ rights; ODbL-separable layer; per-pack register) is validated. **No source is approved.** Approving any requires: a named legal/commercial owner, a decision on ODbL exposure, and (for AGIS) an agreement. Authority and licence are independent: the highest-authority source (AGIS) has no published open licence, while the most openly licensed (OSM/Overture ODbL, GRID3) are not authorities.
**Owner:** legal/commercial owner (unnamed).

### O-3 — Video rights · **CLOSED**
The strategic authority has directed this explicitly. Policy: `rights_status = unknown`, `region_state = unverified`; **no registration, frame extraction, redistribution, public/API exposure or model promotion.** Hash (`7a4e045f…650d0c`) and measured properties (108.28 s, 640×360, 19,860,136 B, no capture metadata) may be *documented*, not registered.
**Corrections required:** (a) amendment §10 and spec §6.3 plan "registration"/frame extraction — **withdrawn**; (b) the original spec's scene-by-scene pipeline is deferred until rights are established; (c) **disclosure:** a 12-frame contact sheet (`…/scratchpad/frames/sheet.png`) and the first-turn visual description exist from before the quarantine; they were used only internally and not redistributed; deletion on the owner's word is recommended. The visual impression that the clip mixes Abuja-like and Lagos-like scenes remains **unverified**.
Residual (not part of this decision): actually establishing rights.

### O-4 — Identity and reviewers · **CONDITIONALLY CLOSED**
**Role architecture validated:** `reviewer` (promote/reject), `verifier` (may set `verified`), `city steward` (owns a city pack), `administrator` (platform, no verification powers). Identity via Supabase Auth user IDs; role from a **role table or `app_metadata`**, not `user_metadata`; every `review_event` stores user ID, role *at time of action*, basis, timestamp. Verifier ≠ proposer; two-person rule for high-impact claims; administrators cannot verify. v001's pattern (JWT validated server-side, user-scoped client so RLS applies) is the correct basis **[V]**; its `authenticated`-wide read policy and self-signup UI are not (E6).
**Minimum governance before `verified` can be enabled:** named steward for the city; ≥2 named verifiers; written verification standard per source tier; basis-recording template; periodic audit of `review_event`; decision on whether public signup is permitted. **Until then `verified` stays disabled (`verify` raises an error).**
**No human appointment is invented here.** **Owner:** ANA / city steward appointment authority.

### O-5 — Repository architecture · **CONDITIONALLY CLOSED** (Option A); **Option C REJECTED**

| Criterion | A. Dedicated ACWM repo | B. Module in `alagbara-intelligence` | C. v001 repo (`alagbara`) + extracted core |
|---|---|---|---|
| Coupling | Lowest; consumers depend via versioned contract | Medium; shares Next/Python/CI with unrelated products | **Highest**; core would sit beside a Vite SPA + serverless handlers and a decision loop |
| Reusability | Highest | Medium | Low |
| Deployment independence | Full | Partial | None (v001 undeployed, unmerged) |
| DB lineage fit | Neutral; chooses its own | **Mismatch:** repo's recorded project (`hbcx…`) is INACTIVE; the active dev project belongs to `alagbara`'s ledger (E14, E8) | Matches the dev project, but v001 SQL lives only on a draft PR (E3) |
| Ownership / maintenance | New repo = new burden; Actions already failing (`startup_failure`) on several repos | Existing owners; branch sprawl (≈17 branches, one 53 commits ahead) | Existing; `main` unprotected |
| Versioning | Independent semver + city-pack versions | Entangled with product releases | Entangled |
| Integration cost | New API contract; adapter for v001 | Lowest initial | Lowest initial, highest long-term |

**Recommendation: A**, because the core must carry its own version, contract tests and city-pack versions, and neither existing repo's DB lineage or release cadence fits. **Condition:** explicit repository authorization, a named owner, branch protection on `main`. **Fallback if A is not authorized: B** with a strict `acwm/` boundary and no imports across it. **C is rejected:** it extracts a core from unmerged, city-hard-coded, mission-oriented code.
**Owner:** repository owner / ANA.

### O-6 — Technology architecture · **CONDITIONALLY CLOSED**

| Component | Verdict | Evidence / reasoning |
|---|---|---|
| PostgreSQL/PostGIS | **Adopt** | Installed **[P]**; already used by v001 **[V]** |
| JSON Schema as contract source of truth | **Adopt** | Already the house convention: SCOUT `observation.schema.json`, AIL `schema.json`, Media Foundry `asset-manifest.schema.json` **[V]** |
| Python ingestion | **Adopt, with a dependency policy** | SCOUT is Python/stdlib-only (E12), but geospatial work (CRS transforms, geometry validity) will need libraries; extras must be opt-in and listed |
| MapLibre GL JS | **Adopt (recommendation)** | **No existing map code anywhere**; chosen on 3D extensibility and no-key operation; basemap/tile licence undecided |
| Next.js API | **Adopt as an adapter only** | Three different web stacks exist (Vite+serverless, Next 14, Next 15); core logic should be framework-neutral functions with thin handlers |
| Supabase Auth | **Adopt with caveats** | S-3/S-4: roles from table/`app_metadata`; reviewer roles are not "authenticated" |
| Versioned APIs | **Adopt** | Needed for ALAGBARA decisions to cite a model version; AIL already carries `ail_version` |
| **`ltree`** | **REJECTED for Phase 0** | Hierarchy depth ≤4–5; adjacency list + materialized path text with a CHECK and a recursive CTE suffice. Adds an extension dependency and migration step for no demonstrated need. Revisit only if hierarchy queries measurably need it |
| **`pg_jsonschema`** | **REJECTED for Phase 0** | Invariants (state/confidence/rights) are expressible as native CHECKs and a transition function. JSON Schema validation belongs in ingestion, API and contract tests. Reconsider only if untrusted writers can reach the DB directly |

**Condition:** basemap/tile source and licence (blocked on O-2) and the Python dependency list. **Owner:** technical lead.

### O-7 — Relationship with v001 · **CONDITIONALLY CLOSED** — *coexist as mission/decision layer; extend REJECTED; supersede REJECTED (for now)*
**Decision:** v001 remains the **mission and decision-support layer**; ACWM is the **evidence and knowledge layer**; the consumer relationship is **built later** through a read-only adapter, never assumed.
**Why not extend:** inherits free-text states, mutable seed, authenticated-wide read, DB-level state-machine bypass (E5), city hard-coding (E9), and a live schema with an unresolved privilege exposure (E8); migration source lives on a draft PR (E3).
**Why not supersede:** v001 contains working, tested epistemic logic, hardening history and an open SEC-001 review that depends on it; replacing it discards the only implemented consumer of the world model. Empty-looking tables were never evidence of low value — and they are not empty.
**Preconditions before any adapter:** owner and intended product role of v001 confirmed; SEC-001 disposition; adapter contract preserving object IDs, evidence-status strings, private/shared rule and human-approval invariant (§3.4).
**Reverse flow rule:** mission results enter ACWM only as **`observed`, low-tier, private evidence requiring review** — never as automatic model updates (consistent with v001's own `private` evidence).
**Owner:** whoever authored/owns v001 (unidentified; commits are by automated sessions).

---

## 8. Architectural risks and mitigations

Every risk lists a control and a **testable acceptance criterion**. IDs: **F** failure mode, **G** governance, **S** security, **L** commercial/licensing.

| ID | Risk | Control | Acceptance criterion |
|---|---|---|---|
| F1 | **Cross-city contamination:** evidence attached to the wrong city (the supplied video itself appears to mix cities) | `region_path` NOT NULL; region assignment only via logged `review_event`; per-city queries filter on path | Insert with null `region_path` fails; query for `NG.FCT.ABUJA` returns zero rows whose `region_state ≠ assigned`; fixture video-like asset with mixed scenes yields 0 Abuja entities until reviewer assigns |
| F2 | **False verification** (automation or single reviewer sets `verified`) | `verified` writable only by function requiring verifier role, a different user from proposer, and non-empty basis; DB-enforced | Any automated adapter attempting `verified` is rejected; same-user verify rejected; no basis rejected |
| F3 | **Provenance loss** through promotion/transformation | `observation_support` mandatory for every model row; hashes on assets/keyframes | Model row with zero support rows fails constraint; `provenance.trace` resolves 100% of API values to a source hash |
| F4 | **Evidence-vocabulary fork** (SCOUT/AIL/v001/ACWM) | One mapping table, `derived` used everywhere; `contradiction` supported | Contract test maps every SCOUT and AIL state losslessly; v001 states map or are rejected explicitly |
| F5 | **Inconsistent city packs** | City-pack JSON Schema; version pinned on every instance row; pack validation in CI | Invalid pack (missing CRS, tier, steward, or hierarchy label) cannot load; instance row without `city_pack_version` fails |
| F6 | **Coupling ACWM ↔ v001** | Adapter is read-only and versioned; no shared tables; no imports across repos | ACWM test suite passes with v001 absent; deleting v001 tables does not affect ACWM |
| F7 | **Migration-source drift** (documented precedent) | Merge-before-apply; ledger/source parity check | CI/preflight diff of ledger vs Git is empty before and after apply |
| F8 | **Hard-coded city in code** (as in v001/Pulse) | Lint/test banning city literals in core | Grep gate: zero city/country literals under core source |
| G1 | `authenticated` treated as authorized | Role table/`app_metadata`; no `to authenticated using(true)` on ACWM | Policy test: a freshly signed-up user reads 0 ACWM rows |
| G2 | Self-approval / no separation of duties | S-4 | Test: proposer cannot verify own claim |
| G3 | **Unnamed stewards/verifiers**; verification quality unmanaged | O-4 minimum governance; `verified` disabled until met | Feature flag off; verify call returns error until roster loaded |
| G4 | Rights unknown for imagery | S-7 rights gate | Asset with `rights_status='unknown'` never appears in API/export/map; test asserts it |
| S1 | **Privilege exposure** (`TRUNCATE` etc. to `anon/authenticated`) in same project | S-2; new schema ACLs explicit; SEC-001 disposition | `has_table_privilege('anon'|'authenticated', 'acwm.*', 'TRUNCATE'|'DELETE'|'UPDATE')` = false for all evidence tables |
| S2 | **State-machine bypass** via column grants | S-5 DB-enforced transitions | Direct PATCH to `status` by a normal role fails |
| S3 | **Unauthorized data export** | S-8; export capability, logging, licence-layer filter | Export without capability denied; ODbL layer excluded from non-ODbL export; every export logged |
| S4 | Over-broad function grants | S-9 | No `grant execute on all functions` in ACWM migrations (grep gate) |
| L1 | **ODbL contamination** of commercial dataset | §6.2 layer separation; counsel decision | Dropping `odbl_separable` rows leaves all other layers intact; no cross-layer FK/merge |
| L2 | Share-alike triggered by serving a derivative DB to clients | Legal ruling O-2(a); default: serve only produced-work-grade outputs from ODbL layer | Written legal determination on file before any client API exposes ODbL-derived rows |
| L3 | Attribution/notice obligations unmet | Attribution registry per source, rendered in API/map | Every API/map response includes required notices for layers present |
| L4 | AGIS data used without agreement | Source stays `not_approved`; ingestion blocked | Importer refuses a source whose register status ≠ approved |
| L5 | Conflicting licence claims (Microsoft case) | Register records *primary-source* citation + retrieval date | Each register row has a primary URL and date; secondary sources not accepted |

---

## 9. Unresolved human decisions

| # | Decision | Needed from | Blocks |
|---|---|---|---|
| H1 | Who authored/owns v001, and is it meant to be a product surface? | v001 owner | O-7 adapter, O-5 |
| H2 | **SEC-001 disposition:** apply, supersede, or accept risk — on a live exposure | Data/platform owner | O-1, any DB work |
| H3 | Legal position on ODbL exposure for ALAGBARA's commercial API; adopt ODbL sources or not | Legal/commercial owner | O-2 |
| H4 | AGIS data-sharing agreement: pursue or not | Commercial owner / FCTA contact | Tier A parcels |
| H5 | Named Abuja steward and ≥2 verifiers; verification standard | ANA | `verified` |
| H6 | Repository: authorize a dedicated repo (A) or accept fallback B; owner; branch protection | Repository owner | Phase 0 scaffolding |
| H7 | Rights to the supplied video (or decision to discard) | Rights holder / ANA | Any use of video |
| H8 | Target/promotion environment for non-development data | Platform owner | Phase 0b, deployment |
| H9 | Delete the pre-quarantine contact sheet? | ANA | housekeeping |

---

## 10. Phase 0 entry criteria — separate permissions

One permission never implies another.

| Gate | Permission | Minimum conditions | Status |
|---|---|---|---|
| **G1** | **Documentation & architecture approval** | ANA accepts this record; spec/amendment corrections C-1…C-12 issued as Rev 2; classifications in §7 accepted | **Not met** |
| **G2** | **Repository authorization** | H6 decided; owner named; `main` protected; no repo created before | **Not met** |
| **G3** | **Local scaffolding authorization** | G1 + G2; approved dependency list; no network writes; synthetic fixtures only (no video, no real source data); directory is the authorized repo | **Not met** |
| **G4** | **Database authorization** | G1; H2 and H8 decided; ledger/source parity demonstrated; exposed-schemas and backups confirmed; named executor; preflight + postflight + rollback scripts reviewed; apply to **development only**; separate written approval per migration | **Not met** |
| **G5** | **Deployment authorization** | G1–G4 complete; acceptance tests passing in a connected environment (Actions currently fails with `startup_failure`); curator auth boundary in place; explicit environment approval | **Not met; not in scope** |
| **G6** | **Data-use authorization** (per source) | O-2 approval for that source; register status `approved`; licence layer assigned | **Not met for any source** |

**Phase 0 (local scaffolding)** may begin when **G1 + G2 + G3** are met. **Any database-touching step** additionally needs **G4**. **Phase 0 remains unauthorized.**

---

## 11. Final recommendation

1. **Accept the target architecture** (core / city pack / instance; evidence → review → model; AIL-aligned laws and states). It is technically sound and commercially coherent.
2. **Do not close the decisions on the current documents.** Issue **Rev 2** correcting contradictions C-1…C-12 (final report §C).
3. **Treat SEC-001 as a standalone priority:** a documented, unremediated privilege exposure sits in the proposed host project. Its disposition is a human decision and is independent of ACWM.
4. **Select Option A** (dedicated repository) when authorized; **Option B** as fallback; **reject C.**
5. **Coexist with v001; do not extend or supersede it.** Build the adapter only after H1/H2.
6. **Adopt no source** until H3/H4 are resolved; keep ODbL data in a separable layer.
7. **Keep the video quarantined.** Document its hash; register nothing.
8. **Do not adopt `ltree` or `pg_jsonschema`** in Phase 0.
9. **Optimise for the reusable core, not for Abuja output.** The acceptance test for Phase 0 is that a synthetic second city loads with **zero core changes**.

---

## Appendix A — Operational evidence for this mission

- **Branch:** `claude/stoic-sagan-frzogo` · **HEAD:** `98a841a14be3a457324c556b4956d42aa5a9ef63`
- **Working tree:** `abuja-world-model/ACWM-001-REV1-AMENDMENT.md` (untracked, pre-existing) and this record (untracked, new). No tracked file modified. Nothing committed or pushed in this mission.
- **Supabase operations performed in this mission: 0.** (Earlier in the session, five read-only calls were made: `list_projects`, `list_extensions`, `list_tables` ×2, `list_migrations`. Findings derived only from those are labelled **[P]**.)
- **Other read-only access:** GitHub REST (`gh api`) for trees, compares, raw file contents; Firecrawl searches/scrapes of public pages; Vercel `list_teams`/`list_projects`.
- **Tests:** v001 `tests/world-recommendation.test.js` executed read-only in an isolated scratchpad copy — 3/3 pass. SCOUT tests inspected, **not executed** (pytest not installed; installing dependencies is not authorized).
