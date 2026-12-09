# Merry Christmas 2026

The page opens straight onto the scene: a tiny silver snow crystal falls, a ripple marks its landing, and the crystal winds upward for five turns, drawing the tree in light as its branches fill in. With reduced motion enabled, the assembled tree appears immediately.

**Take a selfie** (or choose a photo) and the tree grows several small Christmas balls with your face on them. Photos stay on your device only: nothing is uploaded, and they disappear when the page is closed or refreshed.

The side panel opens and closes the gesture guide. Camera, scatter, and lighting controls stay in the bottom-right corner. An open palm releases the particles, baubles, candy canes and gifts into a compact cloud. Each release gradually introduces a new colour, starting with rose pink. A closed fist gathers the tree in that colour. Pinch controls focus, hand movement controls rotation, and thumbs-up increases brightness.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the localhost address printed by Vite. Camera access is requested only
after selecting **Turn camera on**. The camera can be stopped at any time.

## Build and test

```bash
npm test
npm run build
npm run preview
```

## Selfie face balls

Settings are in `FACE_BALLS` in `src/artwork/faceBalls.js`: balls per photo,
ball size, pop speed, and how many photos stay on the tree.

## Controls

| Input | Action |
| --- | --- |
| Drag / move hand | Rotate the sculpture |
| Mouse wheel / pinch | Focus and zoom |
| `Space` | Assemble or scatter |
| `L` | Toggle festive lighting |
| `G` | Enable or stop gesture control |
| `H` | Open or close the gesture guide |

## Privacy and compatibility

Gesture-control camera frames are passed directly to MediaPipe in the browser
and are not recorded or uploaded. Selfies and chosen photos are processed
in the browser and never uploaded; the camera turns off as soon as the photo is
taken or the window is closed. Camera access requires localhost or
HTTPS. Gesture model assets are fetched from Google's hosted MediaPipe model
storage on first use. The visual experience works without a camera.

See [DEVELOPMENT.md](DEVELOPMENT.md) for verification notes and
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for dependency and reference
license review.
