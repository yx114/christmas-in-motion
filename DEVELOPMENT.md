# Christmas, in Motion development tracker

| Work | Status | Evidence or next check |
| --- | --- | --- |
| Local Git workspace | Ready | Existing clone opened under `Efficient`. |
| Upstream dependency review | First pass complete | Three.js and MediaPipe source and repository licenses reviewed below. Verify the licenses and notices for the exact dependency releases and model selected for the build. |
| Approved project references and creative direction | Pending | Review the approved spec, reference projects, and Liquid Editorial V3.4 before choosing the tree forms, gesture mapping, and visual tokens. |
| Three particle trees and transitions | Pending | Implement original forms and check smooth transitions, including switching again before a transition finishes. |
| Camera and gesture controls | Pending | Check opt-in, permission denial, tracking loss, and camera release. Verify keyboard and touch controls with camera off. |
| Responsive layout and accessibility | Pending | Check portrait and landscape layouts, keyboard focus, and reduced motion. |
| Browser and performance verification | Pending | Test current Chrome, Edge, Firefox, and Safari where available. Record actual browsers, devices, frame rates, and any untested coverage. |
| Outlook sharing | Pending | Validate a single HTTPS link from Outlook after deployment is approved. Check that the page opens in a browser and works with the camera declined. |

## Upstream source review

- Three.js uses a position buffer for the particle cloud in its [point sprite example](https://github.com/mrdoob/three.js/blob/dev/examples/webgl_points_sprites.html). The [Points source](https://github.com/mrdoob/three.js/blob/master/src/objects/Points.js) exposes geometry morph weights. The repository uses the [MIT license](https://github.com/mrdoob/three.js/blob/dev/LICENSE).
- MediaPipe's [Hand Landmarker source](https://github.com/google-ai-edge/mediapipe/blob/master/mediapipe/tasks/web/vision/hand_landmarker/hand_landmarker.ts) processes video frames synchronously and takes a timestamp in milliseconds. Keep inference cadence independent of drawing and measure the effect on responsiveness. The repository uses the [Apache 2.0 license](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE).
- The [browser camera API](https://developer.mozilla.org/en-US/docs/Web/API/MediaDevices/getUserMedia) requires a secure context and user permission. Request video only after opt-in. Verify that frames stay on the device and that turning the camera off releases its media tracks.
