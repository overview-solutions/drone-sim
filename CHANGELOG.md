# Changelog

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
