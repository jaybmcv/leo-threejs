# Desktop garden and facade clipping

## Trial 3 — reuse native command lists and limit facade subdivision

The last trial reused eligible command lists and reduced the maximum native subcommands to 256 for packed draws and 16 for plain facade draws. The sum of the 270 worst triangle counts fell by 69,369,543 (5.23%), from 1,327,512,535 to 1,258,142,992. The maximum fell from 11,831,943 to 11,525,403 and P90 from 10,594,131 to 10,149,237. Three places had higher triangle maxima.

The raw draw sum rose from 35,907 to 35,965. Full callback CPU rose from 5.8 to 6.0 ms at the median, and from 8.4 to 8.8 ms at P90. The switch measured slower at 1,556 of 2,160 headings. All three garden trials missed the per-heading CPU requirement. [Trial 3 measurements, CPU repeats and inspected crops](data/2026-11-30-garden-facade/trial-3/results.md)

Replacing all 14 raw-positive places with their repeats gave 35,994 draws off and 35,958 on. Deck 7 Linen still gained 20 draws (174 to 194) and Deck 17 Neighborhood 1 sky garden gained five (212 to 217). The targeted same-page CPU repeat at ten places measured 4.700 ms off and 4.775 ms on, with 54 of 80 headings slower. The order-balanced median increased by 0.0875 ms. The place-bootstrap 95% interval for this selected group was +0.0375 to +0.1125 ms.

All 43 frozen switch, same-frame repeat and restore comparisons had zero pixels over 24 RGB levels. Separate off loads differed by up to 3.86222%. Across 25 heavy places, median GPU time increased from 5.126 to 5.234 ms, with five places faster. The lower triangle count produced no median GPU gain.

## Trial 2 — prepare immutable index buffers

Eight regional facade index buffers and an ordered tree of hanging-plant bounds moved work out of the per-frame update. The sum of the 270 worst triangle counts fell from 1,329,439,969 to 1,257,011,652 (5.45%). Deck 7 Parcels was the single place with a higher worst count, rising from 10,599,594 to 10,626,976.

The raw draw sum fell from 35,952 to 35,930. Replacing all nine positive places with their repeats gave 35,941 off and 35,869 on. Two places still exceeded the two-call limit. Deck 3 Main galley rose from 66 to 71 and Deck 7 Parcels from 182 to 199. Median full callback CPU increased from 5.9 to 6.1 ms, with increases at 1,185 of 2,160 headings. [Trial 2 measurements and inspected crops](data/2026-11-30-garden-facade/trial-2/results.md)

All 43 frozen switch comparisons had zero pixels over 24 RGB levels. The same-frame repeat and switch restore also had zero. The largest independent off/off reload difference was 3.3478%. The triangle savings produced no median GPU gain. Across the 25 heavy places GPU time went from 5.242 to 5.381 ms, with 10 places faster.

## Trial 1 — pack visible facade and garden spans

The first trial saved 68,718,211 triangles across the worst headings at 270 places (5.18%). All 43 frozen comparisons met the image threshold. The measured draw and CPU gates failed, and GPU time increased.

| 270 places or 25 heavy GPU views | Off | On |
|---|---:|---:|
| Sum of worst triangle counts | 1,327,479,175 | 1,258,760,964 |
| Maximum triangles | 11,831,943 | 11,569,555 |
| P90 triangles | 10,594,131 | 10,205,050 |
| Sum of worst draws | 35,903 | 35,980 |
| Median full callback CPU | 5.7 ms | 5.9 ms |
| Median heavy-place GPU time | 5.219 ms | 5.393 ms |

The census projected a 5.11% saving from two related changes to existing desktop draws. For opaque, front-sided facade surfaces, the pipeline packs only triangles that could face any eye in the current 16 m cell. It retains complete index pairs in original order. For plants and double-sided garden materials, it clips only blocks or complete plant instances proven outside a side of the view frustum. Each original submission has a 512-subcommand budget, with small intervening gaps kept when necessary. The original geometry, shader inputs, instance matrices, collision collectors, walkable floors and owner-bake inputs retain their identities.

The ordinary off switch is `?gardenclip=0`. The frozen test requested `?gardenclip=0&gardencliptest=1` to prepare dormant render geometry and toggle the same page. The original geometry remains authoritative for shadows, other camera views and unsupported contexts. This runtime change leaves the built atrium and its sight-bake inputs intact.

Four places had higher raw worst triangle counts — Laundry and Parcels on Deck 7, and Laundry and Linen on Deck 8. The 13 raw-positive draw locations were rerun. Four stayed above two extra calls. CPU time rose at 1,172 of 2,160 headings. No frozen switch comparison had a pixel change above 24 RGB levels. The frozen self and restored controls both counted zero. Separate off loads differed by up to 3.9783%. [Trial 1 per-place data, GPU timings, and the inspected crop gallery](data/2026-11-30-garden-facade/trial-1/results.md)

The second trial targets the cost of rewriting indices as the camera crosses cells. It replaces these writes with immutable index variants and an ordered bounding tree for hanging plants.
