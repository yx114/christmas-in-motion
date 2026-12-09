# Christmas, in Motion

An original, gesture-controlled Christmas artwork built with Three.js and
MediaPipe. Three procedural particle sculptures move between assembled,
scattered, and focused states without uploading camera frames.

## Experience

- **Enchanted Forest** — layered evergreen boughs with warm lights.
- **Crystal Reverie** — a faceted, translucent ribbon sculpture.
- **Celestial Christmas** — a spiral of stardust and orbital light.
- **Gesture controls** — fist to assemble, open palm to scatter, pinch to
  focus, victory sign to change the artwork, thumbs up to intensify the light,
  and hand movement to rotate.
- **Camera-free controls** — mouse, touch, keyboard, and on-screen buttons are
  available at all times.

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open the localhost address printed by Vite. Camera access is requested only
after selecting **Enable gestures**. The camera can be stopped at any time.

## Build and test

```bash
npm test
npm run build
npm run preview
```

## Controls

| Input | Action |
| --- | --- |
| Drag / move hand | Rotate the sculpture |
| Mouse wheel / pinch | Focus and zoom |
| `Space` | Assemble or scatter |
| `1`, `2`, `3` | Select an artwork |
| `ArrowLeft`, `ArrowRight` | Previous / next artwork |
| `L` | Toggle festive lighting |
| `G` | Enable or stop gesture control |
| `H` | Hide or show the interface |

## Privacy and compatibility

Camera frames are passed directly to MediaPipe in the browser and are not
recorded or uploaded by this application. Camera access requires localhost or
HTTPS. Gesture model assets are fetched from Google's hosted MediaPipe model
storage on first use. The visual experience works without a camera.

See [DEVELOPMENT.md](DEVELOPMENT.md) for verification notes and
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for dependency and reference
license review.
