# ABUJA-WORLD-MODEL-001 — Revision 2
## Architecture Specification, Data Model, Repository Assessment and Implementation Plan

Status: **Rev 2 — DRAFT. Documentation only. Nothing in this document has been implemented, migrated, deployed or applied.**
Revision 1 was committed as `98a841a`; this revision corrects it in place (history is preserved in Git).
Rev 2 incorporates `ANA-ACWM-ARCHITECTURE-DECISION-RECORD-001.md` (the ADR) and `ACWM-001-REV1-AMENDMENT.md` (Rev 2 of that file). **Where documents disagree, the ADR's decision classifications govern.**

> **Rev 2 scope note.** The project objective is a reusable **African City World Model (ACWM)**; Abuja is city instance #1. This file keeps its original name for traceability. It no longer asserts that any decision is closed: see §11 for the status of O-1…O-7. Phase 0 remains **unauthorized**.

### Rev 2 correction log

| ID | Rev 1 statement | Rev 2 correction |
|---|---|---|
| C1 | "Zero geospatial capability exists… greenfield" | False for the database. v001 (`public.world_*`, PostGIS geometry, seeded data) exists. |
| C2 | "all eight repositories" inspected | Only checked-out branches were inspected; remote branches omitted. Branch + live-DB inventory is now mandatory. |
| C3 | Name `ABUJA-WORLD-MODEL-001` | Collides with migration `abuja_world_model_001`. Project renamed ACWM. |
| C4 | PostGIS unconfirmed | PostGIS 3.3.7 was observed on ALAGBARA Development (read-only, earlier in the session; not re-verified in the review mission). |
| C5 | State `inferred` | Renamed **`derived`** to match SCOUT/AIL. `contradiction` (AIL 0.2) added. |
| C6 | Four overlapping systems unassessed | Entity graph (`alagbara_*`), AIL v0.2, SCOUT contract and Pulse Lagos×Abuja demo added (§1). |
| C7 | SEC-001 not mentioned | Documented, unapplied privilege exposure on the proposed host project (§1, §8). |
| C8 | Flat `region_id` | Hierarchical `region_path`. |
| C9 | Video: register, extract scenes/keyframes (§6.3, Phase 0/1) | **Withdrawn.** Quarantine: no registration, frame extraction or redistribution until rights are established (O-3 CLOSED). |
| C10 | Schema `awm`, exposure assumed safe | Working name `acwm`; private schema; PostgREST exposure unverified (§8). |
| C11 | O-1…O-6 "awaiting approval" | Replaced by classifications in §11; none asserted CLOSED except O-3. |
| C12 | "Tables empty" (carried in Rev 1 amendment) | Retracted. Seed data exists in v001; live contents unverified. |

---

## 0. Summary

The Abuja World Model (AWM) — city instance #1 of the African City World Model (ACWM) — is a geospatial, evidence-backed digital representation of Abuja, Nigeria. It is a **knowledge model first** (registry, spatial relations, provenance) and a **visualization second** (2D map now, extensible 3D later).

Three decisions drive the design:

1. **Interim home: `alagbara-intelligence`**, in the isolated directory `abuja-world-model/`. Its SCOUT `Observation` (observed / derived / unverified / unknown, with provenance) and the AIL v0.2 contract are the existing evidence vocabulary; ACWM extends them rather than inventing a parallel one. **The permanent repository is open (O-5: dedicated repo recommended, conditional on authorization).**
2. **Observations are never the model.** Raw observations (video, public pages, imports) are append-only. The "model" (entities with attributes) is a derived, versioned projection over observations. This is what lets us keep verified, derived and unknown data separate (with `contradiction` kept representable).
3. **No fabricated geography.** Every coordinate, name, height and attribute carries a `state`, a `confidence` and a source. Nothing enters the model as `verified` without a named authoritative source. Unknown stays `null` with `state = unknown`.

---

## 1. Repository assessment (Rev 2)

**Method (corrected).** Rev 1 inspected only checked-out branches. Rev 2 reflects a branch inventory and a read-only database inventory (see the ADR §2 for the evidence ledger, with repository, branch, path and verification label for each finding). Labels: **[V]** verified from a primary artifact; **[P]** observed earlier, not re-verified.

| Repo / branch | Relevance | Verdict |
|---|---|---|
| `alagbara-intelligence` (`main`) | SCOUT `observation.schema.json` + `models.py` (observed/derived/unverified/unknown; provenance requires absolute HTTP(S) `source_url`) [V]. `supabase/migration.sql` contains an **anon INSERT** policy [V]. | Interim host for documentation. |
| `alagbara-intelligence` (`fix/security-boundary-v0.1`) | **AIL v0.2** (`ail/`): 10 laws incl. "NO CLAIM WITHOUT PROVENANCE", "CONTRADICTION MUST REMAIN REPRESENTABLE"; states incl. `contradiction` [V]. `docs/SCHEMA_RECONCILIATION.md` documents live-schema/migration-source drift [V]. Entity graph migration `alagbara_entities/relationships/claims/graph_proposals` (per-user RLS) [V]. | Governing vocabulary and drift precedent. Do not modify. |
| `alagbara` (`feat/abuja-world-model-001`, draft PR #4) | **v001**: 7 `public.world_*` tables with PostGIS geometry; 4 migrations; seeds 1 world, 13 objects, 15 relationships, 13 evidence rows; API, UI, one test file (3/3 pass, run read-only in an isolated copy) [V]. City hard-coded (`WORLD_SLUG`, `WUSE_II_ID`). Owns live data used by its recommender. | **Coexist** (O-7). Not purely a consumer. Do not modify. |
| `alagbara` (`review/alagbara-sec-001-privilege-remediation`) | SEC-001: TRUNCATE exposure for `anon`/`authenticated` on the seven world tables; remediation package **not applied** [V docs; live state P]. | **Separate mission.** |
| `media-foundry` | Doctrine and asset-manifest vocabulary [V]. | Reuse doctrine only. |
| `pulse-l1` (`feat/pulse-lagos-abuja-intelligence-mvp`) | UI-only demo with fixture records, city as a compile-time union; its docs say no admin auth guard [V]. | Not a data source; counter-example to city hard-coding. |
| `pulse-l1` (`main`) | `City`/`Venue` without coordinates [V]. | Possible later source; keep separate. |
| `alagbara-shared`, `big-consulting-ui`, `escape-app`, `tayo-prime` | None found on inspected branches. | Out of scope. |

**Corrected findings**

- **Not greenfield.** v001 exists in the database and on an unmerged branch. Its tables contain seed data; live row counts are unverified [P].
- **Migration-source drift is a documented risk** in this organisation: the live ledger is ahead of Git for v001 (SQL lives only on a draft PR) and was ahead for another project (`SCHEMA_RECONCILIATION.md`).
- **Evidence vocabularies already diverge** (SCOUT 4 states; AIL 5 incl. `contradiction`; v001 free text). ACWM must map onto them and not add a fourth wording.
- **Anti-pattern:** the existing field-evidence policy allows anonymous INSERT. ACWM must not reuse it (§8).
- **Provenance mismatch:** SCOUT requires `source_url`; a video file or survey has none. ACWM needs a compatible-but-extended provenance (§4.3), not a breaking change to SCOUT.
- Local tooling: Python 3.13, Node 22, ffmpeg 6.1, Pillow; no OpenCV or vision runtime. Candidate-landmark detection cannot be automated locally yet.

---

## 2. Dependency assessment

| Need | Proposed | Alternatives | Notes / risk |
|---|---|---|---|
| Spatial DB | PostGIS on Supabase Postgres | SQLite + SpatiaLite; flat GeoJSON | PostGIS 3.3.7 was observed installed on ALAGBARA Development [P]. Use a **new private schema**, not `public` (O-1, conditionally closed). `ltree` and `pg_jsonschema` are **not** adopted in Phase 0 (O-6). |
| 2D map renderer | MapLibre GL JS | Leaflet | MapLibre is vector, 3D-capable later (terrain, extrusion), no API key. Leaflet is lighter but a dead end for 3D. |
| Basemap tiles | OpenStreetMap-derived vector tiles | Satellite imagery | **Licensing decision (O-2, OPEN).** OSM data is ODbL (attribution; share-alike on derivative databases). Public OSM tile servers forbid heavy use; a self-hosted or commercial tile source is needed. No tiles are fetched in this phase. |
| Reference geography | OpenStreetMap extract for FCT; Nigerian official boundaries where obtainable | Overture Maps; GRID3 Nigeria | **Not downloaded or approved.** *Candidate sources* only; see the source-authority register in `ACWM-001-REV1-AMENDMENT.md` §6 and ADR §6.2. No source is approved. |
| 3D layer | MapLibre fill-extrusion first; deck.gl or three.js later | CesiumJS | Design the data so heights are optional attributes with state (§4). |
| Video processing | ffmpeg (present) + Pillow | OpenCV, PySceneDetect | Scene detection with ffmpeg alone under-segments crossfades (§6). |
| Landmark recognition | Human-in-the-loop review queue; optional vision-model assist later | Fully automated | Automated labels are `derived` at best. |
| API | Framework-neutral handler functions with thin adapters (the repos use three different web stacks) | Separate service | Adapter choice deferred. |
| Python/Node split | Python for ingestion (matches SCOUT), TypeScript/JS for web | | Keep SCOUT's zero-dependency posture where possible. |

**Not adding any dependency in this phase.** All of the above are proposals pending approval.

---

## 3. Architecture

```
                    ┌──────────────────────────────────────────┐
  Sources           │  EVIDENCE LAYER  (append-only)           │
  ─ supplied video  │  source_asset → scene → keyframe →       │
  ─ public pages    │  observation  (+ provenance, confidence) │
  ─ OSM / official  │                                          │
  ─ manual survey   └───────────────┬──────────────────────────┘
                                    │  reviewed / promoted (human gate)
                    ┌───────────────▼──────────────────────────┐
                    │  MODEL LAYER  (derived, versioned)       │
                    │  entity registry · districts · landmarks │
                    │  buildings · roads · infrastructure ·    │
                    │  commercial assets · spatial relations   │
                    │  each attribute = value + state +        │
                    │  confidence + supporting observation(s)  │
                    └───────────────┬──────────────────────────┘
                                    │
              ┌─────────────────────┼─────────────────────────┐
              ▼                     ▼                         ▼
        2D map (Phase 2)     3D scene (Phase 3)     ALAGBARA API (Phase 4)
        MapLibre             extrusion / deck.gl     read-only, capability-
                                                     shaped, versioned
```

**Layer rule:** the map and the API read only from the Model layer. The Model layer is only written by a promotion step that cites evidence. Nothing reads raw observations directly except the review UI.

**Separation by geography (Requirement 5):** every record carries a mandatory hierarchical `region_path` (e.g. `NG.FCT.ABUJA`; Lagos State and Lagos city are distinct nodes). Depth and labels are city-pack data, not core code. Source assets, scenes and keyframes are tagged with a **depicted-location claim** whose own state defaults to `unverified`. Queries for the Abuja model filter on `region_path` under `NG.FCT.ABUJA` with `region_state = assigned` and `geo_state IN ('verified','derived')`. Lagos or unknown imagery cannot enter Abuja entities without an explicit, logged reassignment.

---

## 4. Data model

### 4.1 Core vocabulary

**Evidence state** (superset of SCOUT's four values and aligned with AIL v0.2):

| state | Meaning | May be shown as fact? |
|---|---|---|
| `verified` | Confirmed against a named authoritative source, or by an authorised human reviewer with recorded basis | Yes |
| `observed` | Directly captured from a source (SCOUT meaning). Says "the source said/showed this", not "this is true" | As "reported by source" |
| `derived` | Produced by reasoning/model/computation from observations (e.g. "this looks like the National Mosque") | Only labelled as derived |
| `unverified` | Claimed, not checked | No |
| `unknown` | No data. Value is `NULL`. | Shown as unknown |
| `contradiction` | Two or more claims conflict; both retained and linked | Shown as disputed |

SCOUT and AIL map one-to-one on the shared values (`observed`, `derived`, `unverified`, `unknown`; AIL also has `contradiction`). `verified` is new and **cannot be set by automated processes**; until O-4 governance exists it stays disabled.

**Confidence**: numeric 0.00–1.00 plus a mandatory `confidence_basis` text (why this number). A confidence without a basis is rejected. Confidence is an assessment of *the claim*, not of the source file's quality; both are recorded separately (`source_quality`).

**Region:** `region_path` hierarchical key (variable depth), controlled by the city pack; `region_state` (`unverified | assigned`).

### 4.2 Entities (Model layer)

One generic registry table plus typed detail tables keeps the model extensible without schema churn.

- `entity` — `entity_id` (uuid), `entity_type`, `region_path`, `canonical_name` (nullable), `lifecycle` (`candidate | active | retired`), `created_at`.
- Types (initial controlled list): `district`, `landmark`, `building`, `road`, `interchange`, `bridge`, `infrastructure`, `commercial_asset`, `green_space`, `water_body`, `admin_boundary`.
- `entity_alias` — alternative/local names with `language` and source.
- `entity_geometry` — `geometry` (PostGIS, SRID 4326) **nullable**, `geometry_kind` (`point | line | polygon`), `geo_state`, `confidence`, `confidence_basis`, `precision_m` (stated uncertainty), `valid_from/valid_to`, `supersedes_id`. Multiple geometries per entity over time; never overwritten.
- `entity_attribute` — EAV rows: `entity_id`, `key`, `value_json`, `state`, `confidence`, `confidence_basis`, `valid_from/valid_to`. Examples of keys: `height_m`, `floors`, `owner`, `opened_year`, `operator`. Missing attribute = no row (unknown), **never a default value**.
- `entity_relation` — `subject_id`, `predicate`, `object_id`, `state`, `confidence`. Predicates: `within`, `adjacent_to`, `connects`, `part_of`, `serves`, `operated_by`, `faces`. Topological relations (`within`, `adjacent_to`) may be **computed** from geometries and then stored as `derived` with the geometries cited.
- `district_registry` — canonical district list (Abuja Municipal Area Council, Garki, Wuse, Maitama, Asokoro, Central Business District, Jabi, Utako, Gwarinpa, etc.) **seeded only from a cited source**, with boundary geometry `NULL` until a boundary source is imported. *This document does not assert the list or any boundary; the names above are illustrative targets to be sourced.*

### 4.3 Evidence layer

- `source_asset` — `asset_id`, `kind` (`video | image | web_page | dataset | survey`), `uri` (nullable for local files), `sha256`, `byte_size`, `received_at`, `received_via`, `licence` / `rights_status` (default `unknown`; **gate**, invariant 8), `depicted_region_claim`, `region_state`, `notes`.
- `scene` — `scene_id`, `asset_id`, `t_start`, `t_end`, `detection_method`, `region_claim`, `region_state`.
- `keyframe` — `keyframe_id`, `scene_id`, `t`, `image_ref`, `sha256`, `extraction_params`. Mirrors Media Foundry `DERIVED` asset provenance (source asset + transformation list).
- `observation` — `observation_id` (deterministic hash as in SCOUT), `subject_kind`, `claim`, `state`, `confidence`, `confidence_basis`, `captured_text`, `attributes_json`, `asset_id/keyframe_id` (nullable), `provenance_id`.
- `provenance` — superset of SCOUT `Provenance`: `source_url` **nullable** (required only when `collection_method` is web), `source_ref` (e.g. asset sha256), `observed_at`, `collected_at`, `collection_method`, `adapter`, `adapter_version`, `operator` (human/agent id), `raw_record_ref`, `licence`, `license_layer`.
- `observation_support` — join: which observations support which entity/geometry/attribute/relation row, with `weight` and `note`. This is how every model value is traceable.
- `review_event` — append-only: `target_table`, `target_id`, `action` (`promote | reject | reassign_region | downgrade | verify`), `reviewer`, `reviewer_role_at_time`, `basis`, `at`. Only a human with the verifier role, different from the proposer, can produce `verify`.

### 4.4 Invariants (enforced in DB constraints / tests)

1. No model row without ≥1 `observation_support` row **or** a cited authoritative dataset record.
2. `state = verified` requires a `review_event.verify` with non-empty `basis`, or an imported record from a source on the approved-authority list.
3. `state = unknown` ⇒ value/geometry is `NULL`.
4. Coordinates require `precision_m`; a point with no stated precision is rejected.
5. `region_path` NOT NULL on every evidence and model row; `city_pack_id`/`city_pack_version` on every instance row.
6. Raw evidence tables are append-only (no UPDATE/DELETE for application roles).
7. Contradictions are stored as separate rows and linked (`contradicts`), never merged silently (SCOUT README; AIL law 10).
8. Rows with `rights_status` in (`unknown`,`restricted`) or `region_state != assigned` never appear in API, export or public map output.
9. State transitions are enforced in the database, not only in API code; proposer ≠ verifier.
10. Every source-derived row carries `license_layer` (`open_attribution` | `odbl_separable` | `proprietary_agreement`).

---

## 5. Geographic referencing policy

- CRS: **EPSG:4326** storage; metric computations in a projected CRS appropriate to Abuja (UTM zone 32N, EPSG:32632, to be confirmed in implementation).
- **No coordinate may be typed in by us from memory.** Coordinates enter only from (a) an imported, licensed dataset record, or (b) a human survey with recorded method. The agent must not "recall" the location of the National Mosque and store it.
- Video-derived positions are **never** coordinates. They are `visual_claim`s (e.g. "scene shows a three-minaret mosque with a gold dome") that can later be *matched* to a dataset entity, producing a `derived` link with confidence, not a coordinate.
- Each geometry carries `precision_m`; imagery-matched positions inherit the dataset's precision, not the video's.

---

## 6. Video processing pipeline (Requirement 6) — DEFERRED, QUARANTINED

**Status (O-3, CLOSED by ANA directive):** the supplied video is **quarantined**. `rights_status = unknown`; `region_state = unverified`. **No registration in any store, no scene/keyframe extraction, no redistribution, and no public, API or model exposure** until rights are established by the rights holder or ANA. Only the hash and measured file properties below may be *documented* in this text. Rev 1's stages 1–5 are withdrawn as authorized work; the design below is retained as a *conditional future design* only.

### 6.1 Measured file properties (documented, not registered)

| Property | Value |
|---|---|
| Container / codec | MP4, H.264, 640×360, ~30 fps, AAC stereo 48 kHz |
| Duration / size | 108.28 s / 19,860,136 bytes |
| SHA-256 | `7a4e045ff34f837d1f61f44a49686cae7d9d7c2618e432919b6dcb06f4650d0c` |
| Capture metadata | None (no GPS, device or creation-time tags; WhatsApp recompression) |
| Filename | `VID-20261213-WA0001.mp4` (WhatsApp export) |

### 6.2 Provenance and reliability (unverified impressions)

A pre-quarantine visual review (by the author, **not verified**) suggested: a phone recording of a screen playing an edited music-video visualiser; probably mixed locations (Abuja-like and Lagos-like scenes); rights unknown (commercial music video). These are impressions, not findings. Disclosure: a 12-frame contact sheet and a visual description were produced before the quarantine directive; they were used internally only and not redistributed. Deletion on ANA's word is recommended (ADR H9).

Consequence for the design: this file cannot be assumed to depict Abuja; Requirement 5 (separation) applies to any future ingestion of mixed-location media.

### 6.3 Conditional future design (NOT authorized)

Only if rights are established and ANA authorizes: (1) register the asset with hash and `rights_status`; (2) scene segmentation (ffmpeg `scene>0.3` found only 5 cuts in the supplied file; crossfades are under-detected, so use lower thresholds, minimum scene length, and human-annotated validation); (3) keyframe extraction with transformation parameters and hashes, never upscaled or restored by generative models; (4) candidate observations of kind `visual_claim` with `state = derived` or `unverified`, numeric confidence plus basis, proposed cap 0.6 for video-only identification; (5) a human review queue; (6) later matching to registry entities, stored as `derived`. Audio is out of scope.

---

## 7. Phased implementation plan (NOT AUTHORIZED)

Each phase is independently gated. **Phase 0 remains unauthorized.** Permissions are separate and one never implies another (ADR §10): **G1** documentation/architecture approval; **G2** repository authorization; **G3** local scaffolding; **G4** database; **G5** deployment; **G6** per-source data use. Phase 0 (local scaffolding) needs G1+G2+G3; any database step additionally needs G4.

**Phase 0 — Scaffolding (synthetic fixtures only)**
- Resolve the human decisions in ADR §9 (H1–H9).
- If authorized: repository skeleton for core + `city-packs/`, JSON Schemas extending SCOUT/AIL with contract tests, draft SQL kept **outside** any `supabase/migrations` directory, a local-first evidence store, and a **synthetic second city** proving the zero-core-change test.
- **No video registration** (O-3). No real source data (G6). No database (G4).

**Phase 1 — Registry & evidence store.** Local-first implementation of §4; district registry seeded only from a cited, approved source; invariants §4.4 as tests.

**Phase 1b — Reference geography.** Import one *approved* licensed source as `observed` records with provenance and `license_layer`; nothing `verified` automatically.

**Phase 2 — 2D map.** MapLibre viewer reading the model layer through the API; styling by `state`; provenance panel on every feature. Requires the basemap decision (O-6 condition) and an authorization boundary on the page.

**Phase 3 — Extensible 3D.** Extrusion only where `height_m` exists; unknown heights render flat, never guessed.

**Phase 4 — ALAGBARA integration API.** Read-only first (§9).

**Phase 5 (deferred)** — commercial assets under the same provenance rules; v001 adapter only after H1/H2 and separate authorization.

---

## 8. Security, governance and compliance

- **Authorization boundary:** no destructive operations, migrations, or deployments without explicit approval. Migrations are authored as reviewed files and applied only on instruction.
- **Access control:** no `anon` access; no `to authenticated using (true)` policies (v001 has these and the UI offers self-signup, so `authenticated` ≠ authorized); roles come from a role table or `app_metadata`, never `user_metadata`; no `TRUNCATE`/`DELETE`/direct state-column UPDATE for application roles; function EXECUTE allow-listed (never `all functions in schema`); state transitions enforced in the database. Model-layer reads are exposed only through reviewed views/functions in a curated API schema.
- **SEC-001:** a documented, unapplied privilege exposure (TRUNCATE for `anon`/`authenticated`) exists on the seven `public.world_*` tables in the proposed host project. Its disposition (apply / supersede / accept) is a **separate mission** and a human decision; ACWM must not inherit `public` default ACLs.
- **Separation:** ACWM uses its own **private** schema (working name `acwm`; PostgREST exposed-schemas configuration unverified) and never touches `himma-foods-crm`, `public.world_*`, existing `cases`, or `pulse-l1` tables. Migrations are merged to a protected `main` **before** any apply, with ledger/source parity checked.
- **Secrets:** none in repo; keys via env (`.env.example` pattern already used).
- **Rights & privacy:** imagery rights tracked per asset and enforced as a gate; privacy of people/property in imagery; keep faces/plates out of derived data.
- **Licensing:** ODbL-derived rows are tagged `odbl_separable` and excludable. Whether serving ODbL-derived data through a client API triggers share-alike is **a question for counsel** (O-2, OPEN). v001 already holds one ODbL-derived coordinate (Wuse II) with no layer tag.
- **Auditability:** append-only evidence + `review_event` give a full lineage from any API response to a source file hash.
- **No generative substitution:** consistent with Media Foundry doctrine, no AI-generated imagery or terrain is presented as real Abuja data.

---

## 9. ALAGBARA integration API (design)

Shaped to the Capability Request contract in `alagbara/…/alagbara-formal-contracts.md` (named capability from a fixed enum, input, context, authorization context, resource scope, audit level). **ACWM is a read capability provider; it makes no decisions** (AIL law: decision ≠ authorization). Capability prefix `awm.` is retained for historical continuity; a rename to `acwm.` is a Rev 3 matter.

Capabilities (fixed enum):
`awm.entity.lookup`, `awm.entity.search`, `awm.spatial.within`, `awm.spatial.nearby`, `awm.district.summary`, `awm.provenance.trace`, `awm.coverage.report`.

Every response envelope:

```json
{
  "model_version": "awm-2026-12-13.1",
  "data": [ ... ],
  "evidence_summary": {"verified": 0, "derived": 0, "unknown": 0, "contradiction": 0},
  "items": [{
    "entity_id": "...",
    "fields": {"height_m": {"value": null, "state": "unknown"}},
    "provenance_ref": "...",
    "confidence": null
  }],
  "caveats": ["..."]
}
```

Rules: unknowns are returned explicitly as `unknown`, never omitted or defaulted; `derived` data can be excluded with `min_state=verified`; responses include `model_version` so ALAGBARA decisions can cite exactly what they relied on; `awm.provenance.trace` resolves any value back to source asset hash and review events. Write capabilities are **not defined** in this phase.

Transport: versioned (`/v1`) framework-neutral handlers with a thin adapter (stack deferred); OpenAPI spec produced in Phase 4. Responses never include rows excluded by invariant 8.

---

## 10. Risks (summary; full stress test with controls and acceptance criteria in ADR §8)

| # | Risk | Mitigation |
|---|---|---|
| R1 | Mixed-location media pollutes the model (cross-city contamination) | `region_path` mandatory; assignment only by logged review; fixture test of mixed assets |
| R2 | "Filling in" coordinates/heights | Invariants 3–4; no coordinate without source |
| R3 | Rights to supplied video | Quarantine (O-3 CLOSED); rights gate (invariant 8) |
| R4 | ODbL share-alike contamination | `odbl_separable` layer; counsel decision (O-2 OPEN) |
| R5 | Privilege exposure / `authenticated` treated as authorized | Private schema; role table; SEC-001 separate mission |
| R6 | Evidence-vocabulary fork | `derived` + `contradiction`; mapping contract test |
| R7 | Migration-source drift | Merge-before-apply; ledger/source parity gate |
| R8 | Coupling to v001 | Coexist; read-only versioned adapter later; ACWM tests pass with v001 absent |
| R9 | False verification | Verifier ≠ proposer; DB-enforced; `verified` disabled until O-4 governance |
| R10 | Hard-coded city in core | Grep gate: no city literals in core |

---

## 11. Decision status (per ADR §7; none is asserted closed except O-3)

| # | Decision | Status | Condition / outstanding owner |
|---|---|---|---|
| O-1 | Database / spatial infrastructure | **CONDITIONALLY CLOSED** | SEC-001 disposition; migration-source parity; PostgREST exposure and backup confirmation; written database authorization; promotion path. Owner: platform/data owner (unnamed). |
| O-2 | Reference sources and licensing | **OPEN** | No source approved. Legal/commercial owner needed for ODbL exposure and AGIS agreement. |
| O-3 | Video rights | **CLOSED** (quarantine policy) | Residual: establishing actual rights is a separate matter. |
| O-4 | Identity and reviewers | **CONDITIONALLY CLOSED** | Role model validated; named steward and ≥2 verifiers required before `verified` is enabled. Owner: ANA. |
| O-5 | Repository architecture | **CONDITIONALLY CLOSED** | Option A (dedicated repo) recommended; B fallback; C rejected. Needs repository authorization, owner, branch protection. |
| O-6 | Technology stack | **CONDITIONALLY CLOSED** | `ltree` and `pg_jsonschema` rejected for Phase 0; basemap/tile licence and Python dependency policy undecided. |
| O-7 | Relationship with v001 | **CONDITIONALLY CLOSED** | Coexist (extend and supersede rejected); v001 owner and role unconfirmed (H1). |

Human decisions H1–H9 are listed in ADR §9.

---

## 12. Acceptance criteria for this deliverable (Rev 2)

- [x] Branch and database inventory reflected; Rev 1 errors corrected and logged (C1–C12).
- [x] Evidence vocabulary aligned with SCOUT/AIL (`derived`, `contradiction`).
- [x] Decision classifications incorporated without manufacturing closure.
- [x] Video quarantine reflected; no registration or extraction authorized.
- [x] No coordinates or asset attributes asserted.
- [ ] Human decisions H1–H9 (**awaiting ANA**).
- [ ] Phase 0 gates G1–G6 (**none met**).

## 13. Recommended next step

Documentation only: ANA reviews Rev 2 of this file, `ACWM-001-REV1-AMENDMENT.md` and the ADR, then decides H1–H9. SEC-001 runs as a separate mission. Phase 0 begins only when G1+G2+G3 are met; nothing is applied to Supabase, deployed, or registered (including the supplied video) without separate written authorization.
