# Race Engineering Classroom

Pass 3 of a high school race engineering / vehicle dynamics teaching web app.

Interactive 3D Formula car in **ISO 8855** coordinates (+X forward, +Y left, +Z up), with bodywork X-ray, tire dynamics, aerodynamics overlays, camera presets, and metric/imperial units — built for the Motorsports Engineering Academy curriculum.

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
| `T` | Toggle Tires & Dynamics overlay |
| `A` | Toggle Aerodynamics overlay |

## Architecture notes

- Vehicle geometry is authored in ISO 8855. A single root transform `rotation={[-Math.PI/2, 0, 0]}` in `ClassroomScene` maps into Three.js Y-up.
- `FormulaCarModel` loads `public/models/IndyCar.gltf` (Dallara DW12), clones it, and normalizes into ISO via `MODEL_SCALE` / `MODEL_ROTATION_EULER` / `MODEL_OFFSET` (editable in Model Setup).
- `VehicleConfig.bodyStyle` dispatches renderers (`formula` now; `stock_car` stubbed for later).
- Default vehicle: `FORMULA_CAR_CONFIG` (~3.6 m wheelbase, ~1.6 m track, 0.30 m CG height).

## Model credit

This work is based on ["2012 Dallara DW12"](https://sketchfab.com/3d-models/2012-dallara-dw12-cd4cdf512b9741548924fa0cb943ed4b) by [Tiaan.Pretorius](https://sketchfab.com/Tiaan.Pretorius) licensed under [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/).
