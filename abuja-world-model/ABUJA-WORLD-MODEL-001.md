# ABUJA-WORLD-MODEL-001
## Architecture Specification, Data Model, Repository Assessment and Implementation Plan

Status: **DRAFT for review. Nothing in this document has been implemented, migrated, deployed or committed.**
Scope of this deliverable: specification only. No code, no schema applied, no existing file modified.

---

## 0. Summary

The Abuja World Model (AWM) is a geospatial, evidence-backed digital representation of Abuja, Nigeria. It is a **knowledge model first** (registry, spatial relations, provenance) and a **visualization second** (2D map now, extensible 3D later).

Three decisions drive the design:

1. **Home: `alagbara-intelligence`**, as a new isolated directory `abuja-world-model/`. It is the only repository that already defines an evidence contract (SCOUT `Observation`: observed / derived / unverified / unknown, with provenance). AWM extends that contract rather than inventing a parallel one.
2. **Observations are never the model.** Raw observations (video, public pages, imports) are append-only. The "model" (entities with attributes) is a derived, versioned projection over observations. This is what lets us keep verified, inferred and unknown data separate.
3. **No fabricated geography.** Every coordinate, name, height and attribute carries a `state`, a `confidence` and a source. Nothing enters the model as `verified` without a named authoritative source. Unknown stays `null` with `state = unknown`.

---

## 1. Repository assessment

Inspected: all eight repositories in scope (read-only). Branch `claude/stoic-sagan-frzogo` in each; working trees clean.

| Repo | Stack | Relevance to AWM | Verdict |
|---|---|---|---|
| `alagbara-intelligence` | Next.js 15 / React 19, Supabase, Python 3.11 SCOUT fabric (stdlib only) | **High.** `observation.schema.json` + `models.py` define evidence states and provenance. `supabase/migration.sql` is the first Field Evidence layer (Benin / CASE-001, anon-insert RLS). Stated layer order: Market Intelligence → Field Evidence → Case Management → Economic Traceability → ALAGBARA. | **Host repo.** Add `abuja-world-model/`. |
| `alagbara` | Vite + Vercel serverless (`api/*.js`), Supabase, Claude. Decision loop, gates, "sovereignty" outcomes. Formal capability/authority contracts. | **Medium.** This is the *consumer* of intelligence. AWM APIs should be shaped to its Capability Request contract (§9). | Integration target. Do not modify. |
| `media-foundry` | Node ESM scripts, JSON schemas, project manifests | **Medium.** Doctrine: "Source beats reconstruction", "Provenance survives transformation", "Generated does not mean documentary". Asset manifest schema (`SOURCE` / `DERIVED` classes). | Reuse the doctrine and manifest vocabulary for keyframes. Do not put AWM there (it is a media-production system, not a data system). |
| `pulse-l1` | Next 14, Prisma, Supabase, Postgres | **Low–Medium.** `City` and `Venue` models exist (name, type, neighborhood, address) but **no coordinates**. Lagos-seeded. | Possible future *source* of commercial venues; keep separate. Must never share a table with AWM. |
| `alagbara-shared` | Empty staging workspace | None | Candidate location for large raw media (inbox/exports) if desired. |
| `big-consulting-ui`, `escape-app`, `tayo-prime` | UI / unrelated | None found | Out of scope. |

**Key findings**

- **Zero geospatial capability exists** anywhere: no PostGIS, GeoJSON, map library, geohash, or any reference to Abuja. This is greenfield.
- **Supabase is the shared datastore pattern** (alagbara, alagbara-intelligence, pulse-l1). PostGIS is a supported Supabase extension; we have not yet confirmed it is enabled on the target project (open item O-1).
- **Existing RLS in `migration.sql` allows anonymous INSERT** on observations. AWM must **not** copy that policy for geographic data (see §8).
- **Naming collision risk:** the SCOUT `Observation.subject` is a free string, and `Provenance.source_url` is required to be an HTTP(S) URL. A video file or a manual survey has no URL. AWM needs a compatible-but-extended provenance (§4.3), not a breaking change to SCOUT.
- Local tooling available: Python 3.13, Node 22, ffmpeg 6.1, Pillow. **No OpenCV, no vision model runtime, no speech-to-text.** Candidate-landmark detection therefore cannot be automated locally yet (see §6).

---

## 2. Dependency assessment

| Need | Proposed | Alternatives | Notes / risk |
|---|---|---|---|
| Spatial DB | PostGIS on Supabase Postgres | SQLite + SpatiaLite; flat GeoJSON | PostGIS gives real geometry types, indexes, `ST_*`. **Needs confirming it can be enabled** (O-1). GeoJSON files are an acceptable Phase 0 fallback. |
| 2D map renderer | MapLibre GL JS | Leaflet | MapLibre is vector, 3D-capable later (terrain, extrusion), no API key. Leaflet is lighter but a dead end for 3D. |
| Basemap tiles | OpenStreetMap-derived vector tiles | Satellite imagery | **Licensing decision (O-2).** OSM data is ODbL (attribution + share-alike on derived DBs). Public OSM tile servers forbid heavy use; need a self-hosted or commercial tile source. No tiles are fetched in this phase. |
| Reference geography | OpenStreetMap extract for FCT; Nigerian official boundaries where obtainable | Overture Maps; GRID3 Nigeria | **Not yet downloaded or verified.** Treated as *candidate sources*, each with its own licence and confidence. |
| 3D layer | MapLibre fill-extrusion first; deck.gl or three.js later | CesiumJS | Design the data so heights are optional attributes with state (§4). |
| Video processing | ffmpeg (present) + Pillow | OpenCV, PySceneDetect | Scene detection with ffmpeg alone under-segments crossfades (§6). |
| Landmark recognition | Human-in-the-loop review queue; optional vision-model assist later | Fully automated | Automated labels are `inferred` at best. |
| API | Next.js route handlers (matches host repo) + Supabase RPC | Separate service | Keep in the host repo for now. |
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

**Separation by geography (Requirement 5):** every record carries a mandatory `region_id` (e.g. `NG-FCT-ABUJA`, `NG-LA-LAGOS`). Source assets, scenes and keyframes are tagged with a **depicted-location claim** whose own state defaults to `unverified`. Queries for the Abuja model filter on `region_id = 'NG-FCT-ABUJA' AND geo_state IN ('verified','inferred')`. Lagos or unknown imagery cannot enter Abuja entities without an explicit, logged reassignment.

---

## 4. Data model

### 4.1 Core vocabulary

**Evidence state** (extends SCOUT's four values; compatible superset):

| state | Meaning | May be shown as fact? |
|---|---|---|
| `verified` | Confirmed against a named authoritative source, or by an authorised human reviewer with recorded basis | Yes |
| `observed` | Directly captured from a source (SCOUT meaning). Says "the source said/showed this", not "this is true" | As "reported by source" |
| `inferred` | Derived by reasoning/model from observations (e.g. "this looks like the National Mosque") | Only labelled as inferred |
| `unverified` | Claimed, not checked | No |
| `unknown` | No data. Value is `NULL`. | Shown as unknown |

SCOUT maps in cleanly: `observed`→`observed`, `derived`→`inferred`, `unverified`→`unverified`, `unknown`→`unknown`. `verified` is new and **cannot be set by automated processes**.

**Confidence**: numeric 0.00–1.00 plus a mandatory `confidence_basis` text (why this number). A confidence without a basis is rejected. Confidence is an assessment of *the claim*, not of the source file's quality; both are recorded separately (`source_quality`).

**Region:** `region_id` text, controlled vocabulary.

### 4.2 Entities (Model layer)

One generic registry table plus typed detail tables keeps the model extensible without schema churn.

- `entity` — `entity_id` (uuid), `entity_type`, `region_id`, `canonical_name` (nullable), `lifecycle` (`candidate | active | retired`), `created_at`.
- Types (initial controlled list): `district`, `landmark`, `building`, `road`, `interchange`, `bridge`, `infrastructure`, `commercial_asset`, `green_space`, `water_body`, `admin_boundary`.
- `entity_alias` — alternative/local names with `language` and source.
- `entity_geometry` — `geometry` (PostGIS, SRID 4326) **nullable**, `geometry_kind` (`point | line | polygon`), `geo_state`, `confidence`, `confidence_basis`, `precision_m` (stated uncertainty), `valid_from/valid_to`, `supersedes_id`. Multiple geometries per entity over time; never overwritten.
- `entity_attribute` — EAV rows: `entity_id`, `key`, `value_json`, `state`, `confidence`, `confidence_basis`, `valid_from/valid_to`. Examples of keys: `height_m`, `floors`, `owner`, `opened_year`, `operator`. Missing attribute = no row (unknown), **never a default value**.
- `entity_relation` — `subject_id`, `predicate`, `object_id`, `state`, `confidence`. Predicates: `within`, `adjacent_to`, `connects`, `part_of`, `serves`, `operated_by`, `faces`. Topological relations (`within`, `adjacent_to`) may be **computed** from geometries and then stored as `inferred` with the geometries cited.
- `district_registry` — canonical district list (Abuja Municipal Area Council, Garki, Wuse, Maitama, Asokoro, Central Business District, Jabi, Utako, Gwarinpa, etc.) **seeded only from a cited source**, with boundary geometry `NULL` until a boundary source is imported. *This document does not assert the list or any boundary; the names above are illustrative targets to be sourced.*

### 4.3 Evidence layer

- `source_asset` — `asset_id`, `kind` (`video | image | web_page | dataset | survey`), `uri` (nullable for local files), `sha256`, `byte_size`, `received_at`, `received_via`, `licence` / `rights_status` (default `unknown`), `depicted_region_claim`, `region_state`, `notes`.
- `scene` — `scene_id`, `asset_id`, `t_start`, `t_end`, `detection_method`, `region_claim`, `region_state`.
- `keyframe` — `keyframe_id`, `scene_id`, `t`, `image_ref`, `sha256`, `extraction_params`. Mirrors Media Foundry `DERIVED` asset provenance (source asset + transformation list).
- `observation` — `observation_id` (deterministic hash as in SCOUT), `subject_kind`, `claim`, `state`, `confidence`, `confidence_basis`, `captured_text`, `attributes_json`, `asset_id/keyframe_id` (nullable), `provenance_id`.
- `provenance` — superset of SCOUT `Provenance`: `source_url` **nullable** (required only when `collection_method` is web), `source_ref` (e.g. asset sha256), `observed_at`, `collected_at`, `collection_method`, `adapter`, `adapter_version`, `operator` (human/agent id), `raw_record_ref`, `licence`.
- `observation_support` — join: which observations support which entity/geometry/attribute/relation row, with `weight` and `note`. This is how every model value is traceable.
- `review_event` — append-only: `target_table`, `target_id`, `action` (`promote | reject | reassign_region | downgrade | verify`), `reviewer`, `basis`, `at`. Only a human reviewer id can produce `verify`.

### 4.4 Invariants (enforced in DB constraints / tests)

1. No model row without ≥1 `observation_support` row **or** a cited authoritative dataset record.
2. `state = verified` requires a `review_event.verify` with non-empty `basis`, or an imported record from a source on the approved-authority list.
3. `state = unknown` ⇒ value/geometry is `NULL`.
4. Coordinates require `precision_m`; a point with no stated precision is rejected.
5. `region_id` NOT NULL on every evidence and model row.
6. Raw evidence tables are append-only (no UPDATE/DELETE for application roles).
7. Contradictions are stored as separate rows and linked (`contradicts`), never merged silently (consistent with SCOUT README).

---

## 5. Geographic referencing policy

- CRS: **EPSG:4326** storage; metric computations in a projected CRS appropriate to Abuja (UTM zone 32N, EPSG:32632, to be confirmed in implementation).
- **No coordinate may be typed in by us from memory.** Coordinates enter only from (a) an imported, licensed dataset record, or (b) a human survey with recorded method. The agent must not "recall" the location of the National Mosque and store it.
- Video-derived positions are **never** coordinates. They are `visual_claim`s (e.g. "scene shows a three-minaret mosque with a gold dome") that can later be *matched* to a dataset entity, producing an `inferred` link with confidence, not a coordinate.
- Each geometry carries `precision_m`; imagery-matched positions inherit the dataset's precision, not the video's.

---

## 6. Video processing pipeline (Requirement 6)

### 6.1 Characterisation of the supplied file (measured)

| Property | Value |
|---|---|
| Container / codec | MP4, H.264, 640×360, ~30 fps, AAC stereo 48 kHz |
| Duration / size | 108.28 s / 19,860,136 bytes |
| SHA-256 | `7a4e045ff34f837d1f61f44a49686cae7d9d7c2618e432919b6dcb06f4650d0c` |
| Capture metadata | **None** — no GPS, device, or creation-time tags (WhatsApp recompression) |
| Filename | `VID-20261213-WA0001.mp4` (WhatsApp export, dated 2026-12-13) |

### 6.2 Provenance and reliability assessment (important)

Contact-sheet review (visual, by the author of this document, **not verified**) indicates:

- It appears to be a **phone recording of a screen/TV** (visible bezel and perspective distortion), playing a **music-video visualiser** labelled "09 / 35 — JAIYE — Olamide & FOLA", with a channel logo.
- It is **edited, colour-graded promotional footage**, not survey imagery.
- It appears to **mix locations**. Frames resemble Abuja (highway interchanges, a domed three-minaret mosque, a large granite outcrop) **and** coastal/urban scenes that resemble Lagos (bridge over lagoon, Atlantic beachfront, dense towers). Requirement 5 is therefore directly relevant: this single file cannot be assumed to be Abuja.
- **Rights are unknown** (commercial music video). Redistribution of frames in a public app or API is a legal question (O-3).

Consequence: the entire asset is registered as `region_state = unverified` with `depicted_region_claim = mixed/unknown`; each *scene* is classified separately; **no scene becomes an Abuja observation until a reviewer assigns it**, with basis. All landmark labels from this video are `inferred`, low-to-moderate confidence, capped (proposed cap 0.6 for video-only identification).

### 6.3 Stages

1. **Register** the asset: hash, size, received_via, `rights_status = unknown`. Original is stored once, read-only; never modified.
2. **Scene segmentation.** Measured: ffmpeg `scene>0.3` yields only 5 cuts, yet the footage visibly changes shot far more often, mostly via crossfades. Plan: lower threshold + minimum scene length + fixed-interval fallback; verify against a human-annotated sample. Segmentation is advisory.
3. **Keyframe extraction**: one representative frame per scene (plus optional first/last), saved with transformation parameters and hashes. Screen-moiré and perspective distortion noted as `source_quality` flags; frames are **never upscaled or "restored" by generative models** (Media Foundry Rule 3/4).
4. **Candidate landmark observations.** For each keyframe, create an `observation` of kind `visual_claim` with: a free-text description, optional candidate class (`mosque`, `interchange`, `rock_outcrop`, `tower`, …), `state = inferred` or `unverified`, confidence + basis, and `region_claim`. Detection is either human-entered or model-assisted; model-assisted output is flagged `adapter = <model id>` and is never `verified`.
5. **Review queue.** Reviewer actions: confirm class, assign region (Abuja / Lagos / other / unknown), match to a registry entity, or reject. Every action writes a `review_event`.
6. **Match to registry** (Phase 1b onward, only after reference geography exists): candidate-to-entity links are stored as `entity_relation`/`observation_support` with `state = inferred`.

Audio is out of scope (no speech-to-text available; the track is music).

---

## 7. Phased implementation plan

Each phase is independently deployable and gated. No phase deploys to production without authorization.

**Phase 0 — Decisions & scaffolding (no data)**
- Resolve open items O-1…O-6.
- Create `abuja-world-model/` skeleton: `docs/`, `schema/` (JSON Schema + draft SQL, *not under* `supabase/` so it cannot be applied accidentally), `ingest/`, `tests/`.
- Write JSON Schemas for `observation`, `provenance`, `entity`, `geometry` extending SCOUT; add contract tests (mirrors `tests/test_contracts.py`).

**Phase 1 — Registry & evidence store**
- Local-first: SQLite/GeoJSON-backed implementation of §4 so work can proceed without touching Supabase.
- Seed `district_registry` **only** from a cited source, geometry NULL until a boundary source is imported.
- Video pipeline §6.3 stages 1–3 and 4–5 (manual/assisted), producing a reviewable scenes/keyframes/observations set for the supplied file.
- Invariants §4.4 as tests.

**Phase 1b — Reference geography import**
- Import one licensed source (e.g. OSM FCT extract) as `observed` records with dataset provenance and licence; nothing `verified` automatically.

**Phase 2 — Navigable 2D map**
- MapLibre viewer in the Next.js app at an isolated route (e.g. `/abuja-world-model`), reading the Model layer through the API.
- Layers: districts, roads, landmarks, assets; styling by `state` (verified solid, inferred dashed/hatched, unknown hidden or greyed) and a confidence filter. Provenance panel on every feature.
- Requires basemap decision O-2.

**Phase 3 — Extensible 3D**
- Same data, extrusion from `height_m` **only where an attribute exists**; unknown heights render as flat footprints with an explicit "height unknown" style, never a guessed height.
- Scene-graph abstraction so a different renderer can be swapped in.

**Phase 4 — ALAGBARA integration API**
- See §9. Read-only first.

**Phase 5 (deferred)** — commercial-asset ingestion (e.g. venues from `pulse-l1`, retail outlets from field surveys) under the same provenance rules.

---

## 8. Security, governance and compliance

- **Authorization boundary:** no destructive operations, migrations, or deployments without explicit approval. Migrations are authored as reviewed files and applied only on instruction.
- **RLS:** AWM tables are **read-restricted and write-restricted**: no anonymous insert (contrast with the existing field-evidence policy). Writes via service role or authenticated reviewer role; model-layer reads exposed through a narrow view/API.
- **Separation:** AWM uses its own schema (`awm`) and never touches `himma-foods-crm`, existing `cases`, or `pulse-l1` tables. Matches the existing comment "strictly separate from himma-foods-crm".
- **Secrets:** none in repo; keys via env (`.env.example` pattern already used).
- **Rights & privacy:** imagery rights tracked per asset; drone/aerial imagery of private property and people may raise privacy concerns; keep faces/plates out of derived data (O-3).
- **Auditability:** append-only evidence + `review_event` give a full lineage from any API response to a source file hash.
- **No generative substitution:** consistent with Media Foundry doctrine, no AI-generated imagery or terrain is presented as real Abuja data.

---

## 9. ALAGBARA integration API (design)

Shaped to the Capability Request contract in `alagbara/…/alagbara-formal-contracts.md` (named capability from a fixed enum, input, context, authorization context, resource scope, audit level). **AWM is a read capability provider; it makes no decisions.**

Capabilities (fixed enum):
`awm.entity.lookup`, `awm.entity.search`, `awm.spatial.within`, `awm.spatial.nearby`, `awm.district.summary`, `awm.provenance.trace`, `awm.coverage.report`.

Every response envelope:

```json
{
  "model_version": "awm-2026-12-13.1",
  "data": [ ... ],
  "evidence_summary": {"verified": 0, "inferred": 0, "unknown": 0},
  "items": [{
    "entity_id": "...",
    "fields": {"height_m": {"value": null, "state": "unknown"}},
    "provenance_ref": "...",
    "confidence": null
  }],
  "caveats": ["..."]
}
```

Rules: unknowns are returned explicitly as `unknown`, never omitted or defaulted; `inferred` data can be excluded with `min_state=verified`; responses include `model_version` so ALAGBARA decisions can cite exactly what they relied on; `awm.provenance.trace` resolves any value back to source asset hash and review events. Write capabilities are **not defined** in this phase.

Transport: Next.js route handlers under `/api/awm/*` (matches host repo), versioned (`/v1`), OpenAPI spec produced in Phase 4.

---

## 10. Risks

| # | Risk | Mitigation |
|---|---|---|
| R1 | Supplied video is an edited, mixed-location screen recording; mislabeled scenes pollute the model | Asset and scene region default `unverified`; human review gate; confidence cap; Requirement-5 filter |
| R2 | Temptation to "fill in" coordinates/heights to make the map look complete | Invariants 3–4; no coordinate input without source; unknown rendering style |
| R3 | Rights to music-video footage | `rights_status` tracked; keep derived frames internal until cleared (O-3) |
| R4 | OSM ODbL share-alike and tile-usage policies | Licence decision before import (O-2) |
| R5 | PostGIS unavailable on target Supabase project | Local-first Phase 1; swap persistence behind a repository interface |
| R6 | Scope creep into commercial intelligence | Phase 5 deferred; API read-only |
| R7 | Auto-recognition overconfidence | `verified` reserved for humans/authoritative data; model output max `inferred` |
| R8 | Overlapping repos (`pulse-l1` venues, Lagos-seeded) leaking into Abuja | Separate schema, `region_id` mandatory |

---

## 11. Open items requiring decision

- **O-1** Is PostGIS enabled (or enable-able) on the intended Supabase project, and may a dedicated `awm` schema be created there? (Not checked; no Supabase project was queried.)
- **O-2** Approved reference/basemap sources and their licences (OSM extract? Overture? official Nigerian boundary data?). Who counts as an "approved authority" for `verified`?
- **O-3** Rights position for the supplied video and any frames derived from it; is it internal-evidence-only?
- **O-4** Who are the authorised human reviewers (identity model for `review_event`)?
- **O-5** Should AWM sit permanently in `alagbara-intelligence`, or be extracted to its own repo later? (Proposed: host now, keep module boundaries clean.)
- **O-6** Preferred stack confirmation: MapLibre + PostGIS + Next route handlers + Python ingestion.

---

## 12. Acceptance criteria for this deliverable

- [x] Repositories inspected before any implementation; no existing files changed.
- [x] Architecture, data model, dependency assessment and phased plan produced.
- [x] Verified / inferred / unknown separation designed in as database-level invariants.
- [x] Abuja vs Lagos separation designed in; supplied video flagged as mixed/unverified.
- [x] No coordinates or asset attributes asserted.
- [ ] Approval of O-1…O-6 and of Phase 0 scope (**awaiting you**).

## 13. Recommended next step

On approval, begin **Phase 0** only: skeleton, JSON Schemas extending SCOUT, contract tests, and a local-first evidence store, plus registering the supplied video (hash, rights `unknown`, region `unverified`) and extracting scenes/keyframes into the review queue. Nothing deployed; nothing applied to Supabase.
