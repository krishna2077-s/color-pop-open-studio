import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronLeft,
  Download,
  Lock,
  Unlock,
  PenTool,
  Redo2,
  RotateCcw,
  ShieldCheck,
  SlidersHorizontal,
  Trash2,
  Undo2,
  ZoomIn,
  ZoomOut,
  X,
} from 'lucide-react';
import type {
  BrushId,
  ColorMode,
  ColoringPageSpec,
  FillStyle,
  RegionStats,
  TextureId,
} from '../types/studio';
import {
  GRADIENT_PRESETS,
  PALETTE_GROUPS,
  TEXTURE_PRESETS,
  generateShadeStops,
  rgbToHex,
} from '../engine/colorTools';
import {
  BRUSH_DEFINITIONS,
  applySmudgeSegment,
  renderBrushSegment,
  type DirtyRect,
  type StrokePoint,
} from '../engine/brushes';
import { floodFillRegion } from '../engine/floodFill';
import {
  buildRegionMask,
  compositeMaskedStroke,
  isPixelAllowedInRegion,
  resolveRegionAt,
  type RegionMaskData,
} from '../engine/regionMask';
import { BrushIcon } from './BrushIcon';
import { OutlineLockModal } from './OutlineLockModal';

interface ColoringStudioProps {
  page: ColoringPageSpec;
  customLineCanvas?: HTMLCanvasElement | null;
  onBack: () => void;
}

const CANVAS_SIZE = 1000;
const MAX_HISTORY = 25;

export function ColoringStudio({ page, customLineCanvas, onBack }: ColoringStudioProps) {
  const displayCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const paintCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const lineCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const strokeCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const maskRef = useRef<RegionMaskData | null>(null);

  const historyRef = useRef<ImageData[]>([]);
  const historyIndexRef = useRef<number>(-1);

  const [brushId, setBrushId] = useState<BrushId>('watercolor');
  const [brushSize, setBrushSize] = useState<number>(28);
  const [brushOpacity, setBrushOpacity] = useState<number>(0.78);
  const [colorMode, setColorMode] = useState<ColorMode>('solids');
  const [solidHex, setSolidHex] = useState<string>('#FF3366');
  const [gradientId, setGradientId] = useState<string>(GRADIENT_PRESETS[0].id);
  const [textureId, setTextureId] = useState<TextureId>('paper_grain');
  const [paletteIndex, setPaletteIndex] = useState<number>(0);

  const [outlineLock, setOutlineLock] = useState<boolean>(true);
  const [pencilOnly, setPencilOnly] = useState<boolean>(false);
  const [lockedRegionBadge, setLockedRegionBadge] = useState<number | null>(null);
  const [statusMessage, setStatusMessage] = useState<string>('All 11 brushes unlocked free');
  const [regionStats, setRegionStats] = useState<RegionStats | null>(null);
  const [showExplainModal, setShowExplainModal] = useState<boolean>(false);
  const [drawerOpen, setDrawerOpen] = useState<boolean>(true);

  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [canRedo, setCanRedo] = useState<boolean>(false);

  // Viewport transform (pan + zoom for iPad pinch/scroll)
  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const zoomRef = useRef(1);
  const panRef = useRef({ x: 0, y: 0 });
  zoomRef.current = zoom;
  panRef.current = pan;

  // Active stroke & multi-touch refs
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number; midX: number; midY: number; panX: number; panY: number } | null>(null);
  const isPanningRef = useRef<boolean>(false);
  const panAnchorRef = useRef<{ x: number; y: number; startPanX: number; startPanY: number } | null>(null);

  const drawingStateRef = useRef<{
    active: boolean;
    pointerId: number | null;
    lastPoint: StrokePoint | null;
    lockedRegionId: number | null;
    dirty: DirtyRect | null;
    distance: number;
    preStrokeSnapshot: ImageData | null;
    smudgePaintData: ImageData | null;
  }>({
    active: false,
    pointerId: null,
    lastPoint: null,
    lockedRegionId: null,
    dirty: null,
    distance: 0,
    preStrokeSnapshot: null,
    smudgePaintData: null,
  });

  const activeGradient = useMemo(
    () => GRADIENT_PRESETS.find((g) => g.id === gradientId) ?? GRADIENT_PRESETS[0],
    [gradientId]
  );

  const fillStyle: FillStyle = useMemo(
    () => ({
      mode: colorMode,
      solidHex,
      gradient: activeGradient,
      textureId,
    }),
    [colorMode, solidHex, activeGradient, textureId]
  );

  const shadeStops = useMemo(() => generateShadeStops(solidHex), [solidHex]);

  const syncHistoryFlags = useCallback(() => {
    setCanUndo(historyIndexRef.current > 0);
    setCanRedo(historyIndexRef.current < historyRef.current.length - 1);
  }, []);

  const pushHistorySnapshot = useCallback(
    (snapshot: ImageData) => {
      const next = historyRef.current.slice(0, historyIndexRef.current + 1);
      next.push(snapshot);
      if (next.length > MAX_HISTORY) {
        next.shift();
      }
      historyRef.current = next;
      historyIndexRef.current = next.length - 1;
      syncHistoryFlags();
    },
    [syncHistoryFlags]
  );

  const redrawFullComposite = useCallback(() => {
    const display = displayCanvasRef.current;
    const paint = paintCanvasRef.current;
    const line = lineCanvasRef.current;
    if (!display || !paint || !line) return;
    const ctx = display.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    ctx.drawImage(paint, 0, 0);
    ctx.drawImage(line, 0, 0);
  }, []);

  /**
   * Renders live masked preview of `strokeCanvas` + `paintCanvas` + `lineCanvas`
   * restricted strictly to `dirty` and `lockedRegionId`.
   */
  const renderLiveStrokePreview = useCallback(
    (dirty: DirtyRect, lockedRegionId: number | null, isEraser: boolean) => {
      const display = displayCanvasRef.current;
      const paint = paintCanvasRef.current;
      const stroke = strokeCanvasRef.current;
      const line = lineCanvasRef.current;
      const mask = maskRef.current;
      if (!display || !paint || !stroke || !line || !mask) return;

      const dctx = display.getContext('2d');
      const pctx = paint.getContext('2d');
      const sctx = stroke.getContext('2d');
      if (!dctx || !pctx || !sctx) return;

      const x0 = Math.max(0, Math.floor(dirty.minX));
      const y0 = Math.max(0, Math.floor(dirty.minY));
      const x1 = Math.min(CANVAS_SIZE - 1, Math.ceil(dirty.maxX));
      const y1 = Math.min(CANVAS_SIZE - 1, Math.ceil(dirty.maxY));
      const w = x1 - x0 + 1;
      const h = y1 - y0 + 1;
      if (w <= 0 || h <= 0) return;

      const paintSlice = pctx.getImageData(x0, y0, w, h);
      const strokeSlice = sctx.getImageData(x0, y0, w, h);
      const out = paintSlice.data;
      const sData = strokeSlice.data;

      for (let ly = 0; ly < h; ly++) {
        const gy = y0 + ly;
        const maskRow = gy * CANVAS_SIZE;
        const localRow = ly * w;
        for (let lx = 0; lx < w; lx++) {
          const gx = x0 + lx;
          const idx = maskRow + gx;
          if (lockedRegionId !== null && !isPixelAllowedInRegion(mask, idx, lockedRegionId)) {
            continue;
          }
          const off = (localRow + lx) * 4;
          const sa = sData[off + 3];
          if (sa === 0) continue;

          if (isEraser) {
            out[off + 3] = Math.round(out[off + 3] * (1 - sa / 255));
          } else {
            const sA = sa / 255;
            const dA = out[off + 3] / 255;
            const outA = sA + dA * (1 - sA);
            if (outA <= 0) continue;
            const inv = 1 / outA;
            out[off] = Math.round((sData[off] * sA + out[off] * dA * (1 - sA)) * inv);
            out[off + 1] = Math.round((sData[off + 1] * sA + out[off + 1] * dA * (1 - sA)) * inv);
            out[off + 2] = Math.round((sData[off + 2] * sA + out[off + 2] * dA * (1 - sA)) * inv);
            out[off + 3] = Math.round(outA * 255);
          }
        }
      }

      // Flatten onto pure white paper before drawing ink outline on top
      for (let i = 0; i < out.length; i += 4) {
        const a = out[i + 3] / 255;
        out[i] = Math.round(out[i] * a + 255 * (1 - a));
        out[i + 1] = Math.round(out[i + 1] * a + 255 * (1 - a));
        out[i + 2] = Math.round(out[i + 2] * a + 255 * (1 - a));
        out[i + 3] = 255;
      }

      dctx.putImageData(paintSlice, x0, y0);
      dctx.drawImage(line, x0, y0, w, h, x0, y0, w, h);
    },
    []
  );

  // Initialize canvases & build Region-Lock map when page loads
  useEffect(() => {
    const paint = document.createElement('canvas');
    paint.width = CANVAS_SIZE;
    paint.height = CANVAS_SIZE;
    paintCanvasRef.current = paint;

    const line = document.createElement('canvas');
    line.width = CANVAS_SIZE;
    line.height = CANVAS_SIZE;
    lineCanvasRef.current = line;

    const stroke = document.createElement('canvas');
    stroke.width = CANVAS_SIZE;
    stroke.height = CANVAS_SIZE;
    strokeCanvasRef.current = stroke;

    const lctx = line.getContext('2d', { willReadFrequently: true })!;
    const pctx = paint.getContext('2d', { willReadFrequently: true })!;

    const finalizeMask = () => {
      const lineData = lctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      // Convert white SVG fills to transparent so paint layer shows cleanly underneath
      const ld = lineData.data;
      for (let i = 0; i < ld.length; i += 4) {
        const lum = 0.299 * ld[i] + 0.587 * ld[i + 1] + 0.114 * ld[i + 2];
        if (lum > 235) {
          ld[i + 3] = 0;
        }
      }
      lctx.putImageData(lineData, 0, 0);

      const mask = buildRegionMask(lineData);
      maskRef.current = mask;
      setRegionStats({
        regionCount: mask.regionCount,
        wallPixelCount: mask.wallPixelCount,
        fillablePixelCount: mask.fillablePixelCount,
        buildTimeMs: mask.buildTimeMs,
      });

      const emptyPaint = pctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      historyRef.current = [emptyPaint];
      historyIndexRef.current = 0;
      syncHistoryFlags();
      redrawFullComposite();
      setZoom(1);
      setPan({ x: 0, y: 0 });
    };

    if (customLineCanvas) {
      lctx.drawImage(customLineCanvas, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
      finalizeMask();
      return;
    }

    const img = new Image();
    const blob = new Blob([page.svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    img.onload = () => {
      lctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      lctx.drawImage(img, 0, 0, CANVAS_SIZE, CANVAS_SIZE);
      URL.revokeObjectURL(url);
      finalizeMask();
    };
    img.src = url;

    return () => {
      URL.revokeObjectURL(url);
    };
  }, [page, customLineCanvas, redrawFullComposite, syncHistoryFlags]);

  const selectBrush = (id: BrushId) => {
    setBrushId(id);
    const def = BRUSH_DEFINITIONS.find((b) => b.id === id);
    if (def) {
      setBrushSize(def.defaultSize);
      setBrushOpacity(def.defaultOpacity);
      setStatusMessage(`${def.name} selected`);
    }
  };

  const handleUndo = () => {
    if (historyIndexRef.current <= 0 || !paintCanvasRef.current) return;
    historyIndexRef.current -= 1;
    const snap = historyRef.current[historyIndexRef.current];
    paintCanvasRef.current.getContext('2d')?.putImageData(snap, 0, 0);
    redrawFullComposite();
    syncHistoryFlags();
    setStatusMessage('Undid last action');
  };

  const handleRedo = () => {
    if (historyIndexRef.current >= historyRef.current.length - 1 || !paintCanvasRef.current) return;
    historyIndexRef.current += 1;
    const snap = historyRef.current[historyIndexRef.current];
    paintCanvasRef.current.getContext('2d')?.putImageData(snap, 0, 0);
    redrawFullComposite();
    syncHistoryFlags();
    setStatusMessage('Redid action');
  };

  const handleClearPaint = () => {
    const paint = paintCanvasRef.current;
    if (!paint) return;
    const pctx = paint.getContext('2d', { willReadFrequently: true });
    if (!pctx) return;
    pctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    pushHistorySnapshot(pctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE));
    redrawFullComposite();
    setStatusMessage('Canvas paint cleared — outlines preserved');
  };

  const handleExportPng = () => {
    const display = displayCanvasRef.current;
    if (!display) return;
    const link = document.createElement('a');
    link.download = `${page.id}-color-pop-free.png`;
    link.href = display.toDataURL('image/png');
    link.click();
    setStatusMessage('Exported high-res PNG artwork!');
  };

  const clientToCanvas = (clientX: number, clientY: number): { x: number; y: number } => {
    const canvas = displayCanvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * CANVAS_SIZE;
    const y = ((clientY - rect.top) / rect.height) * CANVAS_SIZE;
    return { x, y };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });

    // Multi-touch pinch/pan when 2 fingers touch on iPad
    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = {
        dist: Math.max(10, dist),
        zoom: zoomRef.current,
        midX: (pts[0].x + pts[1].x) / 2,
        midY: (pts[0].y + pts[1].y) / 2,
        panX: panRef.current.x,
        panY: panRef.current.y,
      };
      drawingStateRef.current.active = false;
      return;
    }

    // Palm rejection / Pencil-Only mode: finger touches pan instead of painting
    if (pencilOnly && e.pointerType === 'touch') {
      isPanningRef.current = true;
      panAnchorRef.current = {
        x: e.clientX,
        y: e.clientY,
        startPanX: panRef.current.x,
        startPanY: panRef.current.y,
      };
      return;
    }

    const mask = maskRef.current;
    const paint = paintCanvasRef.current;
    const stroke = strokeCanvasRef.current;
    if (!mask || !paint || !stroke) return;

    const pctx = paint.getContext('2d', { willReadFrequently: true });
    const sctx = stroke.getContext('2d', { willReadFrequently: true });
    if (!pctx || !sctx) return;

    const pt = clientToCanvas(e.clientX, e.clientY);
    const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.7;

    // Eyedropper tool
    if (brushId === 'eyedropper') {
      const ix = Math.max(0, Math.min(CANVAS_SIZE - 1, Math.floor(pt.x)));
      const iy = Math.max(0, Math.min(CANVAS_SIZE - 1, Math.floor(pt.y)));
      const px = pctx.getImageData(ix, iy, 1, 1).data;
      if (px[3] > 20) {
        const picked = rgbToHex({ r: px[0], g: px[1], b: px[2] });
        setSolidHex(picked);
        setColorMode('solids');
        setStatusMessage(`Picked color ${picked}`);
      } else {
        setStatusMessage('Tap on a colored region to sample');
      }
      return;
    }

    // Region-Locked Tap-to-Fill Bucket
    if (brushId === 'bucket') {
      const paintData = pctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
      const res = floodFillRegion(paintData, mask, pt.x, pt.y, fillStyle);
      if (res.filled) {
        pctx.putImageData(paintData, 0, 0);
        pushHistorySnapshot(paintData);
        redrawFullComposite();
        setLockedRegionBadge(res.regionId);
        setStatusMessage(`Filled Region #${res.regionId} (${res.pixelsChanged.toLocaleString()} px) — zero bleed`);
      } else {
        setStatusMessage('Outline wall protected — tap inside a region to fill');
      }
      return;
    }

    // Freehand Brush / Smudge / Eraser stroke start
    const regionAtStart = resolveRegionAt(mask, pt.x, pt.y);
    const lockedId = outlineLock ? (regionAtStart > 0 ? regionAtStart : null) : null;

    if (outlineLock && regionAtStart === 0) {
      setStatusMessage('Started on outline border — waiting to enter a body part...');
    } else if (outlineLock && lockedId) {
      setLockedRegionBadge(lockedId);
      setStatusMessage(`Locked inside Body Part / Region #${lockedId}`);
    }

    sctx.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    const preSnap = pctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);

    const startPoint: StrokePoint = { x: pt.x, y: pt.y, pressure };
    let initialDirty: DirtyRect = {
      minX: pt.x - brushSize,
      minY: pt.y - brushSize,
      maxX: pt.x + brushSize,
      maxY: pt.y + brushSize,
    };

    if (brushId === 'smudge') {
      const smudgeCopy = new ImageData(new Uint8ClampedArray(preSnap.data), CANVAS_SIZE, CANVAS_SIZE);
      drawingStateRef.current = {
        active: true,
        pointerId: e.pointerId,
        lastPoint: startPoint,
        lockedRegionId: outlineLock ? (regionAtStart > 0 ? regionAtStart : 0) : null,
        dirty: initialDirty,
        distance: 0,
        preStrokeSnapshot: preSnap,
        smudgePaintData: smudgeCopy,
      };
      return;
    }

    // Only draw initial dab if freehand OR already inside a valid region
    if (!outlineLock || regionAtStart > 0) {
      const res = renderBrushSegment(sctx, brushId, startPoint, startPoint, brushSize, brushOpacity, fillStyle, 0);
      initialDirty = res.dirty;
      renderLiveStrokePreview(initialDirty, lockedId, brushId === 'eraser');
    }

    drawingStateRef.current = {
      active: true,
      pointerId: e.pointerId,
      lastPoint: startPoint,
      lockedRegionId: outlineLock ? (regionAtStart > 0 ? regionAtStart : 0) : null,
      dirty: initialDirty,
      distance: 0,
      preStrokeSnapshot: preSnap,
      smudgePaintData: null,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    // Pinch zoom / two-finger pan
    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const ratio = dist / pinchStartRef.current.dist;
      const nextZoom = Math.max(0.65, Math.min(4.5, pinchStartRef.current.zoom * ratio));
      setZoom(nextZoom);
      setPan({
        x: pinchStartRef.current.panX + (midX - pinchStartRef.current.midX),
        y: pinchStartRef.current.panY + (midY - pinchStartRef.current.midY),
      });
      return;
    }

    if (isPanningRef.current && panAnchorRef.current) {
      setPan({
        x: panAnchorRef.current.startPanX + (e.clientX - panAnchorRef.current.x),
        y: panAnchorRef.current.startPanY + (e.clientY - panAnchorRef.current.y),
      });
      return;
    }

    const st = drawingStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId || !st.lastPoint) return;

    const mask = maskRef.current;
    const stroke = strokeCanvasRef.current;
    const paint = paintCanvasRef.current;
    if (!mask || !stroke || !paint) return;

    const pt = clientToCanvas(e.clientX, e.clientY);
    const pressure = e.pointerType === 'pen' && e.pressure > 0 ? e.pressure : 0.7;
    const nextPoint: StrokePoint = { x: pt.x, y: pt.y, pressure };

    // If user started right on an ink wall under Outline Lock, capture the first body part entered
    if (outlineLock && st.lockedRegionId === 0) {
      const entered = resolveRegionAt(mask, pt.x, pt.y);
      if (entered === 0) {
        st.lastPoint = nextPoint;
        return;
      }
      st.lockedRegionId = entered;
      setLockedRegionBadge(entered);
      setStatusMessage(`Locked inside Body Part / Region #${entered}`);
    }

    if (brushId === 'smudge' && st.smudgePaintData) {
      const smudgeDirty = applySmudgeSegment(
        st.smudgePaintData,
        mask,
        st.lockedRegionId,
        st.lastPoint,
        nextPoint,
        brushSize,
        brushOpacity
      );
      const pctx = paint.getContext('2d', { willReadFrequently: true });
      if (pctx) {
        pctx.putImageData(st.smudgePaintData, 0, 0);
        redrawFullComposite();
      }
      st.dirty = smudgeDirty;
      st.lastPoint = nextPoint;
      return;
    }

    const sctx = stroke.getContext('2d', { willReadFrequently: true });
    if (!sctx) return;

    const { dirty, nextDistance } = renderBrushSegment(
      sctx,
      brushId,
      st.lastPoint,
      nextPoint,
      brushSize,
      brushOpacity,
      fillStyle,
      st.distance
    );

    st.distance = nextDistance;
    st.lastPoint = nextPoint;
    st.dirty = st.dirty
      ? {
          minX: Math.min(st.dirty.minX, dirty.minX),
          minY: Math.min(st.dirty.minY, dirty.minY),
          maxX: Math.max(st.dirty.maxX, dirty.maxX),
          maxY: Math.max(st.dirty.maxY, dirty.maxY),
        }
      : dirty;

    renderLiveStrokePreview(dirty, st.lockedRegionId, brushId === 'eraser');
  };

  const finishPointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }
    if (isPanningRef.current && activePointersRef.current.size === 0) {
      isPanningRef.current = false;
      panAnchorRef.current = null;
    }

    const st = drawingStateRef.current;
    if (!st.active || st.pointerId !== e.pointerId) return;

    const paint = paintCanvasRef.current;
    const stroke = strokeCanvasRef.current;
    const mask = maskRef.current;

    if (paint && stroke && mask && st.dirty && brushId !== 'smudge') {
      const pctx = paint.getContext('2d', { willReadFrequently: true });
      const sctx = stroke.getContext('2d', { willReadFrequently: true });
      if (pctx && sctx && (!outlineLock || (st.lockedRegionId !== null && st.lockedRegionId > 0))) {
        const paintData = pctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        const strokeData = sctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE);
        compositeMaskedStroke(
          paintData,
          strokeData,
          mask,
          outlineLock ? st.lockedRegionId : null,
          st.dirty.minX,
          st.dirty.minY,
          st.dirty.maxX,
          st.dirty.maxY,
          brushId === 'eraser'
        );
        pctx.putImageData(paintData, 0, 0);
        pushHistorySnapshot(paintData);
        redrawFullComposite();
      }
      sctx?.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
    } else if (paint && brushId === 'smudge') {
      const pctx = paint.getContext('2d', { willReadFrequently: true });
      if (pctx) {
        pushHistorySnapshot(pctx.getImageData(0, 0, CANVAS_SIZE, CANVAS_SIZE));
      }
    }

    drawingStateRef.current = {
      active: false,
      pointerId: null,
      lastPoint: null,
      lockedRegionId: null,
      dirty: null,
      distance: 0,
      preStrokeSnapshot: null,
      smudgePaintData: null,
    };
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    const delta = e.deltaY < 0 ? 1.1 : 0.91;
    setZoom((z) => Math.max(0.65, Math.min(4.5, Number((z * delta).toFixed(2)))));
  };

  return (
    <div className="studio-lock flex flex-col lg:flex-row w-full bg-[#F5F7FB]">
      {/* LEFT: Canvas Workspace */}
      <div className="relative flex-1 flex flex-col min-w-0 min-h-0 overflow-hidden bg-[#EEF2F9]">
        {/* Top Floating Header Pill */}
        <div className="z-20 flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 bg-white/90 backdrop-blur-md border-b border-slate-200/80">
          <div className="flex items-center gap-2.5">
            <button
              onClick={onBack}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              Gallery
            </button>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-sm font-extrabold text-slate-900 truncate max-w-[180px] sm:max-w-xs">
                  {page.title}
                </h1>
                <span className="hidden sm:inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-emerald-50 text-emerald-700 border border-emerald-200">
                  100% Free Unlocked
                </span>
              </div>
              <p className="text-[11px] font-medium text-slate-500">{statusMessage}</p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowExplainModal(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#F4F8FF] hover:bg-blue-100/70 text-[#0084FF] border border-blue-200 text-xs font-bold cursor-pointer"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>How Outline Lock Works</span>
            </button>

            <button
              onClick={() => setDrawerOpen((d) => !d)}
              className="lg:hidden inline-flex items-center gap-1 px-3 py-1.5 rounded-full bg-slate-900 text-white text-xs font-bold cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              {drawerOpen ? 'Hide Tools' : 'Brushes'}
            </button>
          </div>
        </div>

        {/* Zoomable Paper Canvas Area */}
        <div
          className="relative flex-1 flex items-center justify-center overflow-hidden p-3 sm:p-6"
          onWheel={handleWheel}
        >
          {/* Floating Outline Lock Indicator Chip */}
          <div className="pointer-events-none absolute top-3 left-4 z-10 flex items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[11px] font-bold shadow-sm border ${
                outlineLock
                  ? 'bg-white/95 text-[#0084FF] border-blue-200'
                  : 'bg-amber-50/95 text-amber-700 border-amber-200'
              }`}
            >
              {outlineLock ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
              {outlineLock
                ? lockedRegionBadge
                  ? `Outline Lock ON • Region #${lockedRegionBadge}`
                  : `Outline Lock ON • ${regionStats?.regionCount ?? '…'} Regions`
                : 'Freehand Mode (Unclipped)'}
            </span>
          </div>

          {/* Floating Bottom Zoom Controls */}
          <div className="absolute bottom-3 left-4 z-10 flex items-center gap-1.5 px-2.5 py-1.5 rounded-full bg-white/95 shadow-md border border-slate-200 text-xs font-bold text-slate-700">
            <button
              onClick={() => setZoom((z) => Math.max(0.65, Number((z - 0.2).toFixed(2))))}
              aria-label="Zoom out"
              className="p-1 rounded-full hover:bg-slate-100 cursor-pointer"
            >
              <ZoomOut className="w-3.5 h-3.5" />
            </button>
            <span className="min-w-[44px] text-center">{Math.round(zoom * 100)}%</span>
            <button
              onClick={() => setZoom((z) => Math.min(4.5, Number((z + 0.2).toFixed(2))))}
              aria-label="Zoom in"
              className="p-1 rounded-full hover:bg-slate-100 cursor-pointer"
            >
              <ZoomIn className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => {
                setZoom(1);
                setPan({ x: 0, y: 0 });
              }}
              aria-label="Reset zoom"
              className="p-1 rounded-full hover:bg-slate-100 cursor-pointer"
              title="Reset view"
            >
              <RotateCcw className="w-3.5 h-3.5" />
            </button>
          </div>

          <div
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
              transformOrigin: 'center center',
            }}
            className="transition-transform duration-75 ease-out shadow-2xl rounded-2xl overflow-hidden bg-white ring-1 ring-slate-200"
          >
            <canvas
              ref={displayCanvasRef}
              width={CANVAS_SIZE}
              height={CANVAS_SIZE}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={finishPointer}
              onPointerCancel={finishPointer}
              className="canvas-surface block w-[min(86vw,74dvh)] h-[min(86vw,74dvh)] lg:w-[min(56vw,84dvh)] lg:h-[min(56vw,84dvh)] cursor-crosshair"
            />
          </div>
        </div>
      </div>

      {/* RIGHT: Color Pop iPad Split Studio Panel + Utility Rail */}
      {drawerOpen && (
        <aside className="z-20 flex flex-row w-full lg:w-[396px] max-h-[44dvh] lg:max-h-full bg-white border-t lg:border-t-0 lg:border-l border-slate-200 shadow-xl">
          {/* Tools + Colors Scrollable Column */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4">
            <div className="flex items-center justify-between lg:hidden">
              <span className="text-xs font-extrabold uppercase tracking-wider text-[#0084FF]">
                Free Studio Toolkit
              </span>
              <button
                onClick={() => setDrawerOpen(false)}
                className="p-1 rounded-full bg-slate-100 text-slate-600"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Circular Tool Wells (All 11 Brushes Free) */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                  Brushes &amp; Tools (All Free)
                </h2>
                <span className="text-[11px] font-semibold text-[#0084FF]">
                  {BRUSH_DEFINITIONS.find((b) => b.id === brushId)?.shortName}
                </span>
              </div>

              <div className="grid grid-cols-4 gap-2.5">
                {BRUSH_DEFINITIONS.map((tool) => {
                  const active = brushId === tool.id;
                  return (
                    <button
                      key={tool.id}
                      onClick={() => selectBrush(tool.id)}
                      title={tool.description}
                      className={`group flex flex-col items-center gap-1 p-1.5 rounded-2xl transition-all cursor-pointer ${
                        active
                          ? 'bg-[#F4F8FF] ring-2 ring-[#0084FF] shadow-sm scale-[1.03]'
                          : 'bg-slate-50 hover:bg-slate-100 ring-1 ring-slate-200/80'
                      }`}
                    >
                      <div className="w-11 h-11 rounded-full bg-white shadow-sm flex items-center justify-center border border-slate-100">
                        <BrushIcon brushId={tool.id} accentColor={solidHex} />
                      </div>
                      <span
                        className={`text-[9.5px] font-bold leading-tight text-center ${
                          active ? 'text-[#0084FF]' : 'text-slate-600'
                        }`}
                      >
                        {tool.shortName}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Size & Opacity Controls */}
            <div className="grid grid-cols-2 gap-3 p-3 rounded-2xl bg-[#F5F7FB] border border-slate-200/80">
              <div>
                <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                  <span>Size</span>
                  <span>{brushSize}px</span>
                </div>
                <input
                  type="range"
                  min={2}
                  max={110}
                  value={brushSize}
                  onChange={(e) => setBrushSize(Number(e.target.value))}
                  className="studio-slider w-full"
                />
              </div>
              <div>
                <div className="flex justify-between text-[11px] font-bold text-slate-700 mb-1">
                  <span>Opacity</span>
                  <span>{Math.round(brushOpacity * 100)}%</span>
                </div>
                <input
                  type="range"
                  min={10}
                  max={100}
                  value={Math.round(brushOpacity * 100)}
                  onChange={(e) => setBrushOpacity(Number(e.target.value) / 100)}
                  className="studio-slider w-full"
                />
              </div>
            </div>

            {/* Colors / Gradients / Textures */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-extrabold uppercase tracking-wider text-slate-900">
                  Colors &amp; Fills
                </h2>
                <label className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#0084FF] cursor-pointer">
                  <span
                    className="w-4 h-4 rounded-full border border-slate-300 shadow-inner"
                    style={{ backgroundColor: solidHex }}
                  />
                  Custom
                  <input
                    type="color"
                    value={solidHex}
                    onChange={(e) => {
                      setSolidHex(e.target.value.toUpperCase());
                      setColorMode('solids');
                    }}
                    className="sr-only"
                  />
                </label>
              </div>

              {/* Segmented Tabs: Solids | Gradients | Textures */}
              <div className="grid grid-cols-3 gap-1 p-1 rounded-full bg-slate-100">
                {(['solids', 'gradients', 'textures'] as ColorMode[]).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setColorMode(mode)}
                    className={`py-1.5 rounded-full text-xs font-bold capitalize transition-all cursor-pointer ${
                      colorMode === mode
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    {mode}
                  </button>
                ))}
              </div>

              {colorMode === 'solids' && (
                <>
                  {/* Color Pop Signature Blue Shade-Stop Pill Bar */}
                  <div className="flex items-center justify-between px-3 py-2 rounded-full bg-[#0084FF] shadow-sm">
                    {shadeStops.map((stopHex) => {
                      const selected = stopHex.toUpperCase() === solidHex.toUpperCase();
                      return (
                        <button
                          key={stopHex}
                          onClick={() => setSolidHex(stopHex)}
                          aria-label={`Shade ${stopHex}`}
                          className={`rounded-full transition-transform cursor-pointer ${
                            selected
                              ? 'w-7 h-7 ring-2 ring-white scale-110 shadow'
                              : 'w-5 h-5 hover:scale-110 ring-1 ring-white/40'
                          }`}
                          style={{ backgroundColor: stopHex }}
                        />
                      );
                    })}
                  </div>

                  {/* Palette Switcher */}
                  <div className="flex gap-1.5 overflow-x-auto pb-1">
                    {PALETTE_GROUPS.map((grp, idx) => (
                      <button
                        key={grp.id}
                        onClick={() => setPaletteIndex(idx)}
                        className={`shrink-0 px-2.5 py-1 rounded-full text-[11px] font-bold cursor-pointer ${
                          paletteIndex === idx
                            ? 'bg-slate-900 text-white'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                        }`}
                      >
                        {grp.name}
                      </button>
                    ))}
                  </div>

                  {/* 2-row Swatch Grid */}
                  <div className="grid grid-cols-8 gap-2">
                    {PALETTE_GROUPS[paletteIndex].colors.map((hex) => {
                      const active = hex.toUpperCase() === solidHex.toUpperCase();
                      return (
                        <button
                          key={hex}
                          onClick={() => setSolidHex(hex)}
                          aria-label={`Select color ${hex}`}
                          className={`h-8 rounded-xl transition-transform cursor-pointer ${
                            active ? 'ring-2 ring-[#0084FF] ring-offset-2 scale-105' : 'hover:scale-105'
                          }`}
                          style={{ backgroundColor: hex }}
                        />
                      );
                    })}
                  </div>
                </>
              )}

              {colorMode === 'gradients' && (
                <div className="grid grid-cols-2 gap-2">
                  {GRADIENT_PRESETS.map((g) => {
                    const active = g.id === gradientId;
                    return (
                      <button
                        key={g.id}
                        onClick={() => setGradientId(g.id)}
                        className={`flex items-center gap-2 p-2 rounded-2xl border text-left cursor-pointer ${
                          active
                            ? 'border-[#0084FF] bg-[#F4F8FF] ring-1 ring-[#0084FF]'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <span
                          className="w-8 h-8 rounded-xl shrink-0 shadow-inner"
                          style={{
                            background: `linear-gradient(${g.angle}deg, ${g.stops.join(', ')})`,
                          }}
                        />
                        <span className="text-[11px] font-bold text-slate-800 leading-tight">
                          {g.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}

              {colorMode === 'textures' && (
                <div className="grid grid-cols-2 gap-2">
                  {TEXTURE_PRESETS.map((tex) => {
                    const active = tex.id === textureId;
                    return (
                      <button
                        key={tex.id}
                        onClick={() => setTextureId(tex.id)}
                        className={`p-2.5 rounded-2xl border text-left cursor-pointer ${
                          active
                            ? 'border-[#0084FF] bg-[#F4F8FF] ring-1 ring-[#0084FF]'
                            : 'border-slate-200 bg-white hover:bg-slate-50'
                        }`}
                      >
                        <p className="text-xs font-bold text-slate-900">{tex.name}</p>
                        <p className="text-[10px] text-slate-500 mt-0.5">
                          Applies with Region Fill
                        </p>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Far-Right Slim iPad Utility Rail */}
          <div className="w-14 shrink-0 bg-[#F5F7FB] border-l border-slate-200 flex flex-col items-center justify-between py-3">
            <div className="flex flex-col items-center gap-2.5">
              <button
                onClick={handleUndo}
                disabled={!canUndo}
                title="Undo"
                className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 disabled:opacity-35 hover:bg-slate-100 cursor-pointer"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                onClick={handleRedo}
                disabled={!canRedo}
                title="Redo"
                className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-700 disabled:opacity-35 hover:bg-slate-100 cursor-pointer"
              >
                <Redo2 className="w-4 h-4" />
              </button>

              <div className="w-7 h-px bg-slate-200 my-1" />

              <button
                onClick={() => {
                  setOutlineLock((v) => !v);
                  setStatusMessage(
                    !outlineLock
                      ? 'Outline Lock ON — strokes stay inside body parts'
                      : 'Freehand Mode ON — paint anywhere freely'
                  );
                }}
                title="Toggle Stay Inside Lines (Outline Lock)"
                className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                  outlineLock
                    ? 'bg-[#0084FF] text-white border-[#0084FF] shadow-md'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                {outlineLock ? <Lock className="w-4 h-4" /> : <Unlock className="w-4 h-4" />}
              </button>

              <button
                onClick={() => {
                  setPencilOnly((v) => !v);
                  setStatusMessage(
                    !pencilOnly
                      ? 'Apple Pencil Only ON — fingers pan, Pencil colors'
                      : 'Touch + Apple Pencil coloring enabled'
                  );
                }}
                title="Apple Pencil Only (Palm Rejection)"
                className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all cursor-pointer ${
                  pencilOnly
                    ? 'bg-slate-900 text-white border-slate-900 shadow-md'
                    : 'bg-white text-slate-600 border-slate-200'
                }`}
              >
                <PenTool className="w-4 h-4" />
              </button>
            </div>

            <div className="flex flex-col items-center gap-2.5">
              <button
                onClick={handleClearPaint}
                title="Clear paint layer"
                className="w-10 h-10 rounded-full bg-white border border-slate-200 flex items-center justify-center text-rose-500 hover:bg-rose-50 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                onClick={handleExportPng}
                title="Save & Export PNG"
                className="w-11 h-11 rounded-full bg-[#0084FF] hover:bg-blue-600 text-white shadow-lg flex items-center justify-center cursor-pointer"
              >
                <Download className="w-4 h-4" />
              </button>
            </div>
          </div>
        </aside>
      )}

      <OutlineLockModal
        open={showExplainModal}
        onClose={() => setShowExplainModal(false)}
        stats={regionStats}
      />
    </div>
  );
}
