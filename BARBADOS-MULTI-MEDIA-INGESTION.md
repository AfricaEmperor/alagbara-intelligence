# Barbados Multi-Market Intelligence — Multi-Media Ingestion v0.2
## Mission
Ingest any media or evidence format into the intelligence environment. Media is an entry point; ingestion converts raw material into traceable evidence and reusable intelligence objects.

## Media families
- Text: TXT, Markdown, DOC/DOCX, PDF, HTML, email, notes, transcripts
- Images: JPG/JPEG, PNG, WebP, GIF, TIFF, SVG, screenshots, scans, maps, diagrams, charts, posters, flyers, receipts, signage
- Audio: MP3, WAV, M4A, AAC, OGG, FLAC, voice notes, interviews, podcasts, music, ambient audio
- Video: MP4, MOV, MKV, WebM, livestream/VOD clips, reels, shorts, authorized recordings
- Social/platform: public posts, captions, comments, public pages, URLs, threads, metadata, engagement snapshots
- Web: sites, news, blogs, forums, directories, public listings, snapshots
- Documents/data: PDF, Office, CSV, XLS/XLSX, JSON, XML, YAML, database exports, registries
- Geospatial: GeoJSON, KML/KMZ, GPX, geotagged photos, coordinates, maps, aerial imagery
- 3D/CAD/BIM: GLB/GLTF, OBJ, STL, IFC, DWG/DXF (tool-dependent), point clouds, renders, plans
- Communications: authorized email/chat exports, meeting notes, contact cards, field records
- Events/field: observations, event calendars, photos, audio, video, flyers, ticket pages, venue capture
- Archives: ZIP, TAR, folder bundles, mixed-media dossiers, manifests
- Sensor/other: authorized telemetry, operational logs, public datasets, time series

## Canonical intake fields
Source/origin, source URL or file identifier, media type, title/description, capture/observation time, ingestion time, territory, market branch, related entities, access basis, sensitivity, checksum/dedup key, processor, processing status, extracted artifacts, evidence references, reviewer.

## Pipeline
1. CAPTURE (upload, URL, field, connector, archive)
2. REGISTER (source record, timestamp, provenance, permissions, checksum)
3. CLASSIFY (media type, market, territory, sensitivity, access)
4. EXTRACT (OCR, transcription, captions, metadata, tables, frames, entities, geospatial, structure)
5. NORMALIZE (canonical text, time, location, entities, currency, units)
6. ENRICH (entity resolution, context, cross-source links, signals)
7. EVIDENCE (atomic claims with source anchors and confidence)
8. REVIEW (verify, corroborate, contradict, reject, or unknown)
9. MATERIALIZE (timeline, map, entity profile, network, market model, mission, opportunity)
10. CONTROL (access, sensitivity, retention, deletion, audit)

## Source anchoring
Extracted content is not automatically fact. Preserve source anchors (page, paragraph, timestamp, frame, spreadsheet cell, coordinate, record ID). Separate source statement, observation, interpretation, hypothesis and verified fact. Preserve uncertainty, contradictions, and original files.

## Permissions & security
Only ingest public, user-provided, or lawfully authorized material. Respect privacy, consent, copyright, confidentiality, platform restrictions, retention, and law. No covert access, credential harvesting, spyware, control bypass, or sensitive personal data processing without a valid basis. Apply least privilege and review.

## Prototype boundary
The v0.2 page is a media catalog and browser-session file staging UI. It does not upload to durable storage, run OCR/transcription/video extraction, create database records, or execute enrichment.
