# Race Engineering Classroom

Pass 1 of a high school race engineering / vehicle dynamics teaching web app.

Interactive 3D Formula car in **ISO 8855** coordinates (+X forward, +Y left, +Z up), with bodywork X-ray, camera presets, and metric/imperial units — built for the Motorsports Engineering Academy curriculum.

## Stack

- Vite + React + TypeScript
- Tailwind CSS v4
- React Three Fiber / Drei / Three.js
- Pure TypeScript physics types in `src/physics/` (no React/Three imports)

## Run locally

```bash
npm install
npm run dev
```

Production build:

```bash
npm run build
npm run preview
```

## Keyboard shortcuts

| Key | Action |
| --- | --- |
| `1`–`5` | Camera presets |
| `X` | Cycle bodywork X-ray (solid → X-ray → cutaway) |

## Architecture notes

- Vehicle geometry is authored in ISO 8855. A single root transform `rotation={[-Math.PI/2, 0, 0]}` in `ClassroomScene` maps into Three.js Y-up.
- `VehicleConfig.bodyStyle` dispatches renderers (`formula` now; `stock_car` stubbed for later).
- Default vehicle: `FORMULA_CAR_CONFIG` (~3.6 m wheelbase, ~1.6 m track, 0.30 m CG height).
