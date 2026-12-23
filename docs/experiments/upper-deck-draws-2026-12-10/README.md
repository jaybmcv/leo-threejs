# Upper-deck desktop draw comparison

> **Historical record.** The draw layers this experiment measured were turned off by default on 2026-12-13 (they made every frame slower: see scripts/check-walk-frame-time.mjs) and then removed, with their scripts and data files. The commands and file links below work at commit `c24845b0` and earlier, not on the current tree.

Open [the gallery](index.html) offline to compare the same camera before and after. [Every measured heading](views.csv) is also available as a spreadsheet-readable CSV. These are captures of the game on Windows with Chrome, Direct3D 11 and an RTX 3080, at 1920 × 1080. They are local candidate results.

## What changed

On Decks 14–20 the desktop renderer can use solid surfaces it already drew in the current frame to rule out hidden geometry. It keeps geometry that might show through a gap or around an edge. It also checks a saved visibility table around the Deck 17 telescope, the Deck 17 garden interpretation room and the Deck 19 starboard garden overlook. An entry can be used only while its part and the surfaces hiding it still match the checked scene. Unchecked regions use the ordinary rendering path.

The pass does not edit any ship mesh, material, light, texture or animation. The phone build and the triangle-detail settings are unchanged.

## How the comparisons were made

* The historical column is the December 1 desktop survey cited in the December 10 report. The sample here includes its 26 upper-deck places and the original eight 45-degree turns at each place. Percentiles use the nearest rank and medians average the two middle values.
* The release and local candidate were visited separately in their **production builds**. The independent runs allow streaming, camera settling and ordinary frame-to-frame variation. The CSV records the eye-position difference for each heading.
* The paired columns switch only the upper-deck change off, on and off again in the same process and camera pose. They compare the raw framebuffer one channel at a time. That controls for the variation between separate visits. Auxiliary WebGL commands are recorded separately in the five gallery views.
* The regional checks also sampled 32 additional camera positions per region against the actual geometry. Lower-deck controls at the Arrival Hall and Open Atrium kept the same draw counts and had no pixels outside the comparison threshold.
* These checks concern submitted draws and visible output. They do not establish a shipwide frame-rate improvement or a result on other GPUs. Counts can differ from a screenshot taken a moment later at the same doorway.

## Reproducing the visibility tables

### Results and limits

Of the 208 matched headings, 198 used fewer main-view draws and ten were unchanged. Two pixels on one Hydro-Nip Lounge frame exceeded the 24-level per-channel tolerance beyond the off/off variation. Neither difference reappeared in a fresh eight-heading repeat. There were no differences over 64 levels. The independent production sweep put the telescope's inboard view at 565 draws, down from 620 on the release. The old count was 239.

Three additional visits to that telescope angle used alternating enabled and disabled periods of 55 measured frames following warm-up. Draws fell on every visit (596 to 584, 727 to 678, and 715 to 673). The typical frame interval improved on the first visit and worsened on the other two. These measurements support a draw reduction. They give no consistent frame-time improvement. [Machine-readable evidence](evidence.json) includes all periods, the regional checks and the lower-deck controls.

### Release status

The earlier desktop batching work shipped through PRs [803](https://github.com/jaybmcv/leo-threejs/pull/803) and [804](https://github.com/jaybmcv/leo-threejs/pull/804). The public desktop JavaScript matched the release build byte for byte. The existing phone release was retained. The full walk check still reported the same seat, window and drop findings at the same locations as the previous release. The deployed fast-release path passed 41 quick checks, its release gate and the browser smoke test. Its optional visibility-table carry timed out, as reflected by an empty base table in both releases. The new atrium visibility data passed its 156 probes. All upper-deck changes and the pictures in this report are local.

### Build command

For an exact built desktop bundle, run the following from the repository root.

```powershell
node scripts/walk-owner-bake-upper.mjs --site=dist-v2
```

The command runs the native walk, checks each region and saves the result beside that version of the walk script. The ordinary base table stays in place. The full bake also computes the supplements, and a subsequent carry attempts to reuse a region only after checking its geometry and rendering again. Each completed region is saved before work on the next starts. A missing or outdated table leaves the region visible. A production bundle and a debug bundle have different keys.

Use `?upperdraws=0` on the desktop candidate to disable this pass for a comparison. The developer build also exposes the toggle through `__walk.finishPackets.upperEnabled`. The public build does not expose that developer interface.
