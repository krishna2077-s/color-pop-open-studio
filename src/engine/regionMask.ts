export interface RegionBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  pixelCount: number;
}

export interface RegionMaskData {
  width: number;
  height: number;
  /** 0 = ink wall, >= 1 = unique enclosed region ID */
  regionMap: Int32Array;
  /**
   * 0 = not safe fringe, >= 1 = unique region ID whose anti-aliased edge
   * safely claims this semi-transparent outer ink pixel without touching any other region.
   */
  fringeOwner: Int32Array;
  /** 1 = dark ink outline wall, 0 = open fillable space */
  wallMask: Uint8Array;
  /** Bounding boxes indexed by regionId (1-based; index 0 is unused) */
  boxes: RegionBox[];
  regionCount: number;
  wallPixelCount: number;
  fillablePixelCount: number;
  buildTimeMs: number;
}

/**
 * Builds an airtight 4-connected region-label map and anti-aliased fringe map
 * from a rasterized line-art ImageData layer.
 *
 * Why 4-connected?
 * Diagonal 1px outline segments (e.g. a thin curve) meet diagonally at corners.
 * 8-connected traversal can jump diagonally across a 1px ink line, whereas
 * 4-connected traversal guarantees strokes and flood-fills NEVER leak out of
 * a body part across thin or diagonal outlines.
 */
export function buildRegionMask(
  lineImageData: ImageData,
  wallLumThreshold = 165,
  wallAlphaThreshold = 70
): RegionMaskData {
  const startMs = performance.now();
  const { width, height, data } = lineImageData;
  const total = width * height;

  const wallMask = new Uint8Array(total);
  const regionMap = new Int32Array(total);
  const fringeOwner = new Int32Array(total);

  let wallPixelCount = 0;

  for (let i = 0; i < total; i++) {
    const off = i * 4;
    const r = data[off];
    const g = data[off + 1];
    const b = data[off + 2];
    const a = data[off + 3];
    // Perceived luminance (BT.601)
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    if (a >= wallAlphaThreshold && lum <= wallLumThreshold) {
      wallMask[i] = 1;
      wallPixelCount++;
    }
  }

  // Reusable flat queue for zero-allocation BFS scanline flood labeling
  const queue = new Int32Array(total);
  const boxes: RegionBox[] = [{ minX: 0, minY: 0, maxX: 0, maxY: 0, pixelCount: 0 }];
  let currentRegionId = 0;
  let fillablePixelCount = 0;

  for (let idx = 0; idx < total; idx++) {
    if (wallMask[idx] === 1 || regionMap[idx] !== 0) {
      continue;
    }

    currentRegionId++;
    let minX = width;
    let minY = height;
    let maxX = 0;
    let maxY = 0;
    let pixelCount = 0;

    let head = 0;
    let tail = 0;
    queue[tail++] = idx;
    regionMap[idx] = currentRegionId;

    while (head < tail) {
      const cur = queue[head++];
      const x = cur % width;
      const y = (cur - x) / width;

      pixelCount++;
      fillablePixelCount++;
      if (x < minX) minX = x;
      if (x > maxX) maxX = x;
      if (y < minY) minY = y;
      if (y > maxY) maxY = y;

      // Left
      if (x > 0) {
        const left = cur - 1;
        if (wallMask[left] === 0 && regionMap[left] === 0) {
          regionMap[left] = currentRegionId;
          queue[tail++] = left;
        }
      }
      // Right
      if (x < width - 1) {
        const right = cur + 1;
        if (wallMask[right] === 0 && regionMap[right] === 0) {
          regionMap[right] = currentRegionId;
          queue[tail++] = right;
        }
      }
      // Up
      if (y > 0) {
        const up = cur - width;
        if (wallMask[up] === 0 && regionMap[up] === 0) {
          regionMap[up] = currentRegionId;
          queue[tail++] = up;
        }
      }
      // Down
      if (y < height - 1) {
        const down = cur + width;
        if (wallMask[down] === 0 && regionMap[down] === 0) {
          regionMap[down] = currentRegionId;
          queue[tail++] = down;
        }
      }
    }

    boxes.push({ minX, minY, maxX, maxY, pixelCount });
  }

  // Anti-aliased under-ink fringe pass:
  // Semi-transparent outer edge pixels of an outline can be claimed by a region
  // ONLY if ALL adjacent non-wall neighbors belong to that single same region.
  // If a wall pixel separates two distinct regions (e.g. an arm and the torso),
  // fringeOwner stays 0 so color NEVER bleeds across a thin outline.
  for (let y = 0; y < height; y++) {
    const rowOff = y * width;
    for (let x = 0; x < width; x++) {
      const i = rowOff + x;
      if (wallMask[i] === 0) continue;

      const off = i * 4;
      const a = data[off + 3];
      const lum = 0.299 * data[off] + 0.587 * data[off + 1] + 0.114 * data[off + 2];

      // Opaque dark spine of the outline is never painted under
      if (a >= 225 && lum <= 45) continue;

      let candidate = 0;
      let conflict = false;

      if (x > 0) {
        const n = regionMap[i - 1];
        if (n > 0) {
          candidate = n;
        }
      }
      if (x < width - 1 && !conflict) {
        const n = regionMap[i + 1];
        if (n > 0) {
          if (candidate === 0) candidate = n;
          else if (candidate !== n) conflict = true;
        }
      }
      if (y > 0 && !conflict) {
        const n = regionMap[i - width];
        if (n > 0) {
          if (candidate === 0) candidate = n;
          else if (candidate !== n) conflict = true;
        }
      }
      if (y < height - 1 && !conflict) {
        const n = regionMap[i + width];
        if (n > 0) {
          if (candidate === 0) candidate = n;
          else if (candidate !== n) conflict = true;
        }
      }

      if (!conflict && candidate > 0) {
        fringeOwner[i] = candidate;
      }
    }
  }

  return {
    width,
    height,
    regionMap,
    fringeOwner,
    wallMask,
    boxes,
    regionCount: currentRegionId,
    wallPixelCount,
    fillablePixelCount,
    buildTimeMs: Math.round((performance.now() - startMs) * 10) / 10,
  };
}

/**
 * Resolves the target regionId at canvas coordinate (x, y).
 * Returns 0 if the user tapped squarely on an opaque outline spine
 * (preventing accidental cross-border leaks), or the regionId if inside
 * a fillable body part or on its exclusive anti-aliased edge.
 */
export function resolveRegionAt(
  mask: RegionMaskData,
  x: number,
  y: number
): number {
  const ix = Math.floor(x);
  const iy = Math.floor(y);
  if (ix < 0 || iy < 0 || ix >= mask.width || iy >= mask.height) {
    return 0;
  }
  const idx = iy * mask.width + ix;
  const direct = mask.regionMap[idx];
  if (direct > 0) return direct;
  return mask.fringeOwner[idx];
}

/**
 * Checks whether a pixel index is permitted for painting under `lockedRegionId`.
 * When `lockedRegionId === null`, freehand mode is active (only opaque spine walls
 * don't need restriction, though ink layer still renders on top).
 */
export function isPixelAllowedInRegion(
  mask: RegionMaskData,
  idx: number,
  lockedRegionId: number
): boolean {
  return mask.regionMap[idx] === lockedRegionId || mask.fringeOwner[idx] === lockedRegionId;
}

/**
 * Composites pixels from `strokeData` onto `paintData` within `dirtyBox`,
 * strictly masking to `lockedRegionId` (when provided) so strokes NEVER cross
 * outside the outline of the started body part.
 */
export function compositeMaskedStroke(
  paintData: ImageData,
  strokeData: ImageData,
  mask: RegionMaskData,
  lockedRegionId: number | null,
  dirtyMinX: number,
  dirtyMinY: number,
  dirtyMaxX: number,
  dirtyMaxY: number,
  isEraser = false
): void {
  const { width, height } = mask;
  const x0 = Math.max(0, Math.floor(dirtyMinX));
  const y0 = Math.max(0, Math.floor(dirtyMinY));
  const x1 = Math.min(width - 1, Math.ceil(dirtyMaxX));
  const y1 = Math.min(height - 1, Math.ceil(dirtyMaxY));

  const dst = paintData.data;
  const src = strokeData.data;

  for (let y = y0; y <= y1; y++) {
    const row = y * width;
    for (let x = x0; x <= x1; x++) {
      const idx = row + x;
      if (lockedRegionId !== null && !isPixelAllowedInRegion(mask, idx, lockedRegionId)) {
        continue;
      }
      const off = idx * 4;
      const sa = src[off + 3];
      if (sa === 0) continue;

      if (isEraser) {
        const eraseFactor = 1 - sa / 255;
        dst[off + 3] = Math.round(dst[off + 3] * eraseFactor);
        if (dst[off + 3] === 0) {
          dst[off] = 0;
          dst[off + 1] = 0;
          dst[off + 2] = 0;
        }
        continue;
      }

      // Standard Porter-Duff source-over alpha blend
      const sAlpha = sa / 255;
      const dAlpha = dst[off + 3] / 255;
      const outAlpha = sAlpha + dAlpha * (1 - sAlpha);
      if (outAlpha <= 0) continue;

      const invOut = 1 / outAlpha;
      dst[off] = Math.round((src[off] * sAlpha + dst[off] * dAlpha * (1 - sAlpha)) * invOut);
      dst[off + 1] = Math.round(
        (src[off + 1] * sAlpha + dst[off + 1] * dAlpha * (1 - sAlpha)) * invOut
      );
      dst[off + 2] = Math.round(
        (src[off + 2] * sAlpha + dst[off + 2] * dAlpha * (1 - sAlpha)) * invOut
      );
      dst[off + 3] = Math.round(outAlpha * 255);
    }
  }
}
