# Changelog

## Local confidential dock imports — 2026-11-30

- Added local-only confidential structure inventory and section draft integration; source and derived files stay outside repositories/builds.
- Added review labels, explicit assumed geometry, dock popup/return waypoints and radius exception flags. No deployment, upload or scheduling.


Changes describe the current local workspace; they do not imply deployment or flight qualification.

## Unreleased — 2026-11-23

### Added
- Fictional Gulf-to-Texas hurricane in Review, with six-hour progression, distinct simulated recorded/forecast tracks, assumed corridor and three comparison/replay views.
- Local terrain display for Amos and Jacksons Ferry, using 3-mile DEM clips and bundled 256 × 256 display grids.
- Satellite/aerial imagery draped over elevation meshes, dock-relative heights and a terrain loading status.
- Direct dock links through the shared Flightline shell.
- Project-specific agent guidance and local workspace documentation.

### Changed
- Review uses one compact disaster dropdown for all demos, historical events and live NWS alerts; removed the separate demo buttons and status strip.
- Hypothetical tier sites now fill geographic coverage gaps within AEP states instead of reusing existing dock positions. New centers avoid current 3-mile dock ranges and earlier enabled tier coverage.
- Shared workflow uses Planning, Simulations, Operations and Review rather than separate platform modes.
- Dock and fixed-wing Profile contexts share Mission, SOCC, Span and Asset views.
- Follow is a labeled action in the map playback toolbar.
- Deconflict can open from Planning without creating or saving a mission.

### Fixed
- Storm scenario controls wrap within the available map width and reserve space for Layers and Tasks instead of overlapping other controls.
- Local server permits the two terrain JSON assets; failed loads no longer silently appear as valid flat terrain.
- Background plane no longer hides terrain below dock elevation.
- Dock focus is synchronized after the embedded map loads.

### Limits
- Terrain is a visualization only: exported waypoint heights are unchanged; terrain, wire and flight-clearance validation are not implemented.
- Historical imagery, modeled assets, simulated operations and recorded telemetry retain distinct provenance.
- Local development login and the configurable OIDC adapter live in the companion skydio-dark server; corporate identity integration still requires provider registration and approval.

Circuit selection buffers now dissolve overlapping span capsules into one continuous boundary per selectable circuit section, with uniform fill and no internal endcap outlines. Holes and disconnected components are retained; click selection still uses the original centerline distances.

Dock scenes now render predicted wood/steel pole, H-frame, braced portal and lattice variants, three schematic conductors with parabolic sag, insulators and one assumed shield wire. Numeric source type codes are not decoded without a legend: unknowns use neutral poles. Structure types menu allows local code-to-variant assignments (only mappings stored in browser); explicit standard descriptions supply automatic matches. Dimensions, attachment count, material, sag and flat bases are display assumptions, not clearance or flight inputs. Circuit buffers have stronger distinct fills and outlines.

Dock entry keeps Profile collapsed. Explicit circuit selection or a mission preview opens Profile; background structure loading and the default circuit do not.

View switching: dispose dock GPU geometry and preview/recorded layers on exit, ignore duplicate dock focus, cancel stale circuit preview responses, skip the embedded legacy map rendering, deduplicate inventory messages and slow hidden polling. Fixed-wing sensor overlays pause in dock view; background-tab rendering pauses and dock/fleet rendering is capped around 30 fps. Shared map and inventory data remain available for return navigation.

Selecting a dock circuit highlights its polygon in gold and dims other circuit polygons and schematic assets to muted context; all remain clickable. Before selection, circuit colors remain visible for discovery.

Confidential dock mission defaults include next-span 1× and next-tower 2× look-ahead captures, taken from the existing departure point (including the dock popup), with no intermediate photo stop. Regenerated local drafts and imported planner presets retain this enabled setting.

Selected-dock Operations now shows the assigned aircraft from the existing read-only Skydio Live Telemetry stream: live/last-known position, bounded session trail, battery, speed, separate HAL/AGL, mission state and completed waypoint progress when supplied. Follow is optional. No extra upstream polling or flight-control commands. Stale samples are labeled after 15 seconds; missing mission/altitude fields remain unavailable. No live video is embedded.

Multi-circuit dock planning: select a section and Add circuit to mission, repeat, reorder/remove entries in Mission circuits, then Plan selected. In the planner, Preview mission and Download current draft generate one payload with shared dock departure/return. Coincident XY targets are deduplicated, source circuit/structure IDs retained, and selected ordering preserved (split return reverses the outbound pass). Between-circuit transfers climb at departure to at least the configured dock/crossing altitude before cruising and descending at the next capture location. These are unverified takeoff-relative transfer assumptions, not terrain/obstacle clearance or battery validation; no conductor topology is created between different circuits. All selection/combination stays local.

- Added dock2str attribution and private per-dock scene packages with source hashes. Startup catalogs exclude structure geometry; switching away releases active dock data. Added confidential-data ignore rules; documented existing tracked files/history as outstanding cleanup, without altering index/history.

Dock folders now use region-number_station names, e.g. IM-003_Twin-Branch. Original sources, generated missions/previews, saved edits/combined missions and provenance are co-located. Stable dock IDs map to these folders through the private index. Save mission profile persists a new local version; Download also attempts persistence, and saved missions can be reopened from the planner. Previous layouts are retained in a private rollback archive.
