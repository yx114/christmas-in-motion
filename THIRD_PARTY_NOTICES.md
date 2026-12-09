# Third-party notices and reference review

This project contains original application code. It does not copy source code,
textures, images, music, logos, or other assets from the Christmas-tree
references below.

## Runtime and build dependencies

| Package | Pinned release | License | Use |
| --- | --- | --- | --- |
| Three.js | 0.181.1 | MIT | WebGL renderer, particle geometry, materials |
| MediaPipe Tasks Vision | 0.10.22 release candidate | Apache-2.0 | Local browser gesture recognition |
| Vite | 7.3.8 | MIT | Local development and production build |

The production build may include dependency code. The relevant license texts
remain available in each installed npm package. MediaPipe's gesture model is
loaded from Google's public model storage at runtime and is not redistributed
in this repository.

## Creative-coding references reviewed

| Reference | Verified license status | Ideas reviewed, not copied |
| --- | --- | --- |
| HairuFan / interactive-xmas-tree | MIT license file verified | Graceful camera-free idle state; particle interaction concept |
| Timo8848 / gesture-Christmas_tree-3d_with_photo | README identifies MIT; repository license link should be rechecked before any reuse | Optional camera, quality tiers, restrained palette |
| Jeremywei1 / gesture-christmas-tree | No license file verified during this review | Typed particle targets; tree/scatter state concept |
| TpppT / merry-christmas-tree | No license file verified during this review | Multiple interaction states |
| AllenBei / Gesture_Controlled_ChristmasTreeParticles | No license file verified during this review | Decoupled/throttled hand inference |

No code was reused from a reference whose redistribution terms were not
verified. The state names and common interaction patterns are functional ideas,
not copied expression.

## Primary documentation and source consulted

- Three.js `Points`, `BufferGeometry`, and point-sprite examples.
- MediaPipe Gesture Recognizer web documentation and TypeScript source.
- MDN `getUserMedia` secure-context, permission, and track lifecycle guidance.

Review date: 2026-12-09.
