# AEP TGIS data provenance and storage

## Source attribution

Exporter: [AEP dock2str](https://github.aepsc.com/s268548/dock2str), an independent Python/ArcGIS Pro project identified by the user as the internal TGIS/Esri-to-circuit-GeoJSON exporter. Intended separate checkout: `AEP/Workbench/projects/dock2str/`. The corporate hostname was unavailable on 2026-11-30; code, exporter revision and numeric type domains have not been inspected. This is attribution based on the supplied source, not a claim of verified authorship, licensing or official data classification policy.

Pipeline: internal TGIS / Esri → dock2str → original per-dock/per-circuit GeoJSON → local Flightline scene packages and mission drafts. OSM attribution stays separate; AEP structure exports are not OSM data and must not be contributed to OSM/public services.

User-requested handling: highest AEP confidentiality. Local development sign-in does not establish enterprise identity or an approved production security boundary. No upload, deployment or public distribution is authorized.

## Storage and management

All real data and derivatives belong outside both Git repositories:

```
AEP/Data/confidential/dock-planning/
  dock-index.json             Stable hardware ID → memorable folder; filename routing
  catalog.json                Lightweight navigation index; no structures
  docks/IM-003_Twin-Branch/
    source/<circuit>.json     Unchanged source GeoJSON
    missions/generated/      Generated mission JSON
    missions/saved/          Versioned edited/combined mission JSON
    previews/generated/      Generated preview GeoJSON
    previews/saved/          Saved preview GeoJSON
    scene.json               Per-dock scene package
    manifest.json            Generated + saved mission list
    provenance.json          Source hashes, source attribution and stable dock ID
  _legacy-layout/            Previous layout retained for rollback; not actively served
```


Run `node Workbench/scripts/package-confidential-dock-scenes.mjs` from AEP to rebuild packages from the local preparation inputs. The mission builder also calls the packager after generation. Source hashes make the exact imported circuit files traceable. Record dock2str commit, extraction time, source layer/version, CRS and domain legends when available; do not invent missing values. For repeat deliveries, retain immutable dated source snapshots in approved storage before replacing active inputs. No retention period is assumed here.

## Runtime lifecycle

Startup requests only lightweight catalogs. `/api/dock-scene?dock=<id>` serves the selected dock, behind the existing session check, with no-store/private headers. ID validation restricts the request to a dock package; no arbitrary paths or source-file listing. Source originals are never a static route. Mission previews are requested individually when selected.

Switching docks aborts pending scene requests and replaces previous structure data. Leaving dock mode disposes geometry/materials, removes private circuit arrays and manifest entries from the scene's active data, clears generated exports and DOM choices, and lets weak-cache entries be collected. This does not promise immediate browser garbage collection or erase a mission deliberately loaded in the separate planning panel.

## Supplied versus predicted

Source XY and raw properties remain attributed to AEP/dock2str. Heights, material variants without confirmed domains, crossarms, attachments, sag, connections and transfer clearances are predicted/assumed. Scene styling does not change flight waypoints. No engineering clearance or validated Esri Utility Network topology is asserted.

## Git and historical files

Ignore raw exports, confidential packages, logs and generated AEP missions. Commit generic importer/renderer code, schemas, synthetic tests and provenance documentation, not confidential values. `.gitignore` does not untrack existing files or purge past commits.

Legacy tracked files requiring an explicit repository cleanup include Flightline's `public/gis/dock-assets.json`, the Ohio draft ZIP, `ohio-missions/circuit_265454.*`, `wyoming-295982-first-two.*`, and combined previews. The companion repository also tracks a reference mission and two flight CSVs under `data/`. New ignore rules protect future additions; these existing index/history entries remain until separately untracked/removed. Preserve local copies before cleanup, examine other clones/releases, and coordinate any history rewrite with repository owners. Fleet builds explicitly exclude the legacy combined inventory, Ohio mission folder and draft ZIP, so rebuilding does not redistribute those tracked source copies. No history rewrite, staging, commit or push is performed by this change.

Dock shorthand uses the existing SOC station registry: region-number plus station (I_M normalized to IM). Missing regional numbering is explicitly UNASSIGNED rather than invented. Hardware IDs remain the stable identity, independent of folder display names. Save mission profile persists to the selected dock’s missions/saved folder; Download current draft also attempts that local save. Saved missions can be reopened in the planner. Each save is a new version, never a silent overwrite. Same-origin authenticated POST, bounded payload size, validated dock/origin and serialized index updates protect the local store; no Skydio write API is called.
