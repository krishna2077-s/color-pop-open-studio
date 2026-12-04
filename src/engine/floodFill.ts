import type { FillStyle } from '../types/studio';
import { hexToRgb, sampleFillColorAt } from './colorTools';
import { isPixelAllowedInRegion, resolveRegionAt, type RegionMaskData } from './regionMask';

export interface FloodFillResult {
  filled: boolean;
  regionId: number;
  pixelsChanged: number;
  reason?: 'outline_wall' | 'out_of_bounds';
}

/**
 * Performs an instant, region-locked fill inside the exact enclosed body part
 * at `(startX, startY)`. Because pixels are filtered strictly through
 * `regionMap` + `fringeOwner`, the fill can NEVER cross outside the outline
 * into adjacent body parts or the background.
 */
export function floodFillRegion(
  paintData: ImageData,
  mask: RegionMaskData,
  startX: number,
  startY: number,
  fillStyle: FillStyle
): FloodFillResult {
  const ix = Math.floor(startX);
  const iy = Math.floor(startY);
  if (ix < 0 || iy < 0 || ix >= mask.width || iy >= mask.height) {
    return { filled: false, regionId: 0, pixelsChanged: 0, reason: 'out_of_bounds' };
  }

  const regionId = resolveRegionAt(mask, ix, iy);
  if (regionId === 0) {
    return { filled: false, regionId: 0, pixelsChanged: 0, reason: 'outline_wall' };
  }

  const box = mask.boxes[regionId];
  if (!box) {
    return { filled: false, regionId: 0, pixelsChanged: 0, reason: 'out_of_bounds' };
  }

  const solidRgb = hexToRgb(fillStyle.solidHex);
  const gradientStopsRgb = fillStyle.gradient.stops.map(hexToRgb);
  const dst = paintData.data;

  // Expand scan bounds by 1px to capture anti-aliased fringe pixels bordering the box
  const minX = Math.max(0, box.minX - 1);
  const minY = Math.max(0, box.minY - 1);
  const maxX = Math.min(mask.width - 1, box.maxX + 1);
  const maxY = Math.min(mask.height - 1, box.maxY + 1);

  let pixelsChanged = 0;

  for (let y = minY; y <= maxY; y++) {
    const row = y * mask.width;
    for (let x = minX; x <= maxX; x++) {
      const idx = row + x;
      if (!isPixelAllowedInRegion(mask, idx, regionId)) continue;

      const color = sampleFillColorAt(x, y, box, fillStyle, solidRgb, gradientStopsRgb);
      const off = idx * 4;
      dst[off] = color.r;
      dst[off + 1] = color.g;
      dst[off + 2] = color.b;
      dst[off + 3] = 255;
      pixelsChanged++;
    }
  }

  return { filled: true, regionId, pixelsChanged };
}
