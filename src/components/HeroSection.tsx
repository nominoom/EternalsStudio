'use client';

import React, { useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import EditableText from './EditableText';
import { useSiteContent } from '../context/SiteContentContext';

/**
 * Eternals Studio geometric diamond-chevron "S" mark paths (viewBox 0 0 200 220).
 */
const INNER_S_PATH =
  'M 100 18 L 142 60 L 124 78 L 111 65 L 116 60 L 100 44 L 84 60 L 142 118 L 100 160 L 58 118 L 76 100 L 89 113 L 84 118 L 100 134 L 116 118 L 58 60 Z';

const OUTER_CHEVRON_PATH =
  'M 48 80 L 14 114 C 52 146 78 178 100 210 C 122 178 148 146 186 114 L 152 80 L 138 94 L 160 114 C 134 136 114 160 100 182 C 86 160 66 136 40 114 L 62 94 Z';

/**
 * Top-left dot-matrix rendering of the Eternals Studio diamond-chevron emblem.
 * '1' = white dot, '2' = glowing cyan accent dot.
 */
const DOT_MATRIX_GRID: string[] = [
  '........1........',
  '.......111.......',
  '......11211......',
  '.....111.111.....',
  '....111...111....',
  '.....111...1.....',
  '..1...111........',
  '.111...121...111.',
  '11111...111.11111',
  '.111.1...111.111.',
  '..111.11..11111..',
  '...111.1111111...',
  '....111.11211....',
  '.....111.111.....',
  '......11111......',
  '.......111.......',
  '........2........',
];

function DotMatrixEmblem() {
  return (
    <div
      className="relative select-none pointer-events-none"
      aria-hidden="true"
    >
      {/* Subtle cyan aura behind dot-matrix */}
      <div
        className="absolute inset-0 blur-xl opacity-45"
        style={{
          background:
            'radial-gradient(circle, rgba(0, 255, 223, 0.32) 0%, rgba(0, 0, 0, 0) 70%)',
        }}
      />
      <svg
        viewBox="0 0 136 136"
        className="relative w-20 h-20 sm:w-24 sm:h-24 md:w-28 md:h-28"
        fill="none"
      >
        {DOT_MATRIX_GRID.map((row, r) =>
          row.split('').map((cell, c) => {
            if (cell === '.') return null;
            const isAccent = cell === '2';
            return (
              <circle
                key={`${r}-${c}`}
                cx={c * 8 + 4}
                cy={r * 8 + 4}
                r={isAccent ? 2.5 : 2.15}
                fill={isAccent ? '#00FFDF' : '#FFFFFF'}
                fillOpacity={isAccent ? 1 : 0.9}
              />
            );
          })
        )}
      </svg>
    </div>
  );
}

const EXTRUSION_LAYERS = Array.from({ length: 18 }, (_, i) => i + 1);

function Emblem3D({
  tilt,
}: {
  tilt: { rotateX: number; rotateY: number };
}) {
  return (
    <div
      className="relative flex items-center justify-center select-none pointer-events-none"
      style={{ perspective: '1200px' }}
      aria-hidden="true"
    >
      {/* Multi-layered luminous backdrop aura directly behind the 3D emblem */}
      <div
        className="absolute w-[280px] h-[280px] sm:w-[380px] sm:h-[380px] md:w-[460px] md:h-[460px] rounded-full blur-[90px] opacity-75"
        style={{
          background:
            'radial-gradient(circle at 38% 62%, rgba(109, 40, 217, 0.58) 0%, rgba(56, 189, 248, 0.34) 45%, rgba(0, 255, 223, 0.14) 70%, rgba(0, 0, 0, 0) 100%)',
        }}
      />

      {/* Interactive 3D tilt container */}
      <div
        className="hero-emblem-float transition-transform duration-300 ease-out"
        style={{
          transformStyle: 'preserve-3d',
          transform: `rotateX(${10 + tilt.rotateX}deg) rotateY(${-22 + tilt.rotateY}deg) rotateZ(-4deg)`,
        }}
      >
        <div
          className="relative w-[220px] h-[242px] sm:w-[290px] sm:h-[319px] md:w-[340px] md:h-[374px] lg:w-[380px] lg:h-[418px]"
          style={{ transformStyle: 'preserve-3d' }}
        >
          {/* Extruded 3D side-wall depth stack */}
          {EXTRUSION_LAYERS.map((layer) => {
            const progress = layer / EXTRUSION_LAYERS.length;
            const zOffset = -layer * 2.4;
            const xShift = -layer * 0.35;
            const yShift = layer * 0.25;
            const opacity = 0.96 - progress * 0.25;
            return (
              <svg
                key={layer}
                viewBox="0 0 200 220"
                className="absolute inset-0 w-full h-full"
                style={{
                  transform: `translate3d(${xShift}px, ${yShift}px, ${zOffset}px)`,
                  opacity,
                }}
              >
                <defs>
                  <linearGradient
                    id={`extrude-grad-${layer}`}
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                  >
                    <stop
                      offset="0%"
                      stopColor={layer < 7 ? '#00D4B8' : '#2563EB'}
                    />
                    <stop
                      offset="52%"
                      stopColor={layer < 10 ? '#3B82F6' : '#4F46E5'}
                    />
                    <stop
                      offset="100%"
                      stopColor={layer < 12 ? '#6D28D9' : '#4C1D95'}
                    />
                  </linearGradient>
                </defs>
                <path
                  d={OUTER_CHEVRON_PATH}
                  fill={`url(#extrude-grad-${layer})`}
                />
                <path
                  d={INNER_S_PATH}
                  fill={`url(#extrude-grad-${layer})`}
                />
              </svg>
            );
          })}

          {/* Crisp luminous front bevel face */}
          <svg
            viewBox="0 0 200 220"
            className="absolute inset-0 w-full h-full"
            style={{
              transform: 'translate3d(0px, 0px, 1px)',
              filter:
                'drop-shadow(0 0 24px rgba(0, 255, 223, 0.35)) drop-shadow(0 24px 48px rgba(79, 70, 229, 0.45))',
            }}
          >
            <defs>
              <linearGradient
                id="hero-front-face"
                x1="12%"
                y1="4%"
                x2="88%"
                y2="96%"
              >
                <stop offset="0%" stopColor="#2AF5D6" />
                <stop offset="38%" stopColor="#38BDF8" />
                <stop offset="76%" stopColor="#4F7CFF" />
                <stop offset="100%" stopColor="#7C5CFF" />
              </linearGradient>
              <linearGradient
                id="hero-front-edge"
                x1="0%"
                y1="0%"
                x2="100%"
                y2="100%"
              >
                <stop offset="0%" stopColor="rgba(255,255,255,0.75)" />
                <stop offset="50%" stopColor="rgba(0,255,223,0.45)" />
                <stop offset="100%" stopColor="rgba(167,139,250,0.55)" />
              </linearGradient>
            </defs>
            <path
              d={OUTER_CHEVRON_PATH}
              fill="url(#hero-front-face)"
              stroke="url(#hero-front-edge)"
              strokeWidth="1.25"
            />
            <path
              d={INNER_S_PATH}
              fill="url(#hero-front-face)"
              stroke="url(#hero-front-edge)"
              strokeWidth="1.25"
            />
          </svg>
        </div>
      </div>
    </div>
  );
}

export default function HeroSection() {
  const { siteContent, updateSiteContent } = useSiteContent();
  const sectionRef = useRef<HTMLElement | null>(null);
  const [tilt, setTilt] = useState({ rotateX: 0, rotateY: 0 });

  const handleMouseMove = (e: React.MouseEvent<HTMLElement>) => {
    if (!sectionRef.current) return;
    const rect = sectionRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setTilt({
      rotateX: -y * 12,
      rotateY: x * 16,
    });
  };

  const handleMouseLeave = () => {
    setTilt({ rotateX: 0, rotateY: 0 });
  };

  if (!siteContent.hero.showHero) return null;

  return (
    <section
      ref={sectionRef}
      onMouseMove={handleMouseMove}
      onMouseLeave={handleMouseLeave}
      className="relative w-full min-h-[calc(100vh-4.5rem)] flex flex-col justify-between overflow-hidden bg-[#04070B] text-white border-b border-white/10"
    >
      {/* Atmospheric multi-stop radial lighting (teal top-right + violet lower-center) */}
      <div className="pointer-events-none absolute inset-0 z-0" aria-hidden="true">
        {/* Upper-right deep emerald/teal wash */}
        <div
          className="absolute -top-24 right-[-8%] w-[68vw] max-w-[980px] h-[72vh] rounded-full blur-[120px]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(0, 198, 174, 0.24) 0%, rgba(6, 78, 75, 0.14) 45%, rgba(0, 0, 0, 0) 75%)',
          }}
        />
        {/* Lower-center violet/indigo wash */}
        <div
          className="absolute bottom-[-12%] left-[22%] w-[58vw] max-w-[820px] h-[64vh] rounded-full blur-[130px]"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(94, 43, 255, 0.34) 0%, rgba(59, 27, 150, 0.16) 48%, rgba(0, 0, 0, 0) 76%)',
          }}
        />
        {/* Subtle bottom vignette for crisp text readability */}
        <div
          className="absolute inset-x-0 bottom-0 h-56"
          style={{
            background:
              'linear-gradient(to top, rgba(4, 7, 11, 0.92) 0%, rgba(4, 7, 11, 0.35) 55%, rgba(4, 7, 11, 0) 100%)',
          }}
        />
      </div>

      {/* Centerpiece 3D Emblem (centered in the viewport) */}
      <div className="pointer-events-none absolute inset-0 z-10 flex items-center justify-center pb-36 sm:pb-32 md:pb-28">
        <Emblem3D tilt={tilt} />
      </div>

      {/* Top Layer: Left Dot-Matrix Emblem (Right side intentionally clean) */}
      <div className="relative z-20 mx-auto w-full max-w-[1440px] px-6 sm:px-10 pt-8 sm:pt-12 flex items-start justify-between">
        <DotMatrixEmblem />
      </div>

      {/* Spacer to keep centerpiece open and breathing */}
      <div className="h-44 sm:h-52 md:h-60" aria-hidden="true" />

      {/* Bottom Anchor: Eyebrow, Bold Headline, and Inline Description + CTAs */}
      <div className="relative z-20 mx-auto w-full max-w-[1440px] px-6 sm:px-10 pb-10 sm:pb-14">
        <div className="flex flex-col gap-3 sm:gap-4 max-w-5xl">
          {/* Eyebrow */}
          <div className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.24em] text-slate-400">
            <EditableText
              value={siteContent.hero.badgeText}
              label="Hero Eyebrow"
              onChange={(val) =>
                updateSiteContent({
                  hero: { ...siteContent.hero, badgeText: val },
                })
              }
            />
          </div>

          {/* Display Headline */}
          <h1 className="text-3xl sm:text-5xl md:text-[3.4rem] lg:text-[3.85rem] font-bold uppercase tracking-[-0.03em] leading-[1.02] text-white">
            <EditableText
              value={siteContent.hero.titleLine1}
              label="Hero Title Line 1"
              onChange={(val) =>
                updateSiteContent({
                  hero: { ...siteContent.hero, titleLine1: val },
                })
              }
            />{' '}
            <span className="text-[#00FFDF] drop-shadow-[0_0_24px_rgba(0,255,223,0.28)]">
              <EditableText
                value={siteContent.hero.titleHighlight}
                label="Hero Highlight"
                onChange={(val) =>
                  updateSiteContent({
                    hero: { ...siteContent.hero, titleHighlight: val },
                  })
                }
              />
            </span>
          </h1>

          {/* Bottom Row: Description on left + sleek bordered CTA buttons inline */}
          <div className="mt-2 flex flex-col lg:flex-row lg:items-center gap-6 lg:gap-10">
            <p className="text-sm sm:text-[15px] text-slate-400 max-w-md leading-relaxed">
              <EditableText
                value={siteContent.hero.description}
                label="Hero Description"
                multiline
                onChange={(val) =>
                  updateSiteContent({
                    hero: { ...siteContent.hero, description: val },
                  })
                }
              />
            </p>

            <div className="flex flex-wrap items-center gap-3">
              <Link
                href={siteContent.hero.primaryCtaLink || '/contact'}
                className="group inline-flex items-center gap-2.5 rounded-md border border-[#00FFDF]/45 bg-[#00FFDF]/10 hover:bg-[#00FFDF]/20 hover:border-[#00FFDF]/80 px-5 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-white shadow-[0_0_22px_rgba(0,255,223,0.12)] transition-all active:scale-[0.98]"
              >
                <EditableText
                  value={siteContent.hero.primaryCtaText}
                  label="Primary CTA"
                  onChange={(val) =>
                    updateSiteContent({
                      hero: { ...siteContent.hero, primaryCtaText: val },
                    })
                  }
                />
                <ChevronRight
                  size={14}
                  className="text-[#00FFDF] transition-transform group-hover:translate-x-0.5"
                />
              </Link>

              <Link
                href={siteContent.hero.secondaryCtaLink || '/portfolio'}
                className="group inline-flex items-center gap-2.5 rounded-md border border-white/15 bg-white/[0.03] hover:bg-white/[0.08] hover:border-white/30 px-5 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-200 transition-all active:scale-[0.98]"
              >
                <EditableText
                  value={siteContent.hero.secondaryCtaText}
                  label="Secondary CTA"
                  onChange={(val) =>
                    updateSiteContent({
                      hero: { ...siteContent.hero, secondaryCtaText: val },
                    })
                  }
                />
                <ChevronRight
                  size={14}
                  className="text-slate-400 group-hover:text-white transition-all group-hover:translate-x-0.5"
                />
              </Link>

              <Link
                href="/store"
                className="group inline-flex items-center gap-2 rounded-md px-3.5 py-3 font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-slate-400 hover:text-[#00FFDF] transition-colors"
              >
                <span>Store</span>
                <ChevronRight
                  size={13}
                  className="transition-transform group-hover:translate-x-0.5"
                />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
