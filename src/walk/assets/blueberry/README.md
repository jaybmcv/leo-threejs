# Blueberry in the desktop walk

This is the Voyager’s Reach runtime model from
`packages/client/src/play/og-cats/blueberry.glb` at
`fdc96278a4a38397cce6f87d016a45411a78911b`. The adjacent manifest and
metadata are the original Reach records. Their validation and deployment
notes refer to that source project.

Reach reduced `body_BaseColor_Blueberry.vrm` to 12,608 triangles and kept
the VRM 1.0 metadata, eyelid morphs, tail spring and two colliders. The GLB
is byte-for-byte the Reach asset. Leo adapts the bind scale and bone names
in memory, hides the covered arm triangles and drives the seven spring
joints after posing. Ear tips flex in the vertex shader.

Run `node scripts/check-blueberry.mjs` from the repository root. In a
prepared walk, use `?blueberry=0` to compare the original walker. The phone
client, other visitors and tour guide keep their existing models.

## Release review

The embedded metadata specifies author-only, personal non-profit use,
required credit, no modification and no redistribution. The author field
is unset. Confirm the owner's permission and credit details before sharing
or deploying this branch. The prepared walk emits the model as its own
hashed file even when the comparison switch is used.
