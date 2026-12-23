# Desktop finish draw calls

Measured on December 10, 2026 against the published desktop asset set at `0f438e41856d`. The December 1 reference measured the older ship with group gating. All three columns use the same 58 locations and eight directions per location.

| Main-view draws | December 1 | Current ship | Optimized ship |
|---|---:|---:|---:|
| Median | 83 | 661 | 182 |
| 90th percentile | 201 | 2,246 | 517 |
| Peak | 327 | 2,696 | 740 |

All 464 directions improved. 270 now fit the historical 201-draw threshold. 346 fit the former peak of 327. The busiest optimized view was Alien Cat Invasion telescope on Deck 17, at 180° from the survey heading.

![Three same-camera before and after pairs with draw counts](desktop-comparison.jpg)

## How the comparison was made

Headless Chrome on Windows with ANGLE D3D11 and a GeForce RTX 3080 at 1920 × 1080, high desktop resolution. Both independent production runs used identical local assets and disconnected multiplayer services. The deployed baseline served walk.3545fff983.js. The candidate served walk.1269f4cbe0.js. After startup the runner waited 20 seconds, then travelled to each survey coordinate through the normal walk channel and turned 45° per sample. Counts are Three.js renderer.info.render.calls for the main perspective view, including each WebGL multi-draw as a single submission.

A separate debug pass performed original / optimized / original renders of the same scene with a fixed simulation clock at each direction. Only the desktop submission switch changed. Each render finished on the GPU before reading back the 1920 × 1080 canvas. The CSV reports per-pixel differences outside the two control renders, with thresholds on the absolute difference in any RGB channel. HTML overlays are excluded. The original sweep does not include decks 0, 10, 12 or 13.

Across those 464 comparisons, 463 had no pixel more than 24 levels outside the repeated control range. The largest such count in any image was 8. The six screenshot pairs also instrumented native WebGL calls. Timing samples are short, with two windows per path per camera. They do not establish a whole-ship frame-rate improvement.

## Scope and cost

The desktop path combines adjacent compatible material draws in order, shares existing vertex buffers where possible, and skips geometry proved off-screen or covered by already submitted opaque faces. Transparent walls provide no such proof. Collision, lighting, assets, authored triangle counts and detail settings are unchanged. The phone, shadow and XR paths retain their previous submissions.

The tested scene used 192.5 MiB of additional geometry buffer data. Low-memory and integrated desktops have a 24 MiB cap for each of the two pools. Desktop browsers without WEBGL_multi_draw keep the original path.

Use `?finishpackets=0` to compare with the original renderer. Use `?finishcover=0` to keep batching but turn off the new visibility checks. Run `npm run check:finish-draws` for the geometry and fallback tests.

[All 464 paired directions](views.csv) · [Fixed-camera measurements, six close checks and per-deck totals](summary.json)
