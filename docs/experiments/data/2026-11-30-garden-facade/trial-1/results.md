# Desktop garden and facade clipping — trial 1

On the desktop main camera, draw-only geometry clips 64-triangle blocks against four padded camera side planes, retains front-sided index pairs when either face could be visible anywhere in a 16 m eye cell, and clips whole hanging-garden instances by their bounds. Surviving intervals stay in original order within at most one native multi-draw per original submission. Folded tower and planter rows preserve original matrix heads, instance order and palette data.

The worst-view triangle sum fell 5.177%. The trial missed these gates — raw draw sum, per-place repeated draws, per-heading CPU.

| Measurement | Switch off | Switch on |
|---|---:|---:|
| Sum of worst triangles at 270 places | 1,327,479,175 | 1,258,760,964 |
| Maximum triangles | 11,831,943 | 11,569,555 |
| P90 triangles | 10,594,131 | 10,205,050 |
| Sum of worst draws | 35,903 | 35,980 |
| Same sum with every positive-place repeat substituted | 35,919 | 35,934 |
| Median full callback CPU, ms | 5.700 | 5.900 |
| P90 full callback CPU, ms | 8.300 | 8.500 |
| Median heavy-place frozen CPU, ms | 7.000 | 7.400 |
| Median heavy-place frozen GPU, ms | 5.219 | 5.393 |

Two High desktop pages measured all eight headings at all 270 places at 1920 × 1080. Triangles fell at 2,012 headings, tied at 139 and increased at 9. The median paired CPU change was 0.100 ms. CPU time rose at 1,172 headings. [All 2,160 heading pairs](directions.csv)

The repeat included the 13 places with positive raw draw differences and their preceding arrivals. The following places still gained more than two calls. [Per-place counts and repeats](places.csv)

- Parcels (Deck 6) rose from 175 to 184 draws (+9).
- Laundry (Deck 7) rose from 175 to 210 draws (+35).
- Laundry (Deck 8) rose from 195 to 224 draws (+29).
- Linen (Deck 8) rose from 171 to 194 draws (+23).

## Frozen images and GPU timings

Forty-three same-page switch comparisons changed 0 pixels over 24 RGB levels in total. The worst view changed 0.000000%. The repeated frozen off control had 0 above-threshold pixels (worst 0.000000%). Restoring off had 0 (worst 0.000000%). Two separate off page loads had 381,910 (worst 3.97830%). [All 43 frozen views](frozen-views.csv)

We opened every ranked off/on crop. The promenade bridge, thin railing, decorated tree and distant terraces align in 32. The Reading Room’s hanging leaves, central trunk and white ramp align in 23. The telescope barrel, pink wireframe marker and wall posters remain visible in 13. The balcony corner, distant glass and hanging planters align in both garden-overlook angles, 41 and 43. The Quiet Grove’s teal benches and curved balustrade in 01, the repair studio’s tools and window frames in 02, the arcade scoreboard and cabinets in 03, the lift signs and row of planters in 04, and the training room’s monitor edges, doorway and distant stairs in 05 retain their outlines. No inspected object disappeared, popped or changed silhouette. All 43 full images had zero pixels above a 24-channel difference, so the kit used its central crop and broke ranking ties at a difference above 8. [Ten inspected crops](crops/ranked-crops.md)

Chrome returned 225 valid timer samples per state across 25 heavy places. GPU time fell at 10 and rose at 15. The median paired difference was 0.140 ms.

## Checks

The scoped garden fixture passed for stable index order, front-face pairs, the first submitted frame after a camera turn, folded matrix heads and instance textures, original source indices, and the switch, shadow, alternate-camera and changed-material fallbacks. check-draw-runs, check-cabin-batches, check-pixel-switches and check-walk-start passed. check-anchors passed with 5,299 frames, 149 modules, 3,200 placement sites and 364 ownership modules after re-signing only src/walk/main.public.js. No colliders, walkable floors, prepared geometry assets or atrium-sight inputs were modified.
