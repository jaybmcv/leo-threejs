# Desktop deck finishes — trial 2

The load-time builder appends a complete second index stream. Each source that passes material, seam, component, floor-witness and geometry checks has a reduced representation within 5 mm. Other index spans are copied in original order. As the camera moves, the desktop folded draw selects reduced sources beyond 8 metres only when the projected displacement is at most 0.25 pixels. Adjacent eligible sources use one contiguous command in the complete stream. Partial spans and ordinary single draws use original indices.

The worst-view triangle sum fell 7.877%. The trial missed these gates — raw draw sum, per-place repeated draws, per-heading CPU.

| Measurement | Switch off | Switch on |
|---|---:|---:|
| Sum of worst triangles at 270 places | 1,327,473,118 | 1,222,905,897 |
| Maximum triangles | 11,831,943 | 10,885,620 |
| P90 triangles | 10,594,131 | 10,066,988 |
| Sum of worst draws | 35,933 | 35,955 |
| Same sum with every positive-place repeat substituted | 35,976 | 35,893 |
| Median full callback CPU, ms | 5.900 | 5.900 |
| P90 full callback CPU, ms | 8.600 | 8.500 |
| Median heavy-place frozen CPU, ms | 7.300 | 7.400 |
| Median heavy-place frozen GPU, ms | 5.463 | 5.412 |

Two High desktop pages measured all eight headings at all 270 places at 1920 × 1080. Triangles fell at 2,091 headings, tied at 59 and increased at 10. The median paired CPU change was 0.000 ms. CPU time rose at 864 headings. [All 2,160 heading pairs](directions.csv)

The repeat included the 9 places with positive raw draw differences and their preceding arrivals. The following places still gained more than two calls. [Per-place counts and repeats](places.csv)

- The Listening Room · bow café (Deck 10) rose from 236 to 239 draws (+3).

## Frozen images and GPU timings

Forty-three same-page switch comparisons changed 3 pixels over 24 RGB levels in total. The worst view changed 0.000048%. The repeated frozen off control had 0 above-threshold pixels (worst 0.000000%). Restoring off had 0 (worst 0.000000%). Two separate off page loads had 363,714 (worst 2.82007%). [All 43 frozen views](frozen-views.csv)

I inspected the ten ranked side-by-side crops and their 21 native-detail pairs. Each of the first three views has one pixel differing by more than 24 levels, on the service gallery frame, pale atrium surface and ceiling light respectively. The stair treads and thin handrails on the promenade retain their outlines. The food court chairs, café garden rail and canopies, overlook glass and hexagonal floor, and stacked planting and rail details opposite the learning commons remain visible in both states. I saw no silhouette shift, missing detail or visible pop. [Ten inspected crops](crops/ranked-crops.md)

Chrome returned 225 valid timer samples per state across 25 heavy places. GPU time fell at 15 and rose at 10. The median paired difference was -0.058 ms.

## Checks

The index-submission fixture passed 109 exact comparisons, including mixed and partial ranges. On three real prepared geometries it reduced the uniform far command counts from 51 to 1, 2 to 1 and 3 to 1. All 31 band-merge, 16 owner-bake and 16 carry checks passed, alongside draw-run and anchor checks. Anchors covered 5,299 frames, 3,200 placement sites and 364 active v2 ownership modules. Floor witnesses keep their original oriented triangle and colliders retain the original geometry. The owner key identifies the alternate geometry, replaceable sources are excluded from baked occluders and hide-target bounds enclose both streams. Shipping this proof would require a new atrium sight bake.
