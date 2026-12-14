# Desktop draw survey, December 11

> **Historical record.** The draw layers this experiment measured were turned off by default on 2026-12-13 (they made every frame slower: see scripts/check-walk-frame-time.mjs) and then removed, with their scripts and data files. The commands and file links below work at commit `c24845b0` and earlier, not on the current tree; the release receipt this survey used is the one at commit `5cfc0d4b` (`scripts/walk-room-release.json` there names the surveyed build).

The high-detail desktop survey covered 58 stops and eight headings at each stop at 1920 × 1080. The [measurements](counts.csv) count Three.js submissions in the main view. They do not measure FPS. All 464 headings improved from the starting build. Median draws fell from 174 to 89 and the 90th percentile fell from 482 to 245. The historical median was 83. Of the individual views, 247 came within their historical count plus 15%. The other 217 still exceeded it.

The release enables the surveyed desktop configuration by default. It keeps the current graphics settings and skips the room download on phones, touch devices using the coarse pointer path and offline bake pages. The GPU depth experiment, extra floor and bulkhead masks, query grouping, dynamic instance updates, extra pane and line batching are excluded. No frame rate gain is inferred.

## How the data ships

The desktop build reads the source and index fingerprints from [the release receipt](../../../scripts/walk-room-release.json). The deployment machine keeps the compressed data in the ignored output/leo-interior-v02/owner-bake/desktop-rooms directory under the source fingerprint. The tested source snapshot contains 10,596,321 opaque triangles. Verification compared vertex data, winding, ownership, guide geometry and receiver bounds, excluding seven unstable owners and ten receiver bounds. The [result](carry-audit.json) retained 2,677,191 entries.

To reproduce a release from this snapshot, copy that versioned cache directory intact to the build checkout before the public build. The index hash must match the receipt and every file must match its own content address. Carrying to a script with a new ship log rekeys the index and files only if the source, layout, plan and prepared geometry fingerprints still match. A new scene needs new certification. Do not relabel an old cache. A clean build without the cache keeps the existing owner bake. A missing region cannot hide any geometry.

The HTML selects the matching desktop index. Gzipped room files are fetched on demand and kept for at most four regions. Inspect network requests for walk-room-index and walk-room-proof on desktop. Verify that phone sessions do not request either. Use the desktopdraws=0 query for diagnosis. The controls do not force a quality level.

[Six packaged desktop comparisons](matched-checks.json) rendered each fixed camera with the packet and room path off, on, then off again. No pixel in the middle frame differed by more than four RGB levels from the range spanned by its controls. The reference column disables more features than the starting build of the survey. Use the CSV for historical comparisons.
