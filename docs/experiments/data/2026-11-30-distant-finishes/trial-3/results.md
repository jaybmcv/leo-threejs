# Desktop deck finishes — trial 3

The static page-side proof simplifies eligible opaque, indexed deck finishes within a 3 mm meshoptimizer error bound when the page loads. It retains material and source boundaries, shared seam positions, connected components and oriented floor witnesses. A complete compact stream includes the untouched ranges in source order. Whole submitted groups select the precomputed compact interval in the existing desktop multi-draw at every distance. A partial range, auxiliary camera or ordinary single draw retains its original stream. The live frozen switch selects either stream on the same page. A normal finishlod=0 load skips preparation.

The worst-view triangle sum fell 8.176%. The trial missed these gates — raw draw sum, per-place repeated draws, per-heading CPU, visual inspection.

| Measurement | Switch off | Switch on |
|---|---:|---:|
| Sum of worst triangles at 270 places | 1,328,087,019 | 1,219,505,140 |
| Maximum triangles | 11,831,943 | 11,079,697 |
| P90 triangles | 10,594,191 | 9,949,704 |
| Sum of worst draws | 35,900 | 35,978 |
| Same sum with every positive-place repeat substituted | 35,860 | 35,824 |
| Median full callback CPU, ms | 5.900 | 5.900 |
| P90 full callback CPU, ms | 8.600 | 8.500 |
| Median heavy-place frozen CPU, ms | 7.300 | 7.400 |
| Median heavy-place frozen GPU, ms | 4.937 | 5.255 |

Two High desktop pages measured all eight headings at all 270 places at 1920 × 1080. Triangles fell at 2,157 headings, tied at 0 and increased at 3. The median paired CPU change was -0.100 ms. CPU time rose at 698 headings. [All 2,160 heading pairs](directions.csv)

The repeat included the 15 places with positive raw draw differences and their preceding arrivals. The following places still gained more than two calls. [Per-place counts and repeats](places.csv)

- Parcels (Deck 7) rose from 180 to 206 draws (+26).
- The Games Club · bow café (Deck 11) rose from 202 to 212 draws (+10).

## Targeted CPU repeat

The repeat covered all eight headings at the eight places with the largest raw CPU increases and at every place over the repeated draw limit. That gave 80 headings at 10 distinct places. Alternating off/on blocks in the same page measured 40 callbacks per state per heading. Median callback time was 4.875 ms off and 4.800 ms on. 32 headings had higher medians with the switch on. At 1 headings, the switch was slower in every paired block. The median order-balanced change across the selected places was -0.044 ms. The full 2,160-heading survey above determines the per-view gate. [Paired timings by heading](paired-cpu-by-view.csv) · [Sampling method and summary](paired-cpu-summary.json)


## Frozen images and GPU timings

Forty-three same-page switch comparisons changed 126 pixels over 24 RGB levels in total. The worst view changed 0.004003%. The repeated frozen off control had 0 above-threshold pixels (worst 0.000000%). Restoring off had 0 (worst 0.000000%). Two separate off page loads had 279,486 (worst 3.11511%). [All 43 frozen views](frozen-views.csv)

The 43 frozen views passed the numeric threshold. Inspection of the ten ranked crops and 26 detail pairs found small silhouette shifts. In the repair studio (02), the brown panel's lower bevel and the front bench corner change edge coverage. At native pixel (721, 485), measured from the lower left, the bench corner changes from RGB (180, 170, 146) to the floor color (213, 219, 217). The corner's visible edge recedes by one raster column on this scanline. The diagonal brown member in the arrival hall (21) and the near shelf end in shared equipment and storage (07) also change outline by about a pixel on several scanlines. The gallery rail collars (12) show small coverage differences. The atrium ceiling and light (22, 31), garden overlooks (43, 41), promenade stair and tree (29), and learning commons glazing (14) retain their recognizable details. No entire object disappeared. The near silhouettes fail the requested visual gate. [Ten inspected crops](crops/ranked-crops.md)

Chrome returned 225 valid timer samples per state across 25 heavy places. GPU time fell at 7 and rose at 18. The median paired difference was 0.177 ms.

## Checks

The static fixture preserved one folded WebGL call and the original two subcommands while reducing 1,224 to 624 triangles. Hiding the middle band preserved all four subcommands while reducing 816 to 416 triangles. The fixture verified coalescing across eligible and protected sources, original submission order, partial/single fallback, off/on/off/on, floor witnesses and owner rows. The band (31), owner-bake (16), owner-carry (16), owner-hiding (35), draw-run, quad-facing, pixel-switch and desktop piece checks passed. A final post-survey anchor check passed on the tested worktree with 5,299 frames, 3,200 placement sites and 364 active v2 ownership modules. Only src/walk/main.public.js was re-signed. The temporary page hook was absent and the seven-file patch reverse-checked cleanly. Collision and walkable floors retain the original geometry. Owner key l selects a distinct sight configuration, replaceable sources cannot act as baked occluders, and hide-target bounds cover both streams. A built version of the change would require a fresh atrium sight bake.
