import type { BrushDefinition, BrushId, FillStyle } from '../types/studio';
import { hexToRgb, interpolateGradientColor, rgbToHex, type RGB } from './colorTools';
import { isPixelAllowedInRegion, type RegionMaskData } from './regionMask';

export const BRUSH_DEFINITIONS: BrushDefinition[] = [
  {
    id: 'watercolor',
    name: 'Watercolor Brush',
    shortName: 'Watercolor',
    description: 'Translucent wet-edge wash with organic pigment flow.',
    defaultSize: 28,
    minSize: 6,
    maxSize: 90,
    defaultOpacity: 0.72,
    supportsStroke: true,
  },
  {
    id: 'pencil',
    name: 'Colored Pencil',
    shortName: 'Pencil',
    description: 'Grainy wax & graphite tooth sensitive to Apple Pencil pressure.',
    defaultSize: 16,
    minSize: 3,
    maxSize: 54,
    defaultOpacity: 0.85,
    supportsStroke: true,
  },
  {
    id: 'marker',
    name: 'Chisel Marker',
    shortName: 'Marker',
    description: 'Broad angled felt marker for smooth vivid layering.',
    defaultSize: 26,
    minSize: 8,
    maxSize: 80,
    defaultOpacity: 0.78,
    supportsStroke: true,
  },
  {
    id: 'fineliner',
    name: 'Technical Pen',
    shortName: 'Pen',
    description: 'Razor-crisp ink precision for intricate mandala details.',
    defaultSize: 8,
    minSize: 2,
    maxSize: 32,
    defaultOpacity: 1,
    supportsStroke: true,
  },
  {
    id: 'spray',
    name: 'Spray Airbrush',
    shortName: 'Spray',
    description: 'Soft atmospheric mist & speckled airbrush scatter.',
    defaultSize: 44,
    minSize: 12,
    maxSize: 120,
    defaultOpacity: 0.75,
    supportsStroke: true,
  },
  {
    id: 'glitter',
    name: 'Glitter Sparkle',
    shortName: 'Glitter',
    description: 'Shimmering metallic flecks and tiny star highlights.',
    defaultSize: 34,
    minSize: 10,
    maxSize: 96,
    defaultOpacity: 0.95,
    supportsStroke: true,
  },
  {
    id: 'gradient_brush',
    name: 'Gradient Ribbon',
    shortName: 'Gradient',
    description: 'Flows smoothly across your active multi-stop gradient.',
    defaultSize: 28,
    minSize: 6,
    maxSize: 90,
    defaultOpacity: 0.92,
    supportsStroke: true,
  },
  {
    id: 'smudge',
    name: 'Smudge & Blend',
    shortName: 'Smudge',
    description: 'Softly blends & pulls existing pigments inside the region.',
    defaultSize: 28,
    minSize: 8,
    maxSize: 84,
    defaultOpacity: 0.65,
    supportsStroke: true,
  },
  {
    id: 'bucket',
    name: 'Region Fill',
    shortName: 'Fill',
    description: 'One-tap region-locked fill for solids, gradients & textures.',
    defaultSize: 20,
    minSize: 4,
    maxSize: 40,
    defaultOpacity: 1,
    supportsStroke: false,
  },
  {
    id: 'eraser',
    name: 'Safe Eraser',
    shortName: 'Eraser',
    description: 'Erases only paint — never touches black ink outlines.',
    defaultSize: 26,
    minSize: 6,
    maxSize: 96,
    defaultOpacity: 1,
    supportsStroke: true,
  },
  {
    id: 'eyedropper',
    name: 'Eyedropper',
    shortName: 'Picker',
    description: 'Tap anywhere on canvas to pick an existing color.',
    defaultSize: 12,
    minSize: 4,
    maxSize: 24,
    defaultOpacity: 1,
    supportsStroke: false,
  },
];

export interface StrokePoint {
  x: number;
  y: number;
  pressure: number;
}

export interface DirtyRect {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

function createRng(seed: number): () => number {
  let s = seed | 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Renders a brush stroke segment between `from` and `to` onto `strokeCtx`,
 * returning the dirty bounding rectangle in canvas coordinates.
 */
export function renderBrushSegment(
  strokeCtx: CanvasRenderingContext2D,
  brushId: BrushId,
  from: StrokePoint,
  to: StrokePoint,
  baseSize: number,
  opacity: number,
  fillStyle: FillStyle,
  strokeDistanceOffset: number
): { dirty: DirtyRect; nextDistance: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  const step = Math.max(1.2, baseSize * (brushId === 'spray' || brushId === 'glitter' ? 0.24 : 0.16));
  const count = Math.max(1, Math.ceil(dist / step));

  const margin = baseSize * 1.45 + 6;
  const dirty: DirtyRect = {
    minX: Math.min(from.x, to.x) - margin,
    minY: Math.min(from.y, to.y) - margin,
    maxX: Math.max(from.x, to.x) + margin,
    maxY: Math.max(from.y, to.y) + margin,
  };

  const gradientStopsRgb: RGB[] = fillStyle.gradient.stops.map(hexToRgb);
  const baseRgb = hexToRgb(fillStyle.solidHex);

  strokeCtx.save();

  for (let i = 0; i <= count; i++) {
    const t = count === 0 ? 0 : i / count;
    const x = from.x + dx * t;
    const y = from.y + dy * t;
    const pressure = Math.max(0.25, Math.min(1.3, from.pressure + (to.pressure - from.pressure) * t));
    const radius = Math.max(1, (baseSize * 0.5) * (0.55 + pressure * 0.55));
    const travel = strokeDistanceOffset + dist * t;

    const activeColorHex =
      brushId === 'gradient_brush' || fillStyle.mode === 'gradients'
        ? rgbToHex(interpolateGradientColor(gradientStopsRgb, (travel % 320) / 320))
        : fillStyle.solidHex;

    const rng = createRng(Math.round(x * 13 + y * 37 + travel * 7));

    switch (brushId) {
      case 'fineliner': {
        strokeCtx.globalAlpha = opacity;
        strokeCtx.fillStyle = activeColorHex;
        strokeCtx.beginPath();
        strokeCtx.arc(x, y, radius * 0.85, 0, Math.PI * 2);
        strokeCtx.fill();
        break;
      }
      case 'watercolor': {
        const grad = strokeCtx.createRadialGradient(x, y, radius * 0.15, x, y, radius * 1.15);
        const rgb = hexToRgb(activeColorHex);
        grad.addColorStop(0, `rgba(${rgb.r},${rgb.g},${rgb.b},${0.24 * opacity})`);
        grad.addColorStop(0.72, `rgba(${rgb.r},${rgb.g},${rgb.b},${0.16 * opacity})`);
        grad.addColorStop(0.92, `rgba(${rgb.r},${rgb.g},${rgb.b},${0.32 * opacity})`);
        grad.addColorStop(1, `rgba(${rgb.r},${rgb.g},${rgb.b},0)`);
        strokeCtx.fillStyle = grad;
        strokeCtx.beginPath();
        strokeCtx.arc(x, y, radius * 1.15, 0, Math.PI * 2);
        strokeCtx.fill();
        break;
      }
      case 'marker': {
        strokeCtx.save();
        strokeCtx.translate(x, y);
        strokeCtx.rotate(-Math.PI / 6);
        strokeCtx.globalAlpha = opacity * 0.55;
        strokeCtx.fillStyle = activeColorHex;
        const w = radius * 1.5;
        const h = radius * 0.55;
        strokeCtx.fillRect(-w * 0.5, -h * 0.5, w, h);
        strokeCtx.restore();
        break;
      }
      case 'pencil': {
        strokeCtx.fillStyle = activeColorHex;
        const grains = Math.max(8, Math.round(radius * 1.8));
        for (let g = 0; g < grains; g++) {
          const angle = rng() * Math.PI * 2;
          const rad = Math.sqrt(rng()) * radius;
          const gx = x + Math.cos(angle) * rad;
          const gy = y + Math.sin(angle) * rad;
          strokeCtx.globalAlpha = opacity * (0.18 + rng() * 0.45);
          const grainSize = 0.8 + rng() * 1.4;
          strokeCtx.fillRect(gx, gy, grainSize, grainSize);
        }
        break;
      }
      case 'spray': {
        strokeCtx.fillStyle = activeColorHex;
        const dots = Math.max(14, Math.round(radius * 1.6));
        for (let d = 0; d < dots; d++) {
          const angle = rng() * Math.PI * 2;
          // Gaussian-like center clustering
          const rad = Math.pow(rng(), 1.35) * radius * 1.35;
          const px = x + Math.cos(angle) * rad;
          const py = y + Math.sin(angle) * rad;
          strokeCtx.globalAlpha = opacity * (0.15 + rng() * 0.45);
          const dotSize = 0.9 + rng() * 1.7;
          strokeCtx.beginPath();
          strokeCtx.arc(px, py, dotSize, 0, Math.PI * 2);
          strokeCtx.fill();
        }
        break;
      }
      case 'glitter': {
        const sparkles = Math.max(4, Math.round(radius * 0.45));
        for (let s = 0; s < sparkles; s++) {
          const angle = rng() * Math.PI * 2;
          const rad = rng() * radius * 1.1;
          const sx = x + Math.cos(angle) * rad;
          const sy = y + Math.sin(angle) * rad;
          const glint = rng();
          const rVal = glint > 0.78 ? 255 : Math.min(255, baseRgb.r + Math.round((glint - 0.3) * 110));
          const gVal = glint > 0.78 ? 250 : Math.min(255, baseRgb.g + Math.round((glint - 0.3) * 110));
          const bVal = glint > 0.78 ? 230 : Math.min(255, baseRgb.b + Math.round((glint - 0.3) * 110));
          strokeCtx.fillStyle = `rgba(${Math.max(0, rVal)},${Math.max(0, gVal)},${Math.max(0, bVal)},${opacity})`;
          const sz = 1.2 + rng() * 2.8;
          if (glint > 0.85) {
            // 4-point star sparkle
            strokeCtx.fillRect(sx - sz * 1.3, sy - 0.6, sz * 2.6, 1.2);
            strokeCtx.fillRect(sx - 0.6, sy - sz * 1.3, 1.2, sz * 2.6);
          } else {
            strokeCtx.beginPath();
            strokeCtx.arc(sx, sy, sz * 0.7, 0, Math.PI * 2);
            strokeCtx.fill();
          }
        }
        break;
      }
      case 'gradient_brush': {
        strokeCtx.globalAlpha = opacity * 0.72;
        strokeCtx.fillStyle = activeColorHex;
        strokeCtx.beginPath();
        strokeCtx.arc(x, y, radius, 0, Math.PI * 2);
        strokeCtx.fill();
        break;
      }
      case 'eraser': {
        strokeCtx.globalAlpha = opacity;
        strokeCtx.fillStyle = '#000000';
        strokeCtx.beginPath();
        strokeCtx.arc(x, y, radius, 0, Math.PI * 2);
        strokeCtx.fill();
        break;
      }
      default:
        break;
    }
  }

  strokeCtx.restore();
  return { dirty, nextDistance: strokeDistanceOffset + dist };
}

/**
 * Performs live region-locked smudging directly inside `paintData` from `from` -> `to`.
 * Pixels outside `lockedRegionId` are never sampled or modified!
 */
export function applySmudgeSegment(
  paintData: ImageData,
  mask: RegionMaskData,
  lockedRegionId: number | null,
  from: StrokePoint,
  to: StrokePoint,
  baseSize: number,
  strength: number
): DirtyRect {
  const radius = Math.max(4, Math.round(baseSize * 0.45));
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const dist = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(dist / Math.max(2, radius * 0.35)));
  const data = paintData.data;
  const { width, height } = mask;

  const dirty: DirtyRect = {
    minX: Math.max(0, Math.floor(Math.min(from.x, to.x) - radius - 2)),
    minY: Math.max(0, Math.floor(Math.min(from.y, to.y) - radius - 2)),
    maxX: Math.min(width - 1, Math.ceil(Math.max(from.x, to.x) + radius + 2)),
    maxY: Math.min(height - 1, Math.ceil(Math.max(from.y, to.y) + radius + 2)),
  };

  const blend = Math.max(0.15, Math.min(0.75, strength));

  for (let s = 1; s <= steps; s++) {
    const t0 = (s - 1) / steps;
    const t1 = s / steps;
    const sxCenter = Math.round(from.x + dx * t0);
    const syCenter = Math.round(from.y + dy * t0);
    const txCenter = Math.round(from.x + dx * t1);
    const tyCenter = Math.round(from.y + dy * t1);

    for (let oy = -radius; oy <= radius; oy++) {
      for (let ox = -radius; ox <= radius; ox++) {
        const distSq = ox * ox + oy * oy;
        if (distSq > radius * radius) continue;

        const tx = txCenter + ox;
        const ty = tyCenter + oy;
        const sx = sxCenter + ox;
        const sy = syCenter + oy;
        if (tx < 0 || ty < 0 || tx >= width || ty >= height) continue;
        if (sx < 0 || sy < 0 || sx >= width || sy >= height) continue;

        const tidx = ty * width + tx;
        const sidx = sy * width + sx;

        if (lockedRegionId !== null) {
          if (
            !isPixelAllowedInRegion(mask, tidx, lockedRegionId) ||
            !isPixelAllowedInRegion(mask, sidx, lockedRegionId)
          ) {
            continue;
          }
        }

        const falloff = (1 - Math.sqrt(distSq) / radius) * blend;
        const toff = tidx * 4;
        const soff = sidx * 4;
        if (data[soff + 3] === 0 && data[toff + 3] === 0) continue;

        data[toff] = Math.round(data[toff] * (1 - falloff) + data[soff] * falloff);
        data[toff + 1] = Math.round(data[toff + 1] * (1 - falloff) + data[soff + 1] * falloff);
        data[toff + 2] = Math.round(data[toff + 2] * (1 - falloff) + data[soff + 2] * falloff);
        data[toff + 3] = Math.round(data[toff + 3] * (1 - falloff) + data[soff + 3] * falloff);
      }
    }
  }

  return dirty;
}
