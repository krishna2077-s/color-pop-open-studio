export type BrushId =
  | 'watercolor'
  | 'pencil'
  | 'marker'
  | 'fineliner'
  | 'spray'
  | 'glitter'
  | 'smudge'
  | 'gradient_brush'
  | 'bucket'
  | 'eraser'
  | 'eyedropper';

export type ColorMode = 'solids' | 'gradients' | 'textures';

export type TextureId =
  | 'paper_grain'
  | 'watercolor_wash'
  | 'polka_dots'
  | 'diagonal_stripes'
  | 'stardust'
  | 'crosshatch';

export interface GradientPreset {
  id: string;
  name: string;
  angle: number; // degrees
  stops: string[]; // hex colors
}

export interface TexturePreset {
  id: TextureId;
  name: string;
  baseColor?: string;
}

export interface FillStyle {
  mode: ColorMode;
  solidHex: string;
  gradient: GradientPreset;
  textureId: TextureId;
}

export interface BrushDefinition {
  id: BrushId;
  name: string;
  shortName: string;
  description: string;
  defaultSize: number;
  minSize: number;
  maxSize: number;
  defaultOpacity: number;
  supportsStroke: boolean;
}

export type PageCategory =
  | 'All'
  | 'Mandalas'
  | 'Animals'
  | 'Botanical'
  | 'Fantasy'
  | 'Portraits'
  | 'Patterns'
  | 'Special Events'
  | 'Blank Canvas';

export interface ColoringPageSpec {
  id: string;
  title: string;
  category: Exclude<PageCategory, 'All'>;
  difficulty: 'Relaxing' | 'Detailed' | 'Intricate';
  badge?: string;
  svgMarkup: string;
  width: number;
  height: number;
  accentColor: string;
}

export interface RegionStats {
  regionCount: number;
  wallPixelCount: number;
  fillablePixelCount: number;
  buildTimeMs: number;
}
