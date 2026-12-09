# Christmas, in Motion development tracker

| Work | Status | Evidence or next check |
| --- | --- | --- |
| Local Git workspace | Ready | Project repository set up. |
| Upstream dependency review | First pass complete | Three.js and MediaPipe source and repository licenses reviewed below. Verify the licenses and notices for the exact dependency releases and model selected for the build. |
| Creative direction | Complete | Original procedural artwork with restrained typography and no pasted imagery. |
| Three particle trees and transitions | Implemented | Original deterministic procedural targets share one particle cloud; exponential damping supports interrupted transitions. Automated target tests added. |
| Camera and gesture controls | Implemented; hardware QA pending | Camera is explicitly opt-in and stoppable. Gesture inference is throttled independently of rendering. Pointer, touch, button, and keyboard fallbacks remain available. |
| Responsive layout and accessibility | Desktop and portrait QA complete | Responsive dock and copy layout, visible keyboard focus, semantic controls, live status text, reduced-motion handling, and adaptive portrait camera framing added. |
| Browser and performance verification | Partial | Production build and in-app Chromium visual/runtime checks pass with no console warnings or errors. Physical-camera, Safari, Firefox, Edge, and measured FPS testing remain. |
| Sharing | Live | Published with GitHub Pages at https://yx114.github.io/christmas-in-motion/, updated on every push to `main`. |

## Upstream source review

- Three.js uses a position buffer for the particle cloud in its [point sprite example](https://github.com/mrdoob/three.js/blob/dev/examples/webgl_points_sprites.html). The [Points source](https://github.com/mrdoob/three.js/blob/master/src/objects/Points.js) exposes geometry morph weights. The repository uses the [MIT license](https://github.com/mrdoob/three.js/blob/dev/LICENSE).
- MediaPipe's [Hand Landmarker source](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/tasks/web/vision/hand_landmarker/hand_landmarker.ts) processes video frames synchronously and takes a timestamp in milliseconds. Keep inference cadence independent of drawing and measure the effect on responsiveness. The repository uses the [Apache 2.0 license](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE).
- The [browser camera API](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) requires a secure context and user permission. Request video only after opt-in. Verify that frames stay on the device and that turning the camera off releases its media tracks.

## Implemented interaction map

| Gesture | Artwork action | Fallback |
| --- | --- | --- |
| Closed fist | Assemble particles | Space / Assemble button |
| Open palm | Scatter particles | Space / Scatter button |
| Pinch | Focus and zoom | Mouse wheel |
| Victory | Next artwork | Arrow keys / mode buttons |
| Thumbs up | Intensify festive lighting | `L` / Illuminate button |
| Hand movement | Rotate artwork | Pointer or touch drag |

## Privacy design

- No camera request occurs on page load.
- The hidden video element is used only as the local MediaPipe frame source.
- The application contains no frame upload, recording, analytics, or storage path.
- Stopping gesture control calls `stop()` on every active media track.
- Denied, missing, or unavailable cameras do not block the artwork.

## Verification record — 2026-12-09

- `npm test`: 5/5 gesture-math and procedural-target tests pass.
- `npm run build`: production build completes with Vite 7.3.8.
- `npm audit`: zero known vulnerabilities after updating Vite to 7.3.8.
- Desktop visual QA: intro, camera-free entry, all three modes, interrupted morphs,
  scatter/assemble, illumination, and semantic status changes checked.
- Portrait visual QA: 390 × 844 responsive layout and adaptive artwork framing checked.
- Browser console: no warnings or errors during camera-free interaction checks.
- Camera permission was deliberately not requested during automated browser QA.
  Hardware gesture accuracy and permission-dialog behavior still require a user-run check.
- No analytics or external data upload is performed.

## Update — 2026-12-09 (motion polish)

- Scatter is a snow-globe burst around the tree (`globePoint` and `GLOBE` in `targets.js`), so it looks full from every side instead of splitting into two halves.
- The spiral light is a solid ribbon (`sparkWake.js`): thick and bright behind each ball, tapering to a thin solid line. The dotted garland needles were removed.
- A new ball climbs every 2.5 seconds (two spiral turns behind the one before), so the balls always line up one above another; paused while scattered (`climbers.js`). The tree turns at one steady speed (`TREE_SPIN` in `ChristmasArtwork.js`).
- Soft light rays at the star turn slowly and keep the same size (`starRays.js`).
- Ground ripples happen only when something lands: the crystal touching down, each ball starting its climb, and a big slow ripple when the first ball reaches the star (`groundWaves.js`).
- Ornaments are released one by one with a small dip, an arc and their own motion (`ORNAMENT_STYLES` in `ChristmasArtwork.js`).
- `npm test`: 9/9 pass. `npm run build` completes. Headless Chromium screenshots checked for building, star arrival, ripples, finished tree, and the snow globe from the front and side.

## Update — 2026-12-09 (selfie face balls)

- The welcome page was removed; the tree starts drawing as soon as the page opens.
- **Take a selfie** opens a round camera preview (or **Choose a photo**), then crops the centre square to a 256 × 256 JPEG. Photos stay on the device only: nothing is uploaded or stored.
- Each photo grows `FACE_BALLS.PER_SELFIE` (4) large face balls (about 2.7× the size of a red bauble) that pop out one by one, hanging just below the white light along all 5 turns of the spiral (`faceBalls.js`). They always face the viewer and join the snow-globe scatter. Up to `FACE_BALLS.MAX_SELFIES` (20) photos stay; the oldest makes room.
- `npm test`: 13/13 pass. `npm run build` completes. Headless Chromium with a fake camera checked the selfie window, a chosen photo, face balls on the tree, and the scatter.
- Three seconds after the tree is built (`INVITE_DELAY` in `src/main.js`), a card asks "Do you want to grow your face on the tree?" with **Yes, take a selfie** and **Not now**. It shows once per visit and never if the selfie window was already opened. On phones the greeting sits higher so the taller control panel does not cover it.
- The greeting "Everyone has a dream / to grow on the tree" sits at the top. Once the tree is built its words appear one by one out of soft blur, with a golden glow, a slowly breathing halo, a faint beam of light from above, and a gentle shine that passes across the words every 8 seconds (`styles.css`; words are split in `main.js`). Reduced-motion settings show it still, without animation.
- The Pages workflow builds and deploys in two separate jobs, so the deploy step always finds the uploaded site.

