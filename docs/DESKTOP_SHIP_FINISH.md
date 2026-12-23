# Desktop interior finishes

The public desktop walk applies the illustrated guide to the existing prepared ship. Deck 0 is the Keel Club below Deck 1. The approved Deck 2 Arrival Hall remains the reference for the other Ocean Liner interiors.

| Deck | Default finish |
| --- | --- |
| 0 | Ocean Liner |
| 1 | Flight Test |
| 2 | Ocean Liner |
| 3 | White Refit |
| 4 | Flight Test |
| 5 | White Refit |
| 6 | Ocean Liner |
| 7–12 | White Refit |
| 13–16 | Ocean Liner |
| 17–19 | Observatory |
| 20 | Flight Test |

The register names 450 individual rooms. Room assignments take precedence over deck defaults. Residential cabins use White Refit. Seventeen protected IDs retain their interiors. Where specified in the guide, these spaces receive an entrance treatment or a small furniture accent. Deck 2 keeps its finished rooms and all 20 previously fitted escape craft.

## Architecture

1. Import the approved rollout and deck plan with `node scripts/import-ship-finish-register.mjs <plan-directory>`.
2. Bake the Pass 2 material plates with `node scripts/bake-ship-guide-plates.mjs <finish-system-directory>`. It uses the same geometry emitter, palettes, service covers and ceiling standard as the illustrated kit.
3. With the current `output/leo-interior-v02/layout.json` available, run `node scripts/bake-ship-finish-zones.mjs` and `node scripts/bake-ship-guide-apertures.mjs`. The image and measured aperture data are checked in for ordinary builds.
4. Use `scripts/walk-page.mjs` to package the prepared walk as usual. Only a desktop visitor requests the new survey and art files.

Existing faces carry the panel fields. A deck-wide coordinate system keeps the pattern continuous across partitions. The native finish name, room owner, material transparency and room mask determine what to change. An opaque partition can have the source name `V2_glass_wall`. The name alone does not identify an optical pane.

Casings follow the surveyed inner corners of each window, including the taper and pitch of the hull. Door casings stay outside the clear aperture. Shallow ceiling ribs intersect the actual flat underside at three cross-sections, which keeps them clear of holes and low soffits. Printed distant detail and native glass remain when small close-range fittings leave the view.

## Furnishings and gardens

Public fittings, flight hardware and service furniture reuse the room's own finish. The service-room tests check 130 occupied wall bays and their precomputed collision geometry. Each of the residential cafés keeps its own identifying feature. Stair treatments retain the native steps and handrails. Landings and balconies have separate rules.

The main atrium uses the arrival garden's moving sky on the native roof. Existing planted areas use the shared leaf atlas, with detailed foliage nearby and simpler silhouettes at distance. Keel palms, cabin planters, food-growing areas and the upper gardens have independent checks. The protected blossom, Hydro-Nip installation and decorated winter tree retain their authored forms.

## Checks

- `node scripts/check-ship-interior-finish.mjs` verifies the room register, ownership cases and aperture survey. An optional capture directory adds checks on the submitted material roles and all 21 native walkthrough locations.
- `node scripts/check-ship-fixture-finish.mjs --native=<prepared-world-directory>` checks real prepared geometry and fixture ownership.
- `node scripts/check-ship-garden-finish.mjs <prepared-world-directory>` checks vegetation and the roof against the native package.
- Compare reference and candidate from identical camera positions. Include an interior- and exterior-facing twin, a single cabin, both bridge helms, both sides of a window and the roof from the upper bridge. Check privacy, a lift ride and the stair approach independently.
- Keep the phone's prepared scene and art requests unchanged. Private local screenshots and review packages do not imply a production release.
