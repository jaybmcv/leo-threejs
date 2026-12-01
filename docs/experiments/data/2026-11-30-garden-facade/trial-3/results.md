# Desktop garden and facade clipping — trial 3

Each native garden or facade draw accepts up to 256 subcommands. A direct front-sided facade accepts up to 16. The lists bridge the smallest hidden gaps with original indices to stay within those limits. Identical camera, source, preset index stream, material, transform, member order and instance-window inputs reuse the final native arrays. Prepared sources receive their own draw callback. Immutable region indices, source-order plant bounds and exact skipped-call accounting carry forward from trial 2.

The worst-view triangle sum fell 5.226%. The trial missed these gates — raw draw sum, per-place repeated draws, per-heading CPU.

| Measurement | Switch off | Switch on |
|---|---:|---:|
| Sum of worst triangles at 270 places | 1,327,512,535 | 1,258,142,992 |
| Maximum triangles | 11,831,943 | 11,525,403 |
| P90 triangles | 10,594,131 | 10,149,237 |
| Sum of worst draws | 35,907 | 35,965 |
| Same sum with every positive-place repeat substituted | 35,994 | 35,958 |
| Median full callback CPU, ms | 5.800 | 6.000 |
| P90 full callback CPU, ms | 8.400 | 8.800 |
| Median heavy-place frozen CPU, ms | 7.200 | 7.400 |
| Median heavy-place frozen GPU, ms | 5.126 | 5.234 |

Two High desktop pages measured all eight headings at all 270 places at 1920 × 1080. Triangles fell at 2,014 headings, tied at 140 and increased at 6. The median paired CPU change was 0.300 ms. CPU time rose at 1,556 headings. [All 2,160 heading pairs](directions.csv)

The repeat included the 14 places with positive raw draw differences and their preceding arrivals. The following places still gained more than two calls. [Per-place counts and repeats](places.csv)

- Linen (Deck 7) rose from 174 to 194 draws (+20).
- Neighborhood 1 sky garden (Deck 17) rose from 212 to 217 draws (+5).

## Targeted CPU repeat

The repeat covered all eight headings at the eight places with the largest raw CPU increases and at every place over the repeated draw limit. That gave 80 headings at 10 distinct places. Alternating off/on blocks in the same page measured 40 callbacks per state per heading. Median callback time was 4.700 ms off and 4.775 ms on. 54 headings had higher medians with the switch on. At 2 headings, the switch was slower in every paired block. The median order-balanced change across the selected places was 0.087 ms. The full 2,160-heading survey above determines the per-view gate. [Paired timings by heading](paired-cpu-by-view.csv) · [Sampling method and summary](paired-cpu-summary.json)


## Frozen images and GPU timings

Forty-three same-page switch comparisons changed 0 pixels over 24 RGB levels in total. The worst view changed 0.000000%. The repeated frozen off control had 0 above-threshold pixels (worst 0.000000%). Restoring off had 0 (worst 0.000000%). Two separate off page loads had 337,609 (worst 3.86222%). [All 43 frozen views](frozen-views.csv)

In 32 the decorated tree, glass bridge posts, foreground flower bed and distant atrium openings align. View 43 retains the thin railing corner and vines above the overlook. In 33 the glazed balcony steps, roof opening, pond reeds and far walk remain continuous. In 41 the separate row of leaves below the bridge and the glass railing across the open floors retain their edges. View 03 preserves the arcade cabinets, circular leaderboard, chairs and hexagonal floor. The two rows of rail posts in 12 recede to the same endpoints, with the far escalators and glazed wall in place. In 29 the tree canopy, stairs, lamps and white sculpture match. The large pale canopy, white bridge rail and teal chairs in 01 retain their contours. In 02 the workbench parts, stool, cabinet and window frames align. In 04 the overhead signs, hanging foliage, row of polygonal leaves and lift framing match. No pair shows a visible pop, lost feature or changed silhouette. [Ten inspected crops](crops/ranked-crops.md)

Chrome returned 225 valid timer samples per state across 25 heavy places. GPU time fell at 5 and rose at 20. The median paired difference was 0.272 ms.

## Checks

Completed all 270 places and 2,160 headings per setting, repeated all 14 raw draw-positive places, and alternated on/off at 10 selected places across 80 directions. Captured 43 same-frame comparisons and exact-camera reloads, reviewed the ten official lossless crops and recorded nine valid GPU pairs at each of 25 heavy places. The branch fixture verified one native call and complete visible-block coverage on 600 fragmented blocks with direct and packed limits of 16 and 256. Instrumented checks verified zero command-array writes and no indirect texture update for identical inputs, plus cache invalidation or original fallback for changed views, transforms, member order, index window, headers, attributes and material revisions. Unrelated rows, off mode, dense demand and floor witnesses retained their behavior. Garden, draw-runs, quad-facing, cabin batches, pixel switches, walk startup and git diff --check passed. Final anchors passed for 5,299 frames, 149 modules, 3,200 placement sites and 364 active v2 modules. Trial 3 required no additional re-sign. Original scene geometry, collision and atrium sight bake remain unchanged.
