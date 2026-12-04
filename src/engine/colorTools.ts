import type { FillStyle, GradientPreset, TextureId, TexturePreset } from '../types/studio';
import type { RegionBox } from './regionMask';

export interface RGB {
  r: number;
  g: number;
  b: number;
}

export interface PaletteGroup {
  id: string;
  name: string;
  colors: string[];
}

export const PALETTE_GROUPS: PaletteGroup[] = [
  {
    id: 'pop-studio',
    name: 'Color Pop Signature',
    colors: [
      '#FF3366', '#FF6B4A', '#FFB800', '#32D74B', '#00C7BE', '#0084FF', '#5856D6', '#AF52DE',
      '#FF2D55', '#FF9F0A', '#FFD60A', '#30D158', '#64D2FF', '#0A84FF', '#BF5AF2', '#1C1C1E',
    ],
  },
  {
    id: 'botanical',
    name: 'Botanical & Earth',
    colors: [
      '#2D6A4F', '#40916C', '#52B788', '#74C69D', '#95D5B2', '#D8F3DC', '#B56576', '#E56B6F',
      '#EAAC8B', '#F4A261', '#E76F51', '#6D597A', '#355070', '#8D5B4C', '#C9ADA7', '#F2E9E4',
    ],
  },
  {
    id: 'pastel',
    name: 'Soft Pastel',
    colors: [
      '#FFB5E8', '#FF9CEE', '#FFCCF9', '#FCC2FF', '#F6A6FF', '#B28DFF', '#C5A3FF', '#D5AAFF',
      '#ACE7FF', '#85E3FF', '#BFFCC6', '#DBFFD6', '#FFFFD1', '#FFCBC1', '#FFC9DE', '#F3FFE3',
    ],
  },
  {
    id: 'portrait',
    name: 'Portrait & Skin',
    colors: [
      '#FFDFC4', '#F0D5BE', '#EECEB3', '#E1B899', '#E5A073', '#D48C66', '#BA6C49', '#A55728',
      '#8D4A27', '#70381C', '#4E2411', '#3B1B0E', '#D84A5A', '#C97B84', '#3D405B', '#F4F1DE',
    ],
  },
];

export const GRADIENT_PRESETS: GradientPreset[] = [
  { id: 'sunset-coral', name: 'Sunset Coral', angle: 135, stops: ['#FF3366', '#FF8A47', '#FFD60A'] },
  { id: 'ocean-glass', name: 'Ocean Glass', angle: 145, stops: ['#0061FF', '#00C7BE', '#64D2FF'] },
  { id: 'aurora-mint', name: 'Aurora Mint', angle: 120, stops: ['#00B09B', '#96C93D', '#E8FF8E'] },
  { id: 'galaxy-berry', name: 'Galaxy Berry', angle: 135, stops: ['#240B36', '#C31432', '#FF6FD8'] },
  { id: 'gold-ember', name: 'Gold Ember', angle: 160, stops: ['#FF512F', '#F09819', '#FFF3B0'] },
  { id: 'neon-pop', name: 'Neon Pop', angle: 90, stops: ['#00F5A0', '#00D9F5', '#7B61FF'] },
  { id: 'pastel-dream', name: 'Pastel Dream', angle: 135, stops: ['#FF9A9E', '#FAD0C4', '#A1C4FD'] },
  { id: 'velvet-plum', name: 'Velvet Plum', angle: 150, stops: ['#4A00E0', '#8E2DE2', '#FF6EC7'] },
];

export const TEXTURE_PRESETS: TexturePreset[] = [
  { id: 'paper_grain', name: 'Paper Grain' },
  { id: 'watercolor_wash', name: 'Watercolor Wash' },
  { id: 'polka_dots', name: 'Polka Dots' },
  { id: 'diagonal_stripes', name: 'Diagonal Stripes' },
  { id: 'stardust', name: 'Stardust Shimmer' },
  { id: 'crosshatch', name: 'Sketch Crosshatch' },
];

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '').trim();
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean.padEnd(6, '0').slice(0, 6);
  const num = parseInt(full, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

export function rgbToHsl({ r, g, b }: RGB): { h: number; s: number; l: number } {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const l = (max + min) / 2;
  let h = 0;
  let s = 0;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case rn:
        h = (gn - bn) / d + (gn < bn ? 6 : 0);
        break;
      case gn:
        h = (bn - rn) / d + 2;
        break;
      case bn:
        h = (rn - gn) / d + 4;
        break;
    }
    h /= 6;
  }

  return { h: h * 360, s: s * 100, l: l * 100 };
}

export function hslToRgb(h: number, s: number, l: number): RGB {
  const hn = (((h % 360) + 360) % 360) / 360;
  const sn = Math.max(0, Math.min(100, s)) / 100;
  const ln = Math.max(0, Math.min(100, l)) / 100;

  if (sn === 0) {
    const v = Math.round(ln * 255);
    return { r: v, g: v, b: v };
  }

  const hue2rgb = (p: number, q: number, t: number) => {
    let tt = t;
    if (tt < 0) tt += 1;
    if (tt > 1) tt -= 1;
    if (tt < 1 / 6) return p + (q - p) * 6 * tt;
    if (tt < 1 / 2) return q;
    if (tt < 2 / 3) return p + (q - p) * (2 / 3 - tt) * 6;
    return p;
  };

  const q = ln < 0.5 ? ln * (1 + sn) : ln + sn - ln * sn;
  const p = 2 * ln - q;
  return {
    r: Math.round(hue2rgb(p, q, hn + 1 / 3) * 255),
    g: Math.round(hue2rgb(p, q, hn) * 255),
    b: Math.round(hue2rgb(p, q, hn - 1 / 3) * 255),
  };
}

/**
 * Generates 7 smooth tint-to-shade stops for Color Pop's signature shade dot bar.
 */
export function generateShadeStops(hex: string): string[] {
  const { h, s } = rgbToHsl(hexToRgb(hex));
  const lightnessStops = [22, 34, 46, 56, 68, 80, 90];
  return lightnessStops.map((l) => rgbToHex(hslToRgb(h, Math.max(s, 18), l)));
}

export function interpolateGradientColor(stops: RGB[], t: number): RGB {
  if (stops.length === 0) return { r: 0, g: 132, b: 255 };
  if (stops.length === 1) return stops[0];
  const clamped = Math.max(0, Math.min(1, t));
  const scaled = clamped * (stops.length - 1);
  const idx = Math.min(stops.length - 2, Math.floor(scaled));
  const frac = scaled - idx;
  const a = stops[idx];
  const b = stops[idx + 1];
  return {
    r: Math.round(a.r + (b.r - a.r) * frac),
    g: Math.round(a.g + (b.g - a.g) * frac),
    b: Math.round(a.b + (b.b - a.b) * frac),
  };
}

/** Deterministic fast 2D hash in [0, 1] for procedural paper/watercolor/stardust textures */
function hash2D(x: number, y: number): number {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = (n ^ (n >>> 13)) * 1274126177;
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function clampByte(n: number): number {
  return n < 0 ? 0 : n > 255 ? 255 : n | 0;
}

export function applyTextureModulation(
  base: RGB,
  x: number,
  y: number,
  textureId: TextureId
): RGB {
  switch (textureId) {
    case 'paper_grain': {
      const grain = (hash2D(x, y) - 0.5) * 26 + Math.sin(x * 0.25) * Math.cos(y * 0.25) * 6;
      return {
        r: clampByte(base.r + grain),
        g: clampByte(base.g + grain),
        b: clampByte(base.b + grain),
      };
    }
    case 'watercolor_wash': {
      const wave =
        Math.sin(x * 0.035 + y * 0.02) * 18 +
        Math.cos(y * 0.045 - x * 0.015) * 14 +
        (hash2D(x >> 1, y >> 1) - 0.5) * 16;
      return {
        r: clampByte(base.r + wave),
        g: clampByte(base.g + wave * 0.9),
        b: clampByte(base.b + wave * 1.1),
      };
    }
    case 'polka_dots': {
      const cell = 24;
      const cx = (x % cell) - cell / 2;
      const cy = (y % cell) - cell / 2;
      const distSq = cx * cx + cy * cy;
      if (distSq < 28) {
        return {
          r: clampByte(base.r + (255 - base.r) * 0.62),
          g: clampByte(base.g + (255 - base.g) * 0.62),
          b: clampByte(base.b + (255 - base.b) * 0.62),
        };
      }
      return base;
    }
    case 'diagonal_stripes': {
      const band = (x + y) % 18;
      if (band < 7) {
        return {
          r: clampByte(base.r + (255 - base.r) * 0.35),
          g: clampByte(base.g + (255 - base.g) * 0.35),
          b: clampByte(base.b + (255 - base.b) * 0.35),
        };
      }
      return base;
    }
    case 'stardust': {
      const h = hash2D(x >> 1, y >> 1);
      if (h > 0.972) {
        return { r: 255, g: 250, b: 220 };
      }
      const shimmer = Math.sin(x * 0.06 + y * 0.06) * 12;
      return {
        r: clampByte(base.r + shimmer),
        g: clampByte(base.g + shimmer * 0.8),
        b: clampByte(base.b + shimmer * 1.2),
      };
    }
    case 'crosshatch': {
      const d1 = Math.abs(((x + y) % 12) - 6) < 1;
      const d2 = Math.abs(((x - y + 1200) % 12) - 6) < 1;
      if (d1 || d2) {
        return {
          r: clampByte(base.r * 0.78),
          g: clampByte(base.g * 0.78),
          b: clampByte(base.b * 0.78),
        };
      }
      return base;
    }
  }
}

export function sampleFillColorAt(
  x: number,
  y: number,
  box: RegionBox,
  style: FillStyle,
  solidRgb: RGB,
  gradientStopsRgb: RGB[]
): RGB {
  if (style.mode === 'solids') {
    return solidRgb;
  }
  if (style.mode === 'gradients') {
    const rad = (style.gradient.angle * Math.PI) / 180;
    const dx = Math.cos(rad);
    const dy = Math.sin(rad);
    const w = Math.max(1, box.maxX - box.minX);
    const h = Math.max(1, box.maxY - box.minY);
    const nx = (x - box.minX) / w - 0.5;
    const ny = (y - box.minY) / h - 0.5;
    const proj = nx * dx + ny * dy + 0.5;
    return interpolateGradientColor(gradientStopsRgb, proj);
  }
  return applyTextureModulation(solidRgb, x, y, style.textureId);
}
