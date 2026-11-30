# Desktop deck clipping — trial 2

The desktop main camera trims the ends of each submitted deck range to the first and last retained 64-triangle bounds that intersect the padded viewing frustum. It joins adjacent ranges within an existing folded draw and omits fully clipped submissions. The floor blocker and dense-draw accounting receive the original logical submission.

The worst-view triangle sum fell 7.634%. The trial missed these gates — per-place repeated draws, per-heading CPU.

| Measurement | Switch off | Switch on |
|---|---:|---:|
| Sum of worst triangles at 270 places | 1,327,082,009 | 1,225,778,993 |
| Maximum triangles | 11,831,943 | 11,496,803 |
| P90 triangles | 10,594,131 | 9,520,002 |
| Sum of worst draws | 35,878 | 35,717 |
| Same sum with every positive-place repeat substituted | 35,854 | 35,636 |
| Median full callback CPU, ms | 6.000 | 5.800 |
| P90 full callback CPU, ms | 8.600 | 8.400 |
| Median heavy-place frozen CPU, ms | 6.900 | 7.300 |
| Median heavy-place frozen GPU, ms | 5.208 | 5.349 |

Two High desktop pages measured all eight headings at all 270 places at 1920 × 1080. Triangles fell at 2,158 headings, tied at 0 and increased at 2. The median paired CPU change was -0.200 ms. CPU time rose at 439 headings. [All 2,160 heading pairs](directions.csv)

The repeat included the 9 places with positive raw draw differences and their preceding arrivals. The following places still gained more than two calls. [Per-place counts and repeats](places.csv)

- Hammock dome (Deck 17) rose from 223 to 233 draws (+10).

## Frozen images and GPU timings

Forty-three same-page switch comparisons changed 0 pixels over 24 RGB levels in total. The worst view changed 0.000000%. The repeated frozen off control had 0 above-threshold pixels (worst 0.000000%). Restoring off had 0 (worst 0.000000%). Two separate off page loads had 369,082 (worst 4.22680%). [All 43 frozen views](frozen-views.csv)

I inspected all ten side-by-side crops. Promenade views 29, 33 and 27 retain the stair rails, trees, planters, stacked balcony edges and floor seams. Overlook views 43, 41 and 11 retain the glass edges, lift signs and hanging foliage. The Gaming lounge machines and seats, Quiet Grove chairs and tree, repair studio workbench and glazing, and Forward quiet seating rail and lift signs match in both halves. I saw no vanished object, silhouette shift or visible pop. Across all 43 full frames, zero pixels changed by more than 24 levels. [Ten inspected crops](crops/ranked-crops.md)

Chrome returned 225 valid timer samples per state across 25 heavy places. GPU time fell at 10 and rose at 15. The median paired difference was 0.074 ms.

## Checks

The real Three.js fixture verified end trims, interior retention, ordered coalescing, empty draws, dense and floor accounting, alternate cameras, state restoration and geometry invalidation. The draw-run, quad-facing, owner-hiding and owner-bake scene checks passed. After re-signing src/walk/main.public.js, check-anchors passed with the same 54 main-module placements and collider inventory. The change is confined to render submission and uses the prepared geometry's existing index ranges and bounds.
