# Desktop garden and facade clipping — trial 2

Eight immutable eye-region index streams replace the live per-cell index rewrites. A source-order bounds tree gathers visible blocks and plant instances. The static garden stream drops 99,116 exact duplicate-position triangles under its original undeformed shader. Every prepared direct or packed draw stays within 512 native subcommands. A wholly omitted native call contributes exactly one skipped draw to the existing dense-view test and preserves the floor-blocker notification.

The worst-view triangle sum fell 5.448%. The trial missed these gates — per-place repeated draws, per-heading CPU.

| Measurement | Switch off | Switch on |
|---|---:|---:|
| Sum of worst triangles at 270 places | 1,329,439,969 | 1,257,011,652 |
| Maximum triangles | 11,831,943 | 11,525,403 |
| P90 triangles | 10,599,594 | 10,141,706 |
| Sum of worst draws | 35,952 | 35,930 |
| Same sum with every positive-place repeat substituted | 35,941 | 35,869 |
| Median full callback CPU, ms | 5.900 | 6.100 |
| P90 full callback CPU, ms | 8.600 | 8.800 |
| Median heavy-place frozen CPU, ms | 7.300 | 7.500 |
| Median heavy-place frozen GPU, ms | 5.242 | 5.381 |

Two High desktop pages measured all eight headings at all 270 places at 1920 × 1080. Triangles fell at 2,015 headings, tied at 139 and increased at 6. The median paired CPU change was 0.100 ms. CPU time rose at 1,185 headings. [All 2,160 heading pairs](directions.csv)

The repeat included the 9 places with positive raw draw differences and their preceding arrivals. The following places still gained more than two calls. [Per-place counts and repeats](places.csv)

- Main galley (Deck 3) rose from 66 to 71 draws (+5).
- Parcels (Deck 7) rose from 182 to 199 draws (+17).

## Frozen images and GPU timings

Forty-three same-page switch comparisons changed 0 pixels over 24 RGB levels in total. The worst view changed 0.000000%. The repeated frozen off control had 0 above-threshold pixels (worst 0.000000%). Restoring off had 0 (worst 0.000000%). Two separate off page loads had 257,351 (worst 3.34780%). [All 43 frozen views](frozen-views.csv)

In view 32 the ornamented tree, glass bridge supports, distant openings and foreground planter keep their outlines. In 29 the stair treads, tree trunks, planter leaves and white sculpture align. In 23 the hanging leaves and the ramp winding around the trunk align behind the glass. In 13 the telescope rim, pink target and two posters match. In 43 the thin handrail turns the same corner and the overhead vines and railing-side leaves remain continuous. In 30 the far floor openings, balcony ends, stairs and foreground canopy match. In 03 the arcade displays, seats and dark hexagonal floor match. In 33 the glazed balcony stack, reflection-lake sign, pond reeds and distant promenade edges align. In 01 the white balustrade and its bridge, broad leaves and teal chairs retain their shapes. In 02 the pieces on the workbench, stool, glass mullions and cabinet line up. No crop showed a missing feature, visible pop or changed silhouette. [Ten inspected crops](crops/ranked-crops.md)

Chrome returned 225 valid timer samples per state across 25 heavy places. GPU time fell at 10 and rose at 15. The median paired difference was 0.167 ms.

## Checks

Checked 2,160 headings for each setting and nine positive-draw repeats. Opened all ten official lossless comparison crops. All 43 views completed on both loads with pinned camera replay and nine valid GPU pairs at each of 25 heavy places. Source checks covered original draw order and packed head/instance matrices, current camera on the first draw after a turn, exact duplicate positions, all eight regions, source-order plant bounds matching the linear test across 12,960 decisions, out-of-region, changed-material, auxiliary-pass and URL-off fallbacks, exact skipped-demand and floor witness accounting. Garden, draw-runs, cabin batches, quad facing, pixel switch and walk startup checks passed. Anchors passed for 5,299 frames, 149 modules, 3,200 placement sites and 364 active v2 modules. Only src/walk/main.public.js needed re-signing. Render-only index atlases leave original geometry and the atrium sight bake intact.
