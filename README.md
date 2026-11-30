# Race Engineering Classroom

Multi-vehicle race engineering / vehicle dynamics teaching web app.

Interactive 3D cars in **ISO 8855** coordinates (+X forward, +Y left, +Z up), with bodywork X-ray, tire dynamics, aerodynamics overlays, camera presets, and metric/imperial units — built for the Motorsports Engineering Academy curriculum.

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

## Vehicles

Header switcher: **IndyCar** | **LMDh Hypercar**. Switching updates `VehicleConfig` physics and re-anchors tire / aero overlays; camera preset and teaching modes (Cutaway / Tires / Aero) are preserved.

| Id | Label | Model path |
| --- | --- | --- |
| `indycar` | IndyCar | `public/models/Indycar/IndyCar.gltf` |
| `lmdh_hypercar` | LMDh Hypercar | `public/models/Hypercar/Hypercar.gltf` |

Registry: `src/vehicles/registry.ts`. Shared GLTF loader: `src/components/scene/GltfRaceCar.tsx`.

## Architecture notes

- Vehicle geometry is authored in ISO 8855. A single root transform `rotation={[-Math.PI/2, 0, 0]}` in `ClassroomScene` maps into Three.js Y-up.
- `GltfRaceCar` loads a registry GLTF, clones it, and normalizes into ISO via per-vehicle scale / Euler / offset (editable in Model Setup; Copy Mapping Config is per vehicle).
- `VehicleConfig.bodyStyle`: `formula` | `hypercar` | `stock_car` (stub).
- Physics stays pure (`src/physics/` — no React/Three).

## Model credit

- IndyCar: ["2012 Dallara DW12"](https://sketchfab.com/3d-models/2012-dallara-dw12-cd4cdf512b9741548924fa0cb943ed4b) by [Tiaan.Pretorius](https://sketchfab.com/Tiaan.Pretorius) licensed under [CC-BY-4.0](http://creativecommons.org/licenses/by/4.0/).
- LMDh Hypercar: ["2023 Porsche 963 LMDh Racecar No.5"](https://sketchfab.com/3d-models/2023-porsche-963-lmdh-racecar-no5-0b46fea1c4484a0c887bd0b9aac86f5d) by [Ddiaz Design](https://sketchfab.com/ddiaz-design) licensed under [CC-BY-NC-SA-4.0](http://creativecommons.org/licenses/by-nc-sa/4.0/).
