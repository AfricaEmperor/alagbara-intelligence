# ACWM-001 — African City World Model: Amendment to ABUJA-WORLD-MODEL-001 (Rev 2 of this amendment)

Status: **Rev 2 — DRAFT for ANA review. Documentation only.** No code, migration, schema change, deployment or Supabase write is made or implied by this document. The file keeps its `REV1` name for traceability.
Amends: `ABUJA-WORLD-MODEL-001.md` (itself revised to Rev 2 in the same change; its Rev 1 text is preserved in Git at `98a841a`).
Basis: read-only inventory of repositories, remote branches and the ALAGBARA Development Supabase project (earlier in the session); read-only source research (§6); the independent review recorded in `ANA-ACWM-ARCHITECTURE-DECISION-RECORD-001.md` (the **ADR**).
**Precedence:** where this document and the ADR differ, the ADR's decision classifications govern.

### Rev 2 changes to this amendment

| ID | Rev 1 of this amendment said | Rev 2 |
|---|---|---|
| A1 | v001 tables "**All empty**" | **Retracted.** The first migration seeds 1 world, 13 objects, 15 relationships, 13 evidence rows. The earlier "0 rows" came from table statistics; live contents are unverified. |
| A2 | v001 is "a valid consumer/mission layer… not the evidence layer" | Refined: v001 is a mission/decision workbench that **also owns a thin object/evidence store with live consumers**. It is not purely a consumer. |
| A3 | Microsoft licence "conflict — resolve before use" | **Resolved** to ODbL from the primary repository README. The CDLA claim came from a secondary article and is retracted. |
| A4 | Overture places licence "not checked" | Checked: per-source permissive (CDLA-Permissive-2.0, Apache-2.0, CC0). Other themes ODbL. |
| A5 | Evidence states incl. `inferred` | Renamed `derived`; `contradiction` added (SCOUT/AIL alignment). |
| A6 | Decision register: O-1, O-3, O-6 "Ready to close" | Replaced with ADR classifications; only O-3 is CLOSED. |
| A7 | O-3: "hash-only registration" in Phase 0 | **Withdrawn.** Quarantine: no registration, extraction or redistribution. |
| A8 | v001 security not covered | SEC-001, direct-PATCH state-machine bypass, self-approval, authenticated-wide read, broad function grants documented (§2). |
| A9 | Four other overlapping systems absent | Entity graph, AIL v0.2, SCOUT, Pulse demo added (§2.2). |
| A10 | `ltree` mentioned as an option | Rejected for Phase 0 (ADR O-6). |

---

## 1. Corrections to ABUJA-WORLD-MODEL-001

| # | Original statement | Correction |
|---|---|---|
| C1 | §1: "Zero geospatial capability exists anywhere… This is greenfield." | **False for the database.** An Abuja World Model v001 already exists (see §2). True only for the checked-out working branches. The assessment omitted remote branches. |
| C2 | §1: assessed "all eight repositories" | Only the checked-out branch of each was inspected. Remote branches (e.g. `alagbara:feat/abuja-world-model-001`, `pulse-l1:feat/pulse-lagos-abuja-intelligence-mvp`) were not. A full branch inventory is now a required step of any assessment (§8). |
| C3 | Deliverable name `ABUJA-WORLD-MODEL-001` | Collides with the existing applied migration `abuja_world_model_001`. This document family is renamed **ACWM-001** (African City World Model). The original file name is kept for history only. |
| C4 | §2: "Supabase… PostGIS enablement unconfirmed (O-1)" | PostGIS 3.3.7 was **observed installed** on *ALAGBARA Development* (`extensions` schema) in an earlier read-only call; not re-verified since. |
| C5 | §4: state `inferred` | Use `derived` (SCOUT/AIL); keep `contradiction` representable. |
| C6 | §6.3 and Phase 0: register video, extract scenes/keyframes | Withdrawn (O-3 quarantine). |
| C7 | §8: schema `awm`; exposure not examined | Private `acwm` schema; PostgREST exposed-schemas unverified; SEC-001 acknowledged. |
| C8 | §11: O-1…O-6 "awaiting approval" | Classifications per ADR §7. |

---

## 2. Existing system: Abuja World Model v001 (observed, not modified)

| Item | Observation |
|---|---|
| Code | `alagbara` branch `feat/abuja-world-model-001`: 2 commits (2026-11-04), 11 files — `api/world/abuja.js`, `api/world/missions/[id].js`, `api/world/recommendation.js`, `src/AbujaWorld.jsx`, 4 migrations, 1 test. Not merged to `main`. |
| Database | ALAGBARA Development: migrations `abuja_world_model_001`, `atomic_world_mission_result`, `world_mission_write_hardening`, `world_mission_result_invoker_restore` applied. Seven tables in `public`: `world_models`, `world_objects`, `world_relationships`, `world_missions`, `world_evidence`, `world_mission_events`, `world_model_revisions`. **RLS enabled. Row contents unverified** (the migration seeds data; earlier row-count estimates are not reliable). |
| Character | A **decision-support / mission workbench**: missions move `recommended → approved → executed → result_recorded`, backed by a thin object graph with geometry. |
| Not inspected | Live row contents; whether public signup is enabled; PostgREST exposed schemas; authorship/intent. Deployment: Vercel list shows no projects; no evidence v001 is deployed. |

### 2.1 Gap analysis against the governing directive

| Directive requirement | v001 |
|---|---|
| Verified / derived / unknown | `evidence_status` free text, default `working_hypothesis`, **no constraint**; no `verified` control |
| Confidence + basis | `low/medium/high` only; no basis, no numeric value |
| Provenance per observation | `source_name/url/record_id`, `observed_at` present; no collection method, adapter, hash, licence |
| Precision / SRID / region hierarchy | none; only `world_models.country_code` |
| Landmarks, buildings, infrastructure, commercial assets | object types lack `landmark`, `building`, `infrastructure`, `commercial_asset` |
| Append-only evidence | `world_objects` is mutable and upserted by the seed; no append-only guarantee |
| Video → scenes → keyframes → candidates | absent |
| Rights status gate | absent |
| Reusable across cities | `world_models` allows several worlds, but the API, recommender and UI hard-code Abuja (`WORLD_SLUG`, `WUSE_II_ID`, `?world=abuja`) |

### 2.2 Additional findings from the independent review

- **SEC-001 scope:** remediating the exposure below is a **separate mission**, outside this documentation revision and outside ACWM.
- **Security (documented in repo; live effect unverified):** SEC-001 records effective `TRUNCATE` for `anon` and `authenticated` on all seven tables; its remediation is a review package, **not applied**. Column-level `UPDATE` on `status`/`result` lets a user bypass the API's approval state machine; requester and approver can be the same user; all `authenticated` users (the UI offers self-signup) can read the shared model; `execute on all functions in schema extensions` is granted to `authenticated`.
- **Licensing:** the seed includes a coordinate sourced from an OpenStreetMap-derived page (ODbL) with no layer tag.
- **Operations:** v001's SQL lives only on a draft-PR branch while the live DB is ahead of `main`; `package.json` has no test script; CI shows `startup_failure`.
- **Strengths to preserve:** `recommendation.js` refuses live-state claims and reports unknowns (3/3 tests pass, run read-only in an isolated copy); per-user RLS patterns; private→shared evidence promotion; atomic result RPC.
- **Other overlapping systems:** the `alagbara_entities/relationships/claims/graph_proposals` graph (per-user tenancy; project is INACTIVE); AIL v0.2 (governing laws and 5-state vocabulary); SCOUT observation contract; the Pulse Lagos×Abuja UI demo (fixtures only; city as compile-time union).

**Conclusion (Rev 2):** v001 is a mission/decision workbench with its own thin object/evidence store. It is **not** the evidence and knowledge layer the directive requires, and it is **not** purely a consumer either. The two **coexist**; any consumer relationship is built later and is not assumed.

---

## 3. Architecture: core + city pack + consumers

```
 ┌───────────────────────────── ACWM CORE (city-agnostic) ─────────────────────────────┐
 │ Evidence layer (append-only)  →  Model layer (derived, versioned)  →  Read API       │
 │ State/confidence rules · invariants · review workflow · rights gate · contracts      │
 └──────────────▲───────────────────────────▲───────────────────────────▲──────────────┘
                │ config + seed             │ instance data              │ capability API
        ┌───────┴────────┐         ┌────────┴─────────┐       ┌─────────┴──────────────┐
        │  CITY PACKS    │         │ CITY INSTANCES   │       │ CONSUMERS              │
        │  ng-abuja      │         │ evidence/entities│       │ v001 mission layer     │
        │  (future: …)   │         │ per region_id    │       │ ALAGBARA, maps, 3D     │
        └────────────────┘         └──────────────────┘       └────────────────────────┘
```

**Core** contains no city names, district lists, coordinates or source URLs.
**City pack** (versioned, reviewable data + config) contains: region node, district registry *with cited sources*, source-authority register (§6), CRS, naming/alias languages, reviewer roster, rights policy.
**Instance data** is everything observed or derived for that city.
Abuja is **city instance #1**. Adding a second city must require **zero core code changes** — this is the acceptance test for the core.

### 3.1 Region hierarchy (replaces flat `region_id`)

`region_path` as a hierarchical key (**dotted text with a CHECK and a recursive query; `ltree` is rejected for Phase 0** — ADR O-6): `NG` → `NG.FCT` → `NG.FCT.ABUJA` → district.
Hierarchy depth and level labels are **city-pack data** (Lagos State≠Lagos city; Cotonou has a different level count). Geometries need temporal validity (boundary and land changes). Every evidence and model row carries a mandatory `region_path`. Cross-region assignment of evidence requires a logged `review_event` (Requirement 5 stays a core invariant).

### 3.2 Admin-level alignment

City packs map onto national admin codes where a licensed source provides them (e.g. OCHA COD p-codes, §6). Abuja is administratively the **Federal Capital Territory** (a state-level unit) with six area councils; the "city" and the "territory" are different geographic objects and must be modelled as separate entities with a relation, not conflated.

---

## 4. Relationship to v001 (decision O-7 — CONDITIONALLY CLOSED: coexist)

**Decision per ADR:** coexist; extend rejected; supersede rejected (for now).
1. ACWM core is created in its **own private schema** (working name `acwm`), never in `public`, never altering `public.world_*`.
2. v001 remains the mission/decision layer. A later, separately authorized, read-only versioned adapter may expose ACWM entities to v001, preserving v001's text IDs, evidence-status strings, the private/shared rule and the human-approval invariant.
3. v001's weaker state model is never a source of `verified` data.
4. Reverse flow: mission results enter ACWM only as `observed`, low-tier, private evidence requiring review; never auto-promoted.
5. **Conditions:** v001 owner and intended product role confirmed (H1); SEC-001 disposition (H2); ACWM tests must pass with v001 absent.

## 5. Data model deltas to ABUJA-WORLD-MODEL-001 §4

Unchanged except the rename: evidence states (`verified/observed/derived/unverified/unknown` plus `contradiction`), numeric confidence + mandatory basis, `precision_m`, append-only evidence, invariants 1–7, review events.
Added:
- `region_path` (hierarchical, mandatory) replaces `region_id`.
- `city_pack_id` + `city_pack_version` on instance rows, so any value traces to the configuration that produced it.
- `rights_status` is a **gate**: `unknown` or `restricted` assets are excluded from export, API output and public map layers by construction.
- `license_id` and `license_layer` (`open_attribution`, `odbl_separable`, `proprietary_agreement`) on every source-derived row (§7).
- Source-authority register table (§6), referenced by `provenance`.
- Mapping table `v001_object_map` (planned, not created) for the adapter in §4.
- `region_state` and invariants 8–10 of the spec (rights/region exclusion, DB-enforced transitions, `license_layer`).

---

## 6. Source-authority register (candidate; **no source is approved**)

Read-only research, December 2026. Licence terms are as stated on the cited pages and are **not legal advice**.

| Source | Content | Published licence | Proposed tier | Notes |
|---|---|---|---|---|
| OCHA COD-AB Nigeria (HDX `cod-ab-nga`) | Admin 0–3: 37 states incl. FCT, 774 LGAs, 714 wards (partial) | CC BY-IGO (HDX text: share/adapt incl. commercial, with attribution, licence link and change notice; IGO arbitration clause) | **A candidate** (admin 0–2) | Source: OSGOF, Ehealth, UNCS. Boundaries created 1996; reviewed 30 Oct 2025; wards "operational only". |
| GRID3 Nigeria | LGA/state boundaries, settlement extents v4.1, roads v1.0 (2021) | CC BY 4.0 | **B** | Its own category: "non-authoritative". |
| Google Open Buildings v3 | ML footprints + confidence + Plus Code | CC BY 4.0 **or** ODbL (user chooses) | **B/C** | No type/address/height. |
| Microsoft Nigeria footprints | ML footprints (precision 95.3% / recall ~69% per publisher; 2020–21 imagery) | **ODbL** (primary repository README); the CDLA claim from a secondary article is retracted | **C** | Share-alike applies. |
| Overture Maps | conflated global themes | Buildings, base, divisions, transportation: **ODbL**; places: per-source permissive (CDLA-Permissive-2.0, Apache-2.0, CC0) | **B** | Segregate by theme; ODbL themes inherit share-alike. |
| OpenStreetMap | roads, buildings, POIs | ODbL | **B** | See §7. |
| AGIS / FCT Lands (FCTA) | official FCT cadastre, 680k+ parcels | **No open licence found** | **A — by agreement only** | Sells certified maps/survey data to authorised parties. Only the homepage was read; terms page and API not reviewed. |

**Tier rules:** A may support `verified` (matches official record; not ground truth). B yields `observed`. C yields `derived` at most.
Authority, accuracy, licence and rights are separate properties: the highest-authority source (AGIS) has no published open licence; the most open (OSM/Overture ODbL, GRID3) are not authorities. Approval of any source needs a named legal/commercial owner (H3/H4).

**Not yet researched:** electoral wards (INEC), census/population, FCDA master plan, Wikidata (landmark identity), building heights, Lagos and other-city authorities.

---

## 7. ODbL layering rule

Commercial use of ODbL data is permitted; attribution is required; a *Derivative Database* made available to third parties must be offered under ODbL; a *Produced Work* (e.g. a rendered map) requires attribution and an offer of the underlying data on request.
**Design rule:** all ODbL-derived rows are tagged `license_layer = odbl_separable` and kept in a layer that can be excluded from any API or export without damaging other layers. No non-ODbL attribute may be merged *into* an ODbL-derived row. Whether serving ODbL-derived data through an ALAGBARA client API constitutes public use of a derivative database is **a question for counsel**; the design keeps both answers viable.

---

## 8. Process amendments

- Every repository assessment must inventory **remote branches and the live database** before claiming absence.
- Every new deliverable name is checked against existing migrations/branches for collisions.
- Read-only database inspection is permitted and recorded; no write, migration or schema change without explicit authorisation.

---

## 9. Decision register (Rev 2 — classifications per ADR §7)

| # | Decision | Status | Recommendation | Outstanding owner |
|---|---|---|---|---|
| O-1 | Database | **CONDITIONALLY CLOSED** | New private `acwm` schema on the dev project; leave `public.world_*` untouched | Platform owner: SEC-001 disposition, migration parity, PostgREST exposure, backups, database authorization |
| O-2 | Sources / licences | **OPEN** | Tiered register; no source approved; ODbL separable layer | Legal/commercial owner (unnamed) |
| O-3 | Video rights | **CLOSED** | Quarantine; no registration, extraction or redistribution | — |
| O-4 | Reviewers | **CONDITIONALLY CLOSED** | Roles reviewer/verifier/steward/admin; `verified` disabled until roster exists | ANA: named steward and ≥2 verifiers |
| O-5 | Repo location | **CONDITIONALLY CLOSED** | Dedicated repo (A); B fallback; C rejected | Repository owner: authorization and branch protection |
| O-6 | Stack | **CONDITIONALLY CLOSED** | PostGIS, JSON Schema, MapLibre, Python ingestion, versioned APIs; no `ltree`/`pg_jsonschema` | Technical lead: basemap licence, Python dependency policy |
| O-7 | v001 relationship | **CONDITIONALLY CLOSED** | Coexist (§4) | v001 owner (unidentified) |

Human decisions H1–H9: ADR §9.

---

## 10. Revised Phase 0 scope (NOT authorised)

If and when authorised: (1) repository skeleton for core + `city-packs/ng-abuja`; (2) JSON Schemas extending SCOUT, with contract tests; (3) draft SQL for `acwm` kept **outside** any `supabase/migrations` directory so it cannot be applied accidentally; (4) a local-first evidence store; (5) a **synthetic second city** proving zero core changes. **The supplied video is not registered** (O-3). Nothing is applied to Supabase without separate written authorisation.

**Phase 0 is unauthorized** and needs, as separate permissions: G1 documentation approval, G2 repository, G3 local scaffolding (ADR §10); database work additionally needs G4, deployment G5, per-source data use G6. Blocked on H1–H9 as applicable (notably O-2 legal owner, O-4 steward, O-5 repository authorization, O-7 v001 owner, SEC-001 disposition).
