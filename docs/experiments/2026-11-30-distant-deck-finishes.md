# Distant desktop deck finishes

The three page-side prototypes are preserved as patches against `81c152eea381b4e40a2d01f7ca965f93740c83c6`. To reproduce a trial, apply its patch to a clean checkout of that commit, copy the supplied layout inputs, and use the kit’s page-only build. All three prototypes missed acceptance gates. A build-time port would change visible atrium surfaces and require a new atrium sight bake.

## Trial 3 — prepare a static 3 mm finish stream at load

The third trial removed per-camera distance selection. It prepares the compact render indices at page load, preserves the original ordering and floor witnesses, and uses one stream for both near and distant finishes. The worst-view triangle sum fell from 1,328,087,019 to 1,219,505,140 (8.18%). No place maximum increased, although three individual headings had higher counts. The maximum fell from 11,831,943 to 11,079,697 and P90 fell from 10,594,191 to 9,949,704.

The raw draw sum increased from 35,900 to 35,978. Median frame CPU was 5.9 ms in both modes, with increases at 698 of 2,160 headings. [Trial 3 results and inspected crops](data/2026-11-30-distant-finishes/trial-3/results.md) · [Trial 3 page-side prototype](data/2026-11-30-distant-finishes/trial-3/page-prototype.patch)

After substituting all 15 raw-positive places with their repeats, the draw sum fell from 35,860 to 35,824. Deck 7 Parcels still rose from 180 to 206, and the Deck 11 Games Club bow café from 202 to 212. The same-page CPU crossover at ten selected places measured 4.875 ms off and 4.800 ms on. Across 80 headings, 32 had higher CPU medians on.

Across 43 frozen views, 126 pixels changed by more than 24 levels. The largest change was 83 pixels in the Neighborhood repair studio (0.004003%). The prototype failed the silhouette check. The lower-left bench corner in that studio moved inward by one pixel. A diagonal brown frame member in Arrival hall and the near shelf end in Shared equipment & storage also shifted by one pixel on several rows. Repeating and restoring off produced zero differences above threshold. Two independent off loads differed by up to 3.115114%. Median GPU time increased from 4.937 to 5.255 ms despite the triangle saving.

## Trial 2 — one complete far index stream

A complete alternate index stream let adjacent far ranges share a native subcommand. The worst-view triangle total fell from 1,327,473,118 to 1,222,905,897 (7.88%). All 270 place maxima fell. The raw draw sum rose from 35,933 to 35,955. After repeating all nine places with higher counts, Deck 10’s Listening Room still rose from 236 to 239. The full callback median was 5.9 ms in both modes, with 864 higher individual readings across 2,160 headings.

The 43 frozen comparisons had three pixels above 24 RGB levels, at most one in any view. The repeat and restored off frames had zero. Independent off loads reached 2.82007% in one view. The median GPU time at the 25 heavy places moved from 5.463 to 5.412 ms, a 0.051 ms reduction. [Trial 2 measurements and gallery](data/2026-11-30-distant-finishes/trial-2/results.md) · [Trial 2 page-side prototype](data/2026-11-30-distant-finishes/trial-2/page-prototype.patch)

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

The band, draw-run, owner-bake, carry and anchor checks passed. Only `src/walk/main.public.js` needed an ownership re-sign. This trial used a page-only build from `81c152ee` and the supplied prepared assets. [Trial 1 page-side prototype](data/2026-11-30-distant-finishes/trial-1/page-prototype.patch)
