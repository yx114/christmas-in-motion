# Merry Christmas 2026

Select **Begin** to watch a tiny silver snow crystal fall just left of center. A ripple marks its landing. The crystal rebounds, winds upward for five turns, and draws the tree in light as its branches fill in. With reduced motion enabled, Begin reveals the assembled tree immediately.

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

Camera frames are passed directly to MediaPipe in the browser and are not
recorded or uploaded by this application. Camera access requires localhost or
HTTPS. Gesture model assets are fetched from Google's hosted MediaPipe model
storage on first use. The visual experience works without a camera.

See [DEVELOPMENT.md](DEVELOPMENT.md) for verification notes and
[THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) for dependency and reference
license review.
