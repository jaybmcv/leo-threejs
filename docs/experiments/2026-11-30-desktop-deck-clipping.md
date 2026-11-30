# Clipping deck triangles on desktop

## Trial 3 — retain the largest invisible gaps within the original command count

The last trial used spare slots in the original folded draw to remove interior gaps of at least 1,024 triangles. The sum of the 270 place maxima fell from 1,327,082,465 to 1,207,276,194 (9.03%). No place had a higher maximum. One individual heading had more triangles. The single largest view fell from 11,831,943 to 11,496,803, and P90 fell from 10,594,131 to 9,387,363.

The raw draw sum fell from 35,890 to 35,754. Median frame CPU was 5.8 ms in both modes, but 1,147 of 2,160 headings were slower and the median paired difference was +0.1 ms. The per-heading CPU gate failed. [Trial 3 measurements, CPU repeats and inspected crops](data/2026-11-30-deck-clipping/trial-3/results.md)

Deck 7 Linen remained 15 calls higher on repeat (174 off and 189 on). A same-page CPU crossover at nine selected places measured 4.425 ms off and 4.500 ms on. Of the 72 headings, 38 had higher medians on. None was slower in every opposite-order pair. The frozen switch, same-frame repeat and restore had zero changed pixels above 24 at all 43 views. Separate off loads differed by up to 3.4884%. Median heavy-place GPU time was effectively flat at 5.235 ms off and 5.231 ms on.

## Trial 2 — trim the two ends and skip empty submissions

This version reduced the worst-view triangle sum by 101,303,016 (7.63%) and cut the raw draw sum by 161. Its median full callback improved from 6.0 to 5.8 ms. It still missed the per-view CPU gate at 439 of 2,160 headings, and Hammock dome repeated at 223 versus 233 draws. With all nine raw-positive draw places replaced by their repeats, the draw sum was 35,854 off and 35,636 on.

The frozen switch, repeat and restore comparisons each had zero pixels over 24 across all 43 views. The independent off reloads reached 4.22680%. The lower triangle count did not translate into a GPU gain. Median heavy-place GPU time rose from 5.208 to 5.349 ms. The largest-gap trial will put otherwise unused GPU subcommand slots to work while preserving the original row’s limit. [Trial 2 measurements and inspected crops](data/2026-11-30-deck-clipping/trial-2/results.md)

## Trial 1 — clip every off-screen interval

The walk drew fewer triangles at all 2,160 headings. The sum of the worst heading at each place fell by 227,785,442 triangles (17.15%). This version failed the draw and per-view CPU gates.

| Measurement | Switch off | Switch on |
|---|---:|---:|
| Sum of worst triangle counts, 270 places | 1,328,452,593 | 1,100,667,151 |
| Maximum triangles | 11,831,943 | 10,968,971 |
| P90 of place maxima, triangles | 10,594,191 | 8,614,980 |
| Sum of worst draw counts | 35,860 | 35,925 |
| Draw sum after substituting all 13 positive-place repeats | 35,883 | 35,887 |
| Median full animation callback, 2,160 headings | 6.0 ms | 6.1 ms |
| P90 full animation callback | 8.7 ms | 8.9 ms |
| Median full frozen frame CPU time, 25 heavy places | 7.60 ms | 7.40 ms |
| Median full frozen frame GPU time, 25 heavy places | 5.32 ms | 5.01 ms |

The kit ran the same High desktop page side by side at 1920 × 1080 with `deckclip=0` and `deckclip=1`. The per-heading median CPU difference was +0.2 ms. There were 1,295 increases. Both runs visited all 270 places with zero page errors. [All headings](data/2026-11-30-deck-clipping/trial-1/directions.csv) · [Per-place results and draw repeats](data/2026-11-30-deck-clipping/trial-1/places.csv)

The draw rerun included the predecessor of every place with a raw increase, for 25 visits. Deck 6 Parcels still increased by 5 and Deck 8 Laundry by 29. At Laundry the two native peak counts in the repeated heading matched at 224. Its medians were 195 and 224, and the room occlusion counters differed. The two unchanged baselines also differed by 20 median draws there. The regression stands under the specified measurement. Its cause remains unresolved.

### Frozen pixels and GPU time

Across 43 frozen views, **zero pixels** changed by more than 24 RGB levels when the switch flipped. Each view used its own 1920 × 1080 framebuffer. Repeating the frozen off frame produced two above-threshold pixels in total, both in one view (0.000096%). Restoring the switch to off also produced two. Opening the off page a second time produced 152,993 differences in total with a worst view of 3.24624% at the Hydro-Nip Lounge. Reloads reproduced the recorded camera within 0 m and 1.81 × 10⁻¹⁴ degrees. [Per-view pixels, poses, and GPU/CPU medians](data/2026-11-30-deck-clipping/trial-1/frozen-views.csv)

All ten ranked image pairs were visually inspected. The hanging foliage and glass edge on Deck 19, stairs and arches across the atrium, lift lettering, handrails, café seats, arcade cabinets and curved balustrade retained their features and outlines. The inspection found no disappearance, pop or silhouette change. With zero above-threshold differences, the kit used its center crop and ranked ties by the count above eight levels. [Ten inspected crops](data/2026-11-30-deck-clipping/trial-1/crops/ranked-crops.md)

Chrome exposed `EXT_disjoint_timer_query_webgl2` on the RTX 3090. Each heavy place contributed nine valid samples per state. GPU time fell in 18 of 25 places. The median paired change was −0.173 ms.

### Implementation

Commit `b3c39da9` uses conservative bounding boxes for 64-triangle index blocks. It keeps the original geometry, render order and existing call boundaries. Ordinary groups trim only their ends. Folded multi-draw submissions can omit interior spans. Other cameras, render targets and unsupported geometry use the original submissions. No collision indices, walkable floors or atrium geometry assets changed. Desktop deck clipping adds `t` to the owner key. Only `src/walk/main.public.js` needed an ownership re-sign.

Keeping every visible span expanded 85,532 submitted subcommands to 689,268 on captured deck ranges. The next version tests trimming both ends while keeping interior gaps and dropping wholly invisible submissions. [Desktop census and projections](2026-11-30-desktop-triangle-census.md)
