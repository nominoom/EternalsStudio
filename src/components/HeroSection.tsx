'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import EditableText from './EditableText';
import MediaRenderer from './MediaRenderer';
import PortfolioSvgCover from './PortfolioSvgCover';
import { useSiteContent } from '../context/SiteContentContext';
import { PortfolioProject } from '../lib/portfolioCatalog';

interface HeroSectionProps {
  featuredProject?: PortfolioProject | null;
}

export default function HeroSection({ featuredProject }: HeroSectionProps) {
  const { siteContent, updateSiteContent } = useSiteContent();

  if (!siteContent.hero.showHero) return null;

  const primaryMedia =
    featuredProject?.animated_graphic_url ||
    (featuredProject?.gallery_urls && featuredProject.gallery_urls[0]) ||
    featuredProject?.image_url ||
    '';

  const projectHref = featuredProject
    ? `/portfolio/${encodeURIComponent(featuredProject.id)}`
    : '/portfolio';

  return (
    <section className="relative w-full border-b border-black/[0.08] dark:border-white/[0.08]">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-12 pt-14 pb-20 md:pt-24 md:pb-28 lg:pt-28 lg:pb-32">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-14 items-center">
          {/* Left: Editorial Typography & Actions */}
          <div className="lg:col-span-6 xl:col-span-6 flex flex-col items-start animate-fade-up">
            <h1 className="text-hero text-[#111214] dark:text-[#F5F5F7]">
              <span className="block">
                <EditableText
                  value={siteContent.hero.titleLine1 || 'From the jersey'}
                  label="Hero Title Line 1"
                  onChange={(val) =>
                    updateSiteContent({
                      hero: { ...siteContent.hero, titleLine1: val },
                    })
                  }
                />
              </span>
              <span className="block text-[#52555E] dark:text-[#A1A1A6]">
                <EditableText
                  value={siteContent.hero.titleHighlight || 'to the broadcast.'}
                  label="Hero Title Line 2"
                  onChange={(val) =>
                    updateSiteContent({
                      hero: { ...siteContent.hero, titleHighlight: val },
                    })
                  }
                />
              </span>
            </h1>

            <p className="mt-7 text-[17px] sm:text-[18px] leading-[1.6] text-[#52555E] dark:text-[#A1A1A6] max-w-lg">
              <EditableText
                value={
                  siteContent.hero.description ||
                  'We design brand identities, motion graphics, 3D visuals and websites for teams and creators.'
                }
                label="Hero Description"
                multiline
                onChange={(val) =>
                  updateSiteContent({
                    hero: { ...siteContent.hero, description: val },
                  })
                }
              />
            </p>

            <div className="mt-9 flex flex-wrap items-center gap-4">
              <Link
                href="/contact?tab=request"
                className="inline-flex items-center justify-center rounded-lg bg-[#00E5C3] hover:bg-[#19EFD0] text-[#08090A] font-medium text-[15px] px-6 py-3 transition-colors duration-200"
              >
                <EditableText
                  value={siteContent.hero.primaryCtaText || 'Start a project'}
                  label="Primary CTA"
                  onChange={(val) =>
                    updateSiteContent({
                      hero: { ...siteContent.hero, primaryCtaText: val },
                    })
                  }
                />
              </Link>

              <Link
                href={siteContent.hero.secondaryCtaLink || '/portfolio'}
                className="inline-flex items-center justify-center rounded-lg border border-black/[0.12] dark:border-white/[0.14] hover:border-black/[0.28] dark:hover:border-white/[0.3] text-[#111214] dark:text-[#F5F5F7] font-medium text-[15px] px-6 py-3 transition-colors duration-200"
              >
                <EditableText
                  value={siteContent.hero.secondaryCtaText || 'View our work'}
                  label="Secondary CTA"
                  onChange={(val) =>
                    updateSiteContent({
                      hero: { ...siteContent.hero, secondaryCtaText: val },
                    })
                  }
                />
              </Link>
            </div>
          </div>

          {/* Right: Integrated Featured Studio Artwork */}
          <div className="lg:col-span-6 xl:col-span-6 animate-fade-up">
            <Link href={projectHref} className="group block">
              <div className="relative aspect-[16/11] w-full overflow-hidden rounded-[12px] bg-[#111214]">
                {primaryMedia ? (
                  <MediaRenderer
                    src={primaryMedia}
                    alt={featuredProject?.title || 'Featured studio work'}
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                ) : featuredProject?.svg_key ? (
                  <div className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                    <PortfolioSvgCover svgKey={featuredProject.svg_key} />
                  </div>
                ) : (
                  <img
                    src="/eternals-logo.jpg"
                    alt="Eternals Studio"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                )}
              </div>

              {/* Discreet project credit */}
              {featuredProject && (
                <div className="mt-3.5 flex items-center justify-between gap-4 text-[13px] text-[#52555E] dark:text-[#A1A1A6]">
                  <span className="truncate">
                    <span className="text-[#111214] dark:text-[#F5F5F7] font-medium">
                      {featuredProject.title}
                    </span>
                    {featuredProject.subtitle ? ` — ${featuredProject.subtitle}` : ''}
                  </span>
                  <span className="inline-flex items-center gap-1 shrink-0 text-[#52555E] dark:text-[#A1A1A6] group-hover:text-[#00B89C] dark:group-hover:text-[#00E5C3] transition-colors">
                    <span>Case study</span>
                    <ArrowUpRight size={14} />
                  </span>
                </div>
              )}
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
