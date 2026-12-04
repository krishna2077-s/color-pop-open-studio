import { describe, expect, it } from 'vitest';
import { buildRegionMask, compositeMaskedStroke, resolveRegionAt } from '../src/engine/regionMask';
import { floodFillRegion } from '../src/engine/floodFill';
import { GRADIENT_PRESETS } from '../src/engine/colorTools';
import type { FillStyle } from '../src/types/studio';

function makeImageData(width: number, height: number, fillRgba?: [number, number, number, number]): ImageData {
  const data = new Uint8ClampedArray(width * height * 4);
  if (fillRgba) {
    for (let i = 0; i < width * height; i++) {
      data[i * 4] = fillRgba[0];
      data[i * 4 + 1] = fillRgba[1];
      data[i * 4 + 2] = fillRgba[2];
      data[i * 4 + 3] = fillRgba[3];
    }
  }
  return { width, height, data, colorSpace: 'srgb' } as ImageData;
}

function setPixel(img: ImageData, x: number, y: number, r: number, g: number, b: number, a: number) {
  const off = (y * img.width + x) * 4;
  img.data[off] = r;
  img.data[off + 1] = g;
  img.data[off + 2] = b;
  img.data[off + 3] = a;
}

const DEFAULT_STYLE: FillStyle = {
  mode: 'solids',
  solidHex: '#FF3366',
  gradient: GRADIENT_PRESETS[0],
  textureId: 'paper_grain',
};

describe('Region-Lock Outline Containment Engine', () => {
  it('isolates enclosed body parts across diagonal 1px outlines without leaking', () => {
    // Create a 20x20 outline canvas with a diagonal 1px black line from (0,19) to (19,0)
    const lineImg = makeImageData(20, 20, [0, 0, 0, 0]);
    for (let i = 0; i < 20; i++) {
      setPixel(lineImg, i, 19 - i, 10, 10, 10, 255);
    }

    const mask = buildRegionMask(lineImg);
    expect(mask.regionCount).toBe(2);

    const topLeftRegion = resolveRegionAt(mask, 2, 2);
    const bottomRightRegion = resolveRegionAt(mask, 17, 17);
    expect(topLeftRegion).toBeGreaterThan(0);
    expect(bottomRightRegion).toBeGreaterThan(0);
    expect(topLeftRegion).not.toBe(bottomRightRegion);

    // Flood fill top-left body part
    const paint = makeImageData(20, 20, [0, 0, 0, 0]);
    const res = floodFillRegion(paint, mask, 2, 2, DEFAULT_STYLE);
    expect(res.filled).toBe(true);
    expect(res.regionId).toBe(topLeftRegion);

    // Bottom-right must remain completely untouched (alpha === 0)
    const brOff = (17 * 20 + 17) * 4;
    expect(paint.data[brOff + 3]).toBe(0);

    // Top-left must be filled with #FF3366
    const tlOff = (2 * 20 + 2) * 4;
    expect(paint.data[tlOff]).toBe(255);
    expect(paint.data[tlOff + 1]).toBe(51);
    expect(paint.data[tlOff + 2]).toBe(102);
    expect(paint.data[tlOff + 3]).toBe(255);
  });

  it('refuses to flood-fill when user taps squarely on the opaque outline spine', () => {
    const lineImg = makeImageData(16, 16, [0, 0, 0, 0]);
    for (let y = 0; y < 16; y++) {
      setPixel(lineImg, 8, y, 0, 0, 0, 255);
      setPixel(lineImg, 7, y, 0, 0, 0, 255);
    }
    const mask = buildRegionMask(lineImg);
    const paint = makeImageData(16, 16, [0, 0, 0, 0]);
    const res = floodFillRegion(paint, mask, 8, 8, DEFAULT_STYLE);
    expect(res.filled).toBe(false);
    expect(res.reason).toBe('outline_wall');
  });

  it('clips freehand brush strokes strictly to the started body-part region', () => {
    // Two compartments separated by a vertical wall at x=10
    const lineImg = makeImageData(24, 24, [0, 0, 0, 0]);
    for (let y = 0; y < 24; y++) {
      setPixel(lineImg, 10, y, 0, 0, 0, 255);
      setPixel(lineImg, 11, y, 0, 0, 0, 255);
    }
    const mask = buildRegionMask(lineImg);
    const leftRegion = resolveRegionAt(mask, 4, 12);

    // Simulate a careless wide brush stroke spanning across x=0..23
    const stroke = makeImageData(24, 24, [0, 132, 255, 255]);
    const paint = makeImageData(24, 24, [0, 0, 0, 0]);

    compositeMaskedStroke(paint, stroke, mask, leftRegion, 0, 0, 23, 23, false);

    // Left compartment (x=4, y=12) gets painted
    const leftOff = (12 * 24 + 4) * 4;
    expect(paint.data[leftOff + 3]).toBe(255);
    expect(paint.data[leftOff + 2]).toBe(255);

    // Right compartment (x=18, y=12) MUST remain empty despite full-width stroke
    const rightOff = (12 * 24 + 18) * 4;
    expect(paint.data[rightOff + 3]).toBe(0);
  });
});
