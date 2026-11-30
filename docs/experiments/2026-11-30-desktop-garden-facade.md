# Desktop garden and facade clipping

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
