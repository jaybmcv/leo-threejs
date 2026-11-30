# Distant desktop deck finishes

## Trial 1 — optional indices for whole finish sources

The busiest heading improved at all 270 places. Its triangle sum fell by 104,144,356 (7.85%). The images passed the visual gates. GPU time showed no improvement. Two places exceeded the draw-increase limit on repeat, and 876 headings measured higher CPU time.

| Measurement | Switch off | Switch on |
|---|---:|---:|
| Sum of worst triangle counts | 1,327,489,367 | 1,223,345,011 |
| Maximum triangles | 11,831,943 | 10,885,620 |
| P90 of place maxima, triangles | 10,594,131 | 10,066,988 |
| Sum of worst draw counts | 35,876 | 35,832 |
| Draw sum after substituting every raw-positive place’s repeat | 35,955 | 35,852 |
| Median full callback CPU, 2,160 headings | 5.9 ms | 5.9 ms |
| P90 callback CPU | 8.5 ms | 8.6 ms |
| Median frozen frame CPU, 25 heavy places | 7.30 ms | 7.70 ms |
| Median frozen frame GPU, 25 heavy places | 5.174 ms | 5.216 ms |
| Page ready in this side-by-side run | 21.5 s | 33.3 s |

Both pages ran at 1920 × 1080 and High desktop detail. The ordinary off URL skipped the simplifier and alternate index preparation. The kit visited all 270 places and eight headings each, with zero page exceptions. Of the 2,160 heading pairs, 2,088 showed fewer triangles and 11 showed more. The median paired CPU difference was zero. [Per-heading values](data/2026-11-30-distant-finishes/trial-1/directions.csv)

All five raw draw increases were rerun with their preceding arrivals. Two remained above two draws. Laundry on Deck 7 increased from 175 to 196. Neighborhood 1 sky garden on Deck 17 increased from 212 to 217. [Per-place numbers and repeats](data/2026-11-30-distant-finishes/trial-1/places.csv)

### Images and GPU timing

Three pixels changed by more than 24 RGB levels across 43 frozen switch comparisons. The largest change was two pixels (0.00009645%) at an atrium promenade view. There were two above-threshold pixels in the frozen off repeat and two in the restored off frames. The separate off loads differed by 276,272 pixels in total, with a per-view maximum of 2.89178%. The replay reproduced camera position within 0 m and rotation within 2.85 × 10⁻¹⁴ degrees. [Per-view poses, counts and timings](data/2026-11-30-distant-finishes/trial-1/frozen-views.csv)

All ten ranked image pairs and 24 detail pairs were inspected. Two pixels on a brown step or rail and one at a distant framed opening account for all differences above 24. The rails, glass, stair treads, deck edges, signs, arcade equipment and hanging leaves retained their outlines. Review found no vanished object, pop or changed silhouette. [Ten inspected crops](data/2026-11-30-distant-finishes/trial-1/crops/ranked-crops.md)

The RTX 3090 reported nine paired `EXT_disjoint_timer_query_webgl2` samples at each heavy place. GPU time decreased at 13 places and increased at 12. The median across locations increased by 0.042 ms despite the lower triangle count.

### Geometry and bake scope

The page-side prototype builds a 5 mm alternate index stream for eligible opaque finish ranges. It preserves source vertices and shared borders, weights normals and vertex colors during optimization, checks that every connected component survives, and retains every qualifying original floor-occlusion witness with its winding. The selector requires the entire owner range to fit inside an accepted native subdraw. A centered perspective camera must keep the entire range beyond an 8 m minimum and a conservative 0.25-pixel projected error guard (about 37.4 m at 1080 pixels and 60° vertical field of view). Near, split, exceptional and partial ranges use original indices. On/off geometry follows the original source order.

The ordinary switch is `?finishlod=0`. The frozen test loads `?finishlod=0&finishlodtest=1` to prepare both index streams and flip `finishLod.enabled` inside one frame. Collision meshes, walkable floors and collider inputs retain their original geometry. The candidate owner key adds `l`. The owner bake excludes optional faces as occluders and covers both streams in hide-target bounds. Porting these indices to built geometry would change the open atrium’s distant surfaces and require a new atrium sight bake.

The band, draw-run, owner-bake, carry and anchor checks passed. Only `src/walk/main.public.js` needed an ownership re-sign. This trial used a page-only build from `81c152ee` and the supplied prepared assets.
