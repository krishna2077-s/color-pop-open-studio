# Color Pop Open Studio (Free iPad A16 Edition)

A free, ad-free web coloring studio inspired by [Color Pop](https://colorpop.ai/), built specifically for **iPad (A16) Safari + Apple Pencil** as well as desktop browsers — with **all 11 brushes, gradients, textures, AI sketch prompts, and photo-to-coloring-page tools unlocked for free**.

## All 11 Free Brushes & Tools
- **Watercolor Brush** — translucent wet-edge wash
- **Colored Pencil** — grainy tooth sensitive to Apple Pencil pressure
- **Chisel Marker** — angled felt marker layering
- **Technical Pen** — crisp fine-liner details
- **Spray Airbrush** — soft atmospheric scatter
- **Glitter Sparkle** — shimmering flecks & star highlights
- **Gradient Ribbon** — multi-stop flowing color strokes
- **Smudge & Blend** — pulls and blends underlying pigments inside the region
- **Region Fill Bucket** — instant tap-to-fill with **Solids**, **Gradients**, or **Procedural Textures**
- **Safe Eraser** — removes only paint, never black ink outlines
- **Eyedropper** — samples colors straight from your artwork

## How It Prevents Filling or Coloring Outside a Body Part
1. **Dual-Layer Separation**: Paint is stored on an isolated `paintCanvas` underneath a read-only `lineCanvas` ink layer.
2. **4-Connected Region Labeling (`src/engine/regionMask.ts`)**: When a coloring page loads, a fast 4-connected BFS scanline pass indexes every enclosed body part (wing, arm, petal, face) with a unique `regionId`, treating dark ink pixels as walls (`0`). Using 4-connectivity prevents strokes or fills from leaking diagonally across 1px curves.
3. **Conflict-Free Anti-Aliased Fringe**: Semi-transparent outer ink edge pixels are claimed by a `regionId` only if every adjacent non-wall neighbor shares that same ID — eliminating white halos without ever bleeding across thin borders.
4. **Live Stroke Masking & Tap-to-Fill Lock**: On `pointerdown`, `lockedRegionId` is captured and every dab or flood-fill pixel outside `lockedRegionId` is discarded before compositing.

## Development & Verification
```bash
npm install
npm test
npm run build
```

## Deploy on Render
This repository includes [`render.yaml`](./render.yaml) configured as a free **Render Static Site** (`npm install && npm run build`, publish `dist`).
