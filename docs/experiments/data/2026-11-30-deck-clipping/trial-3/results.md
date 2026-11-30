# Desktop deck clipping — trial 3

The desktop main camera trims the ends of submitted deck ranges and skips draws wholly outside its padded frustum. A folded draw can spend spare commands from its original submission to skip the largest interior gaps of at least 1,024 triangles. The surviving triangles keep their original order and the draw stays within its original command count.

The worst-view triangle sum fell 9.028%. The trial missed these gates — per-place repeated draws, per-heading CPU.

| Measurement | Switch off | Switch on |
|---|---:|---:|
| Sum of worst triangles at 270 places | 1,327,082,465 | 1,207,276,194 |
| Maximum triangles | 11,831,943 | 11,496,803 |
| P90 triangles | 10,594,131 | 9,387,363 |
| Sum of worst draws | 35,890 | 35,754 |
| Same sum with every positive-place repeat substituted | 35,949 | 35,738 |
| Median full callback CPU, ms | 5.800 | 5.800 |
| P90 full callback CPU, ms | 8.400 | 8.500 |
| Median heavy-place frozen CPU, ms | 7.500 | 7.500 |
| Median heavy-place frozen GPU, ms | 5.235 | 5.231 |

Two High desktop pages measured all eight headings at all 270 places at 1920 × 1080. Triangles fell at 2,159 headings, tied at 0 and increased at 1. The median paired CPU change was 0.100 ms. CPU time rose at 1,147 headings. [All 2,160 heading pairs](directions.csv)

The repeat included the 6 places with positive raw draw differences and their preceding arrivals. The following places still gained more than two calls. [Per-place counts and repeats](places.csv)

- Linen (Deck 7) rose from 174 to 189 draws (+15).

## Targeted CPU repeat

The repeat covered all eight headings at the eight places with the largest raw CPU increases and at every place over the repeated draw limit. That gave 72 headings at 9 distinct places. Alternating off/on blocks in the same page measured 40 callbacks per state per heading. Median callback time was 4.425 ms off and 4.500 ms on. 38 headings had higher medians with the switch on. At 0 headings, the switch was slower in every paired block. The median order-balanced change across the selected places was -0.063 ms. The full 2,160-heading survey above determines the per-view gate. [Paired timings by heading](paired-cpu-by-view.csv) · [Sampling method and summary](paired-cpu-summary.json)


## Frozen images and GPU timings

Forty-three same-page switch comparisons changed 0 pixels over 24 RGB levels in total. The worst view changed 0.000000%. The repeated frozen off control had 0 above-threshold pixels (worst 0.000000%). Restoring off had 0 (worst 0.000000%). Two separate off page loads had 238,264 (worst 3.48838%). [All 43 frozen views](frozen-views.csv)

I inspected all ten ranked off/on crop pairs. The four promenade views retain their balcony edges, atrium trees, hanging vines, stairs and rails. Both quiet garden overlooks retain the glazed rail corners and greenery. The bow café window still frames the same canopy and ramp. The Gaming lounge keeps its lit cabinets, seats and floor pattern. The Community theater retains the window frame, counter and patterned carpet. The Fin lift gallery handrail posts align into the distance. I saw no missing surface or shifted silhouette in the ten pairs. Across all 43 full-frame toggle pairs, zero pixels changed by more than 24 levels. [Ten inspected crops](crops/ranked-crops.md)

Chrome returned 225 valid timer samples per state across 25 heavy places. GPU time fell at 12 and rose at 13. The median paired difference was 0.015 ms.

## Checks

The production command-budget fixture passed 70 independently enumerated exact-order cases, along with threshold, tie, stable-row reuse, empty-range and buffer-restoration checks. The draw-run, quad-facing, owner-hiding and owner-bake scene checks passed. The anchor check passed with 5,299 frames, 149 modules and 3,200 placements. Only src/v2/deck-clip.js changed from trial two. This render submission change reuses the existing index and bounds data and leaves collision geometry intact. The third implementation needed no new module signature.
