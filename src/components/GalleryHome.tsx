import { useRef, useState } from 'react';
import {
  Camera,
  Palette,
  ShieldCheck,
  Sparkles,
  Tablet,
  Wand2,
} from 'lucide-react';
import { COLORING_PAGES } from '../data/coloringPages';
import { convertPhotoToLineArtCanvas, generatePromptColoringPage } from '../engine/sketchGenerator';
import type { ColoringPageSpec, PageCategory } from '../types/studio';
import { OutlineLockModal } from './OutlineLockModal';

interface GalleryHomeProps {
  onSelectPage: (page: ColoringPageSpec, customLineCanvas?: HTMLCanvasElement | null) => void;
}

const CATEGORIES: PageCategory[] = [
  'All',
  'Animals',
  'Mandalas',
  'Botanical',
  'Portraits',
  'Fantasy',
  'Patterns',
  'Special Events',
  'Blank Canvas',
];

export function GalleryHome({ onSelectPage }: GalleryHomeProps) {
  const [selectedCategory, setSelectedCategory] = useState<PageCategory>('All');
  const [aiPrompt, setAiPrompt] = useState<string>('');
  const [showExplainModal, setShowExplainModal] = useState<boolean>(false);
  const [photoBusy, setPhotoBusy] = useState<boolean>(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const filteredPages =
    selectedCategory === 'All'
      ? COLORING_PAGES
      : COLORING_PAGES.filter((p) => p.category === selectedCategory);

  const handleGeneratePromptPage = (e: React.FormEvent) => {
    e.preventDefault();
    const generated = generatePromptColoringPage(aiPrompt);
    onSelectPage(generated, null);
  };

  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const lineCanvas = convertPhotoToLineArtCanvas(img, 1000, 56);
      URL.revokeObjectURL(url);
      setPhotoBusy(false);
      onSelectPage(
        {
          id: `photo-${Date.now()}`,
          title: file.name.replace(/\.[^.]+$/, '') || 'Photo Sketch',
          category: 'Portraits',
          difficulty: 'Detailed',
          badge: 'Photo → Line Art',
          svgMarkup: '',
          width: 1000,
          height: 1000,
          accentColor: '#0084FF',
        },
        lineCanvas
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setPhotoBusy(false);
    };
    img.src = url;
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-30 bg-white/90 backdrop-blur-md border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-[#FF3366] via-[#FFB800] to-[#0084FF] p-0.5 shadow-sm">
              <div className="w-full h-full rounded-[14px] bg-white flex items-center justify-center">
                <Palette className="w-5 h-5 text-[#0084FF]" />
              </div>
            </div>
            <div>
              <span className="text-base font-extrabold tracking-tight text-slate-900">
                Color Pop <span className="text-[#0084FF]">Open Studio</span>
              </span>
              <p className="text-[11px] font-semibold text-slate-500">
                Free Edition for iPad (A16) • All Brushes &amp; Palettes Unlocked
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={() => setShowExplainModal(true)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-[#F4F8FF] hover:bg-blue-100/70 text-[#0084FF] border border-blue-200 text-xs font-bold cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              How Outline Lock Works
            </button>
            <button
              onClick={() => onSelectPage(COLORING_PAGES[0], null)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0084FF] hover:bg-blue-600 text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              Start Coloring →
            </button>
          </div>
        </div>
      </header>

      {/* Editorial Hero */}
      <section className="bg-gradient-to-b from-[#F4F8FF] to-white border-b border-slate-100">
        <div className="max-w-7xl mx-auto px-5 py-10 grid gap-8 lg:grid-cols-12 items-center">
          <div className="lg:col-span-7 space-y-4">
            <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-[#0084FF]">
              YOUR DIGITAL TOOLKIT • 100% FREE &amp; AD-FREE
            </p>
            <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-[1.1]">
              Your ideas.
              <br />
              Your colors. Zero paywalls.
            </h1>
            <p className="text-sm sm:text-base text-slate-600 max-w-2xl leading-relaxed">
              Built for iPad (A16) Safari &amp; Apple Pencil. Color with all 11 pro brushes—Watercolor,
              Colored Pencil, Chisel Marker, Technical Pen, Spray, Glitter, Smudge, and Gradient &amp;
              Texture Fills—with airtight <strong>Outline Lock</strong> so color stays strictly inside
              each body part.
            </p>

            <div className="flex flex-wrap gap-2.5 pt-1">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700">
                <Tablet className="w-3.5 h-3.5 text-[#0084FF]" />
                iPad (A16) Pinch-Zoom &amp; Palm Rejection
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700">
                <ShieldCheck className="w-3.5 h-3.5 text-[#0084FF]" />
                4-Connected Body-Part Containment
              </span>
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-slate-200 text-xs font-bold text-slate-700">
                <Sparkles className="w-3.5 h-3.5 text-[#0084FF]" />
                All 11 Brushes + Gradients + Textures Free
              </span>
            </div>
          </div>

          {/* Prompt AI Sketch + Photo to Coloring Page Cards */}
          <div className="lg:col-span-5 space-y-3.5">
            <form
              onSubmit={handleGeneratePromptPage}
              className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm space-y-3"
            >
              <div className="flex items-center gap-2">
                <Wand2 className="w-4 h-4 text-[#0084FF]" />
                <h2 className="text-sm font-extrabold text-slate-900">
                  Create Coloring Page with AI Sketch
                </h2>
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={aiPrompt}
                  onChange={(e) => setAiPrompt(e.target.value)}
                  placeholder="e.g. mountain sunset, cute cat, floral mandala..."
                  className="flex-1 px-3.5 py-2.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs font-medium text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#0084FF]"
                />
                <button
                  type="submit"
                  className="px-4 py-2.5 rounded-2xl bg-[#0084FF] hover:bg-blue-600 text-white text-xs font-bold shrink-0 cursor-pointer"
                >
                  Generate
                </button>
              </div>
            </form>

            <div className="p-5 rounded-3xl bg-white border border-slate-200 shadow-sm flex items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <Camera className="w-4 h-4 text-[#0084FF]" />
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Turn Photos into Coloring Pages
                  </h2>
                </div>
                <p className="text-xs text-slate-500 mt-1">
                  Upload any photo—auto-converted to enclosed outlines on-device.
                </p>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handlePhotoUpload}
                className="sr-only"
              />
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={photoBusy}
                className="px-4 py-2.5 rounded-2xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                {photoBusy ? 'Converting…' : 'Upload Photo'}
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Category Pills & Coloring Page Library */}
      <main className="max-w-7xl mx-auto px-5 py-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#0084FF]">
              THE COLORING LIBRARY
            </p>
            <h2 className="text-xl sm:text-2xl font-extrabold text-slate-900">
              Pick a page. Make it yours.
            </h2>
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-1 max-w-full">
            {CATEGORIES.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`shrink-0 px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors cursor-pointer ${
                  selectedCategory === cat
                    ? 'bg-[#0084FF] text-white shadow-sm'
                    : 'bg-[#F4F8FF] text-slate-600 hover:bg-blue-100/60'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-5">
          {filteredPages.map((page) => (
            <button
              key={page.id}
              onClick={() => onSelectPage(page, null)}
              className="group text-left rounded-3xl bg-white border border-slate-200/90 hover:border-[#0084FF] hover:shadow-lg transition-all overflow-hidden cursor-pointer"
            >
              <div className="relative aspect-square bg-white p-4 border-b border-slate-100 flex items-center justify-center">
                <div
                  className="w-full h-full [&>svg]:w-full [&>svg]:h-full transition-transform duration-200 group-hover:scale-[1.03]"
                  dangerouslySetInnerHTML={{ __html: page.svgMarkup }}
                />
                {page.badge && (
                  <span className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-[#F4F8FF] text-[#0084FF] border border-blue-200 text-[10px] font-extrabold">
                    {page.badge}
                  </span>
                )}
              </div>
              <div className="p-3.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="text-xs sm:text-sm font-extrabold text-slate-900 truncate">
                    {page.title}
                  </h3>
                  <p className="text-[11px] font-medium text-slate-500">
                    {page.category} • {page.difficulty}
                  </p>
                </div>
                <span className="shrink-0 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-[10px] font-extrabold">
                  FREE
                </span>
              </div>
            </button>
          ))}
        </div>
      </main>

      <OutlineLockModal open={showExplainModal} onClose={() => setShowExplainModal(false)} />
    </div>
  );
}
