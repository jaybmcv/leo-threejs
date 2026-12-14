# Deck 17 telescope facing inboard

> **Historical record.** The draw layers this experiment measured were turned off by default on 2026-12-13 (they made every frame slower: see scripts/check-walk-frame-time.mjs) and then removed, with their scripts and data files. The commands and file links below work at commit `c24845b0` and earlier, not on the current tree.

[Open the comparison](index.html) or [view the side-by-side capture](comparison.jpg). The full-size PNGs and the raw checks are in this directory.

The baseline is the [verified public upper-deck release](upper-release.json). The follow-up is local. It changes the offline visibility calculation for the existing telescope camera region. Ordinary depth-tested glass and objects marked to cast shadows can be skipped when they are fully hidden in the main view. The renderer keeps the original draw path when shadows are enabled. Only solid, undisplaced, uniformly tagged kit faces can be added as blockers. Doors, apertures, offset floor treatments and glass do not become new walls.

## Reproduce the proof

Run `node scripts/walk-owner-bake-upper.mjs --site=<local production walk directory> --store=<local cache file>` from the repository, using the same game geometry and desktop settings. The output is keyed to the walk script and scene configuration. Rebuild for each different script. The telescope table must resolve every retained row and pass its 40-camera image check. The other upper regions keep their existing rules.

## Reproduce the view

Use High resolution and High detail at 1920 × 1080 in desktop Chrome. Teleport to `201.7,26.3,0` on Deck 17. Face inboard in third person. The captured camera eye and direction are recorded in [the evidence](evidence.json). This is the 180-degree sweep heading in the December 10 historical report.

The native renderer was run with the approved table, the new table, and the approved table again on the same paused animation frame. The PNGs are the first two frames, with the HUD omitted from the framebuffer readback. The size of each image is unchanged. The slider and contact sheet use those frames. Three separate visits measured ordinary in-game rendering with alternating 55-frame sample windows. These are main-view draw counts, with underlying WebGL submissions recorded separately. No mesh simplification, texture substitution or phone build change was used.
