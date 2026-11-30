# AGENTS.md — Flightline / drone-sim

## Scope and ownership

Read `README.md` and `docs/GIS_SPEC.md` first. This is an independent, proprietary git repository inside the AEP workspace. Preserve its license and third-party notices. The AEP root is not a git repository. Do not commit, push, publish or deploy unless the user requests it.

This checkout owns the Three.js scene and fixed-wing simulation. The shared shell, dock mission generator, SOC/weather/FAA requests and sign-in server live at `../Workbench/projects/skydio-dark`. Do not copy secrets or server credentials into this client repository. Respect AEP/Overview/Circaevum IP boundaries; Circaevum changes require explicit scope.

## Working map

- `src/fleet/`: scene, dock context, Profile, playback, mission review and UI.
- `src/gis/`: shared coordinates, optics, imagery and dock DEM sampling.
- `public/gis/`: data copied into the fleet build; preserve provenance and avoid real secrets or unnecessary private data.
- `public/gis/terrain/{amos,jacksons-ferry}.json`: compact display grids, not source-resolution DEMs.
- `docs/GIS_SPEC.md`: shared coordinate and interaction contract.
- `tests/`: meaningful geometry and behavior checks.
- `scripts/`: data preparation and standalone build utilities.
- `dist-fleet/`: generated embedded scene; `dist/`: separate standalone sandbox build. Edit source, then build.

## Local workflow

1. Use Node >=22.12 and `npm ci` for dependencies.
2. Run `npm run build:fleet` for the shared Flightline scene (includes TypeScript checking).
3. Start the companion server with `npm start` in skydio-dark; use http://127.0.0.1:8765/flightline.
4. Verify an accessible local browser preview before sharing its URL. Keep it updated. The user is the primary feature reviewer; avoid broad audits unless requested.
5. Run `npm test` for relevant planning/geometry changes. Use `npm run build` for standalone sandbox changes. Do not regenerate unrelated standalone artifacts automatically.

## Product behavior

Keep four workflow modes: Planning, Simulations, Operations, Review. Select states on the map, then docks/aircraft. Keep Follow/playback as map overlays, Layers at upper left, and Profile expandable from the bottom. Avoid adding header rows or obstructing the map. Deconflict is optional within Planning, available without a saved mission, and must not open automatically on save.

Prefer shared Three.js/GeoJSON infrastructure and offline-capable data. Do not invent topology, measured heights, defect evidence, completed flights or telemetry. Simulations and predicted structures must be labeled. OSM attribution and uncertainty stay visible in appropriate data documentation.

## Terrain and flight references

Amos is X10Dock-h45k; Jacksons Ferry is X10Dock-95t7. Original clips/metadata live in `../Data/elevation/`, and original downloaded GeoTIFFs are in the companion project's data directory. Radius is 3 statute miles, not nautical miles. Maintain axis order, source CRS, units, NoData and the sampled dock-height reference.

Terrain currently modifies raster meshes only. Do not silently convert takeoff-relative waypoints to terrain-relative flight plans. Source vertical datum is unverified. Keep display interpolation separate from clearance checks. A bare-earth DEM cannot establish tower/wire clearance. Terrain requests must be permitted by the companion server's explicit static-path allowlist; failures must be visible, not silently called valid flat terrain.

## Documentation and changes

Update README and CHANGELOG for user-visible behavior or data/operating changes. Keep changes within the requested scope and preserve other work in dirty checkouts. Do not add authentication to static public demos as if it protects downloaded data: real access enforcement belongs on the companion server and its APIs.
