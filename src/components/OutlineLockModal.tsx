import { ShieldCheck, Layers, ScanLine, Lock, X } from 'lucide-react';
import type { RegionStats } from '../types/studio';

interface OutlineLockModalProps {
  open: boolean;
  onClose: () => void;
  stats?: RegionStats | null;
}

export function OutlineLockModal({ open, onClose, stats }: OutlineLockModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl rounded-3xl bg-white shadow-2xl border border-slate-200 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-[#F4F8FF]">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-[#0084FF] text-white flex items-center justify-center shadow-sm">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#0084FF]">
                Boundary-Aware Engine
              </p>
              <h2 className="text-lg font-extrabold text-slate-900">
                How It Prevents Filling Outside a Body Part
              </h2>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close modal"
            className="w-9 h-9 rounded-full bg-white border border-slate-200 flex items-center justify-center text-slate-500 hover:text-slate-900 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[75dvh] overflow-y-auto">
          {stats && (
            <div className="flex flex-wrap gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-semibold text-slate-700">
              <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200">
                Detected Regions: <strong className="text-[#0084FF]">{stats.regionCount}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200">
                Ink Wall Pixels: <strong>{stats.wallPixelCount.toLocaleString()}</strong>
              </span>
              <span className="px-2.5 py-1 rounded-full bg-white border border-slate-200">
                Mask Indexed in: <strong>{stats.buildTimeMs} ms</strong>
              </span>
            </div>
          )}

          <div className="grid gap-3.5 sm:grid-cols-3">
            <div className="rounded-2xl border border-slate-200 p-4 bg-white">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#0084FF] flex items-center justify-center mb-2.5">
                <Layers className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 mb-1">
                1. Dual-Layer Separation
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                Your strokes live on a dedicated <strong>Paint Layer</strong> underneath a read-only{' '}
                <strong>Ink Outline Layer</strong>. Even the Eraser only removes paint—never black outlines.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4 bg-white">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#0084FF] flex items-center justify-center mb-2.5">
                <ScanLine className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 mb-1">
                2. 4-Connected Region Map
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                When a page loads, a 4-connected scanline indexer assigns every enclosed body part
                (arm, wing, petal, face) a unique <code className="text-[#0084FF]">regionId</code>.
                4-connectivity prevents diagonal 1px lines from leaking.
              </p>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4 bg-white">
              <div className="w-8 h-8 rounded-xl bg-blue-50 text-[#0084FF] flex items-center justify-center mb-2.5">
                <Lock className="w-4 h-4" />
              </div>
              <h3 className="font-bold text-sm text-slate-900 mb-1">
                3. Stroke Lock &amp; Safe Fringe
              </h3>
              <p className="text-xs leading-relaxed text-slate-600">
                Touching a body part captures its <code className="text-[#0084FF]">lockedRegionId</code>.
                Any brush dab outside that ID is discarded, while single-owner anti-aliased edge
                pixels fill cleanly underneath to prevent white halos.
              </p>
            </div>
          </div>

          <div className="rounded-2xl bg-[#F4F8FF] border border-blue-100 p-4 text-xs text-slate-700 leading-relaxed">
            <strong className="text-slate-900">Try it live right now:</strong> Pick any brush
            (Watercolor, Glitter, Spray, Pencil) with{' '}
            <span className="font-bold text-[#0084FF]">Outline Lock ON</span>, press inside an
            owl&apos;s wing or portrait section, and sweep your Apple Pencil or mouse wildly across the
            entire canvas—notice how color stops right at the black ink outline without spilling
            into neighboring body parts!
          </div>
        </div>
      </div>
    </div>
  );
}
