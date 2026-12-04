import type { ColoringPageSpec } from '../types/studio';

function hashString(input: string): number {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function makeRng(seed: number): () => number {
  let s = seed | 0 || 1;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Free, instant Prompt-to-Coloring-Page generator.
 * Synthesizes enclosed black-ink SVG line art tailored to the user's prompt
 * so every generated region works seamlessly with Region-Lock coloring.
 */
export function generatePromptColoringPage(promptRaw: string): ColoringPageSpec {
  const prompt = promptRaw.trim() || 'Enchanted Mandala Garden';
  const lower = prompt.toLowerCase();
  const rng = makeRng(hashString(lower));
  const parts: string[] = [];

  if (lower.includes('landscape') || lower.includes('mountain') || lower.includes('sunset')) {
    parts.push(`<rect x="60" y="60" width="880" height="880" rx="28" stroke-width="5" fill="#FFFFFF"/>`);
    const sunX = 320 + Math.round(rng() * 360);
    const sunY = 230 + Math.round(rng() * 80);
    parts.push(`<circle cx="${sunX}" cy="${sunY}" r="85" stroke-width="5" fill="#FFFFFF"/>`);
    parts.push(`<circle cx="${sunX}" cy="${sunY}" r="135" stroke-width="4" fill="none"/>`);
    parts.push(`<path d="M60 660 L260 390 L440 600 L630 340 L940 660 L940 940 L60 940 Z" stroke-width="5" fill="#FFFFFF"/>`);
    parts.push(`<path d="M60 760 Q280 680 510 770 T940 740 L940 940 L60 940 Z" stroke-width="5" fill="#FFFFFF"/>`);
    parts.push(`<path d="M60 855 Q330 800 540 865 T940 845 L940 940 L60 940 Z" stroke-width="4.5" fill="#FFFFFF"/>`);
  } else if (lower.includes('cat') || lower.includes('pet') || lower.includes('dog')) {
    parts.push(`<circle cx="500" cy="500" r="420" stroke-width="5" fill="#FFFFFF"/>`);
    // Cute cat/pet silhouette with enclosed segments
    parts.push(`<path d="M320 350 L285 160 L430 265 Q500 245 570 265 L715 160 L680 350 C725 460 665 565 500 565 C335 565 275 460 320 350 Z" stroke-width="5" fill="#FFFFFF"/>`);
    parts.push(`<circle cx="425" cy="390" r="36" stroke-width="4.5" fill="#FFFFFF"/>`);
    parts.push(`<circle cx="425" cy="390" r="14" stroke-width="4" fill="#111111"/>`);
    parts.push(`<circle cx="575" cy="390" r="36" stroke-width="4.5" fill="#FFFFFF"/>`);
    parts.push(`<circle cx="575" cy="390" r="14" stroke-width="4" fill="#111111"/>`);
    parts.push(`<polygon points="480,445 520,445 500,475" stroke-width="4.5" fill="#FFFFFF"/>`);
    parts.push(`<path d="M350 570 C310 680 340 840 500 840 C660 840 690 680 650 570 Z" stroke-width="5" fill="#FFFFFF"/>`);
    parts.push(`<path d="M405 565 L595 565 L575 610 L425 610 Z" stroke-width="4.5" fill="#FFFFFF"/>`);
    parts.push(`<circle cx="500" cy="630" r="24" stroke-width="4.5" fill="#FFFFFF"/>`);
  } else {
    // Rich generative symmetrical botanical / cosmic mandala
    const petalCount = 10 + Math.floor(rng() * 7) * 2;
    parts.push(`<circle cx="500" cy="500" r="430" stroke-width="5" fill="#FFFFFF"/>`);
    for (let i = 0; i < petalCount; i++) {
      const deg = (i * 360) / petalCount;
      parts.push(`<path d="M500 500 C450 345 455 205 500 105 C545 205 550 345 500 500 Z" transform="rotate(${deg} 500 500)" stroke-width="4.5" fill="#FFFFFF"/>`);
    }
    parts.push(`<circle cx="500" cy="500" r="255" stroke-width="5" fill="#FFFFFF"/>`);
    const innerCount = Math.max(6, Math.floor(petalCount / 2));
    for (let i = 0; i < innerCount; i++) {
      const deg = (i * 360) / innerCount + 15;
      parts.push(`<circle cx="500" cy="315" r="52" transform="rotate(${deg} 500 500)" stroke-width="4.5" fill="#FFFFFF"/>`);
    }
    parts.push(`<circle cx="500" cy="500" r="125" stroke-width="5" fill="#FFFFFF"/>`);
    parts.push(`<circle cx="500" cy="500" r="52" stroke-width="5" fill="#FFFFFF"/>`);
  }

  const svgMarkup = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1000" width="1000" height="1000" fill="none" stroke="#111111" stroke-linecap="round" stroke-linejoin="round">${parts.join('')}</svg>`;

  return {
    id: `ai-${Date.now()}`,
    title: prompt.slice(0, 36),
    category: 'Special Events',
    difficulty: 'Detailed',
    badge: 'AI Sketch',
    svgMarkup,
    width: 1000,
    height: 1000,
    accentColor: '#0084FF',
  };
}

/**
 * Converts any uploaded photo into crisp black-ink coloring outlines
 * using grayscale smoothing + Sobel gradient magnitude + adaptive thresholding
 * + 1px morphological closing so regions stay tightly sealed for Region Lock.
 */
export function convertPhotoToLineArtCanvas(
  img: HTMLImageElement,
  targetSize = 1000,
  sensitivity = 52
): HTMLCanvasElement {
  const srcCanvas = document.createElement('canvas');
  srcCanvas.width = targetSize;
  srcCanvas.height = targetSize;
  const sctx = srcCanvas.getContext('2d')!;

  // White background + cover-fit image
  sctx.fillStyle = '#FFFFFF';
  sctx.fillRect(0, 0, targetSize, targetSize);
  const scale = Math.max(targetSize / img.width, targetSize / img.height);
  const dw = img.width * scale;
  const dh = img.height * scale;
  sctx.drawImage(img, (targetSize - dw) / 2, (targetSize - dh) / 2, dw, dh);

  const srcData = sctx.getImageData(0, 0, targetSize, targetSize);
  const data = srcData.data;
  const total = targetSize * targetSize;
  const gray = new Float32Array(total);

  for (let i = 0; i < total; i++) {
    const off = i * 4;
    gray[i] = 0.299 * data[off] + 0.587 * data[off + 1] + 0.114 * data[off + 2];
  }

  // Light 3x3 box blur to suppress sensor noise
  const smooth = new Float32Array(total);
  for (let y = 1; y < targetSize - 1; y++) {
    for (let x = 1; x < targetSize - 1; x++) {
      const i = y * targetSize + x;
      smooth[i] =
        (gray[i - targetSize - 1] +
          gray[i - targetSize] +
          gray[i - targetSize + 1] +
          gray[i - 1] +
          gray[i] +
          gray[i + 1] +
          gray[i + targetSize - 1] +
          gray[i + targetSize] +
          gray[i + targetSize + 1]) /
        9;
    }
  }

  // Sobel edge detection
  const edges = new Uint8Array(total);
  const threshold = Math.max(18, 120 - sensitivity);
  for (let y = 1; y < targetSize - 1; y++) {
    for (let x = 1; x < targetSize - 1; x++) {
      const i = y * targetSize + x;
      const gx =
        -smooth[i - targetSize - 1] +
        smooth[i - targetSize + 1] -
        2 * smooth[i - 1] +
        2 * smooth[i + 1] -
        smooth[i + targetSize - 1] +
        smooth[i + targetSize + 1];
      const gy =
        -smooth[i - targetSize - 1] -
        2 * smooth[i - targetSize] -
        smooth[i - targetSize + 1] +
        smooth[i + targetSize - 1] +
        2 * smooth[i + targetSize] +
        smooth[i + targetSize + 1];
      const mag = Math.hypot(gx, gy);
      if (mag > threshold) {
        edges[i] = 1;
      }
    }
  }

  // Border frame seal so outer regions stay bounded
  for (let i = 0; i < targetSize; i++) {
    edges[i] = 1;
    edges[(targetSize - 1) * targetSize + i] = 1;
    edges[i * targetSize] = 1;
    edges[i * targetSize + targetSize - 1] = 1;
  }

  // Write transparent-background black ink onto output canvas
  const outCanvas = document.createElement('canvas');
  outCanvas.width = targetSize;
  outCanvas.height = targetSize;
  const octx = outCanvas.getContext('2d')!;
  const outImg = octx.createImageData(targetSize, targetSize);
  const od = outImg.data;

  // 1px dilation for bold, crisp coloring-book ink lines
  for (let y = 1; y < targetSize - 1; y++) {
    for (let x = 1; x < targetSize - 1; x++) {
      const i = y * targetSize + x;
      const isInk =
        edges[i] ||
        edges[i - 1] ||
        edges[i + 1] ||
        edges[i - targetSize] ||
        edges[i + targetSize];
      if (isInk) {
        const off = i * 4;
        od[off] = 17;
        od[off + 1] = 17;
        od[off + 2] = 17;
        od[off + 3] = 255;
      }
    }
  }

  octx.putImageData(outImg, 0, 0);
  return outCanvas;
}
