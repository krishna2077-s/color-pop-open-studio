import type { BrushId } from '../types/studio';

interface BrushIconProps {
  brushId: BrushId;
  accentColor: string;
}

export function BrushIcon({ brushId, accentColor }: BrushIconProps) {
  switch (brushId) {
    case 'watercolor':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <path d="M8 35 Q20 28 40 35" stroke={accentColor} strokeWidth="7" strokeOpacity="0.35" strokeLinecap="round" fill="none" />
          <path d="M29 9 L35 15 L19 31 L13 25 Z" fill="#E2E8F0" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          <path d="M13 25 L19 31 L11 35 Z" fill={accentColor} stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'pencil':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <path d="M8 37 L38 37" stroke={accentColor} strokeWidth="3.5" strokeDasharray="3 2" strokeLinecap="round" />
          <path d="M30 8 L36 14 L18 32 L12 26 Z" fill="#FDE68A" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          <path d="M12 26 L18 32 L10 35 Z" fill="#FEF3C7" stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round" />
          <circle cx="11" cy="34" r="2" fill={accentColor} />
        </svg>
      );
    case 'marker':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <rect x="7" y="31" width="32" height="7" rx="3.5" fill={accentColor} fillOpacity="0.45" />
          <path d="M28 9 L36 17 L21 32 L13 24 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          <path d="M13 24 L21 32 L15 35 L10 30 Z" fill={accentColor} stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'fineliner':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <path d="M8 37 Q16 31 24 36 T40 34" stroke={accentColor} strokeWidth="2.5" strokeLinecap="round" fill="none" />
          <path d="M31 8 L36 13 L21 28 L16 23 Z" fill="#1E293B" stroke="#0F172A" strokeWidth="2" />
          <path d="M16 23 L21 28 L12 34 Z" fill="#94A3B8" stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round" />
        </svg>
      );
    case 'spray':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <circle cx="11" cy="14" r="1.7" fill={accentColor} />
          <circle cx="16" cy="11" r="1.4" fill={accentColor} fillOpacity="0.7" />
          <circle cx="9" cy="19" r="1.3" fill={accentColor} fillOpacity="0.8" />
          <circle cx="16" cy="17" r="1.8" fill={accentColor} />
          <rect x="21" y="18" width="14" height="21" rx="3" fill="#F1F5F9" stroke="#0F172A" strokeWidth="2" />
          <rect x="24" y="12" width="8" height="6" rx="1.5" fill={accentColor} stroke="#0F172A" strokeWidth="1.8" />
        </svg>
      );
    case 'glitter':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <path d="M24 8 L27 17 L36 20 L27 23 L24 32 L21 23 L12 20 L21 17 Z" fill={accentColor} stroke="#0F172A" strokeWidth="1.8" strokeLinejoin="round" />
          <path d="M36 29 L37.5 33 L41.5 34.5 L37.5 36 L36 40 L34.5 36 L30.5 34.5 L34.5 33 Z" fill="#FBBF24" />
          <circle cx="13" cy="34" r="2.5" fill="#EC4899" />
        </svg>
      );
    case 'gradient_brush':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <defs>
            <linearGradient id="gradBrushIcon" x1="0%" y1="0%" x2="100%" y2="0%">
              <stop offset="0%" stopColor="#FF3366" />
              <stop offset="50%" stopColor="#FFB800" />
              <stop offset="100%" stopColor="#0084FF" />
            </linearGradient>
          </defs>
          <path d="M8 31 C16 20 32 40 40 27" stroke="url(#gradBrushIcon)" strokeWidth="7" strokeLinecap="round" fill="none" />
          <circle cx="38" cy="15" r="5" fill="#0084FF" stroke="#0F172A" strokeWidth="1.8" />
        </svg>
      );
    case 'smudge':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <path d="M9 33 C17 24 27 36 37 25" stroke={accentColor} strokeWidth="6" strokeOpacity="0.45" strokeLinecap="round" fill="none" />
          <path d="M22 14 C22 10 28 10 28 14 L28 24 C28 28 22 28 22 24 Z" fill="#FDE68A" stroke="#0F172A" strokeWidth="2" />
        </svg>
      );
    case 'bucket':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <path d="M16 20 L27 9 L36 18 L25 29 C23 31 20 31 18 29 L16 27 C14 25 14 22 16 20 Z" fill="#F8FAFC" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          <path d="M12 28 C12 28 8 33 8 36 C8 38.2 9.8 40 12 40 C14.2 40 16 38.2 16 36 C16 33 12 28 12 28 Z" fill={accentColor} stroke="#0F172A" strokeWidth="1.8" />
        </svg>
      );
    case 'eraser':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <path d="M14 34 L30 18 L37 25 L23 39 L14 39 Z" fill="#F472B6" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
          <path d="M23 25 L30 18 L37 25 L30 32 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'eyedropper':
      return (
        <svg viewBox="0 0 48 48" className="w-8 h-8">
          <path d="M29 11 L37 19 L33 23 L25 15 Z" fill={accentColor} stroke="#0F172A" strokeWidth="2" />
          <path d="M26 16 L32 22 L17 37 L11 37 L11 31 Z" fill="#FFFFFF" stroke="#0F172A" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
  }
}
