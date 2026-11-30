# Where the desktop walk spends its triangles

The busiest heading at each of 270 places adds up to 1,328,486,048 triangles. More than 817 million of those triangles came from deck merges even after identifiable glass and plants were counted separately. The Daily Grind on Deck 6 reached 11,831,943 triangles in a single heading.

| Baseline statistic | First run | Repeat |
|---|---:|---:|
| Sum of place maxima, triangles | 1,328,486,048 | 1,328,318,146 |
| Maximum, triangles | 11,831,943 | 11,831,943 |
| P90 of place maxima, triangles | 10,594,131 | 10,594,131 |
| Sum of place maxima, draws | 35,986 | 35,893 |
| Median full CPU callback across headings, ms | 6.0 | 6.0 |

Both runs used the kit’s 270 places, eight measured headings per place, High desktop detail and a 1920 × 1080 viewport. Every teleport succeeded. The median triangle count per place averages the fourth and fifth sorted values. Each metric chooses its own most expensive heading. [All 270 places](data/2026-11-30-triangles/triangles-by-place.csv)

## Sources and accessible savings

Each frame’s eight source totals reconcile to its renderer triangle counter. The breakdown uses the triangle-worst heading at each of the 25 specified heavy places. Identifiable cats, packed atrium geometry, glass and plants take precedence over their draw representation. The remaining geometry is counted by its deck merge, feature batch, instanced submission or other source. Where a multi-draw carried multiple source meshes, the attribution uses original member and instance counts. [Heavy-place breakdown](data/2026-11-30-triangles/heavy-sources.csv)

The absolute ceiling for a source removes all its triangles and reselects the worst of all eight headings at every place. Early headings had less name and batch-member detail. Possible membership is credited to each applicable ceiling. The resulting ceilings can overlap. The estimates below use actual eligible geometry and also reselect the worst heading. [Eight source ceilings and methods](data/2026-11-30-triangles/source-ceilings.csv)

| Proposed change | Estimated reduction in the all-place sum |
|---|---:|
| Discard off-screen intervals inside folded deck multi-draws and trim the ends of plain deck draws | 203,508,361 (15.32%) |
| Use source-range distance to select a lower-detail deck finish, with original indices near the eye and a single 5 mm far stream | 87,421,565 (6.58%) |
| Clip garden and facade geometry, packing back-facing indices outside a conservative 16 m eye cell and capping each original call at 512 subcommands | 5.11% (5.13% on the repeat) |
| Compact off-screen cabin batch instances | 20,092,895 (1.51%) |
| Combine garden frustum clipping, zero-area removal and the existing far planter model | 57,739,646 (4.35%) |

The deck estimates give zero credit to missing index-range records. The clipping replay matched 4,689,220,184 submitted deck triangles across headings with records. The geometry replay matched each of the two finish groups against the runtime bounds and material transitions. The cabin estimate includes repeat measurements at all 39 earlier places with an identifiable cabin batch in the leading draws. The desktop merged configuration submitted zero triangles from the atrium geometry pack.

The test page was rebuilt from `81c152ee` with Three.js 0.187.0 and Chrome 158.0.8127.38. The 35 prepared desktop files and three layout inputs matched the supplied files by SHA-256. The page-only build uses the ray-based atrium visibility fallback. The two runs had identical headings and zero page exceptions. Background motion produced some differences even on unchanged code. The second baseline measured higher CPU time at 899 of 2,160 headings. [All matched headings from both runs](data/2026-11-30-triangles/baseline-directions.csv)
