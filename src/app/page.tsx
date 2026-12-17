'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import EditableText from '../components/EditableText';
import EditableImage from '../components/EditableImage';
import ReviewModal from '../components/ReviewModal';
import { useSiteContent } from '../context/SiteContentContext';
import {
  ArrowRight,
  Terminal,
  Palette,
  Box,
  Video,
  Star,
  Award,
  Coins,
  Users,
  MessageSquarePlus,
  CheckCircle2,
} from 'lucide-react';

interface LiveReview {
  id: string;
  author: string;
  role: string;
  company: string;
  rating: number;
  content: string;
  verified?: boolean;
}

export default function Home() {
  const { siteContent, updateSiteContent, updateStat } = useSiteContent();
  const [liveReviews, setLiveReviews] = useState<LiveReview[]>([]);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  const loadReviews = async () => {
    try {
      const res = await fetch('/api/reviews', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.reviews)) {
        setLiveReviews(data.reviews);
      }
    } catch {
      // Fallback to siteContent.reviews
    }
  };

  useEffect(() => {
    loadReviews();
  }, []);

  const displayedReviews: LiveReview[] =
    liveReviews.length > 0 ? liveReviews : siteContent.reviews || [];

  const services = [
    {
      index: '01',
      title: 'Web Engineering',
      description:
        'Custom Next.js & React applications, storefront integrations, client portals, and headless CMS infrastructure.',
      icon: <Terminal size={20} />,
    },
    {
      index: '02',
      title: 'Brand & Visual Identity',
      description:
        'Bespoke crests, esports monograms, typography systems, team jersey vectors, and full brand guidelines.',
      icon: <Palette size={20} />,
    },
    {
      index: '03',
      title: '3D & Spatial Lookdev',
      description:
        '4K PBR product renders, hard-surface 3D modeling, stage environments, and interactive web assets.',
      icon: <Box size={20} />,
    },
    {
      index: '04',
      title: 'Motion & Broadcast',
      description:
        '60fps stinger transitions, stream HUDs, kinetic typography trailers, and tournament broadcast packages.',
      icon: <Video size={20} />,
    },
  ];

  return (
    <>
      <Navbar />

      <main className="flex-1 relative overflow-hidden bg-transparent text-slate-900 dark:text-slate-100">
        {/* Hero Section */}
        {siteContent.hero.showHero && (
          <section className="relative mx-auto max-w-7xl px-6 sm:px-8 pt-16 pb-16 md:pt-24 md:pb-20">
            <div className="hero-glow" aria-hidden="true" />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 flex flex-col items-start gap-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded text-[11px] font-mono uppercase tracking-[0.18em] font-semibold bg-slate-100 dark:bg-[#0A0C11]/90 text-slate-800 dark:text-[#00FFDF] border border-slate-200/80 dark:border-[#00FFDF]/30 glow-primary">
                  <span className="h-1.5 w-1.5 rounded-full bg-[#00FFDF] shadow-[0_0_8px_#00FFDF] animate-pulse" />
                  <EditableText
                    value={siteContent.hero.badgeText}
                    label="Hero Eyebrow"
                    onChange={(val) =>
                      updateSiteContent({ hero: { ...siteContent.hero, badgeText: val } })
                    }
                  />
                </div>

                <h1 className="text-4xl sm:text-6xl font-bold tracking-tight leading-[1.06] text-slate-950 dark:text-white uppercase">
                  <EditableText
                    value={siteContent.hero.titleLine1}
                    label="Hero Title Line 1"
                    onChange={(val) =>
                      updateSiteContent({ hero: { ...siteContent.hero, titleLine1: val } })
                    }
                  />{' '}
                  <span className="font-dot-matrix text-slate-900 dark:text-[#00FFDF] dark:glow-text-primary block sm:inline">
                    <EditableText
                      value={siteContent.hero.titleHighlight}
                      label="Hero Highlight"
                      onChange={(val) =>
                        updateSiteContent({ hero: { ...siteContent.hero, titleHighlight: val } })
                      }
                    />
                  </span>
                </h1>

                <p className="text-base sm:text-lg text-slate-600 dark:text-slate-400 max-w-2xl leading-relaxed">
                  <EditableText
                    value={siteContent.hero.description}
                    label="Hero Description"
                    multiline
                    onChange={(val) =>
                      updateSiteContent({ hero: { ...siteContent.hero, description: val } })
                    }
                  />
                </p>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <Link
                    href={siteContent.hero.primaryCtaLink || '/contact'}
                    className="inline-flex items-center gap-2 rounded-lg bg-slate-950 dark:bg-[#00FFDF] hover:bg-slate-800 dark:hover:bg-[#00E6C8] text-white dark:text-black font-bold font-mono uppercase tracking-[0.08em] text-xs px-6 py-3.5 shadow-[0_0_24px_rgba(0,255,223,0.18)] transition-all active:scale-95"
                  >
                    <EditableText
                      value={siteContent.hero.primaryCtaText}
                      label="Primary CTA"
                      onChange={(val) =>
                        updateSiteContent({ hero: { ...siteContent.hero, primaryCtaText: val } })
                      }
                    />
                    <ArrowRight size={15} />
                  </Link>
                  <Link
                    href={siteContent.hero.secondaryCtaLink || '/portfolio'}
                    className="inline-flex items-center gap-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0A0C11] hover:border-slate-300 dark:hover:border-[#00FFDF]/40 font-semibold font-mono uppercase tracking-[0.08em] text-xs px-6 py-3.5 transition-all text-slate-800 dark:text-slate-200"
                  >
                    <EditableText
                      value={siteContent.hero.secondaryCtaText}
                      label="Secondary CTA"
                      onChange={(val) =>
                        updateSiteContent({ hero: { ...siteContent.hero, secondaryCtaText: val } })
                      }
                    />
                  </Link>
                  <Link
                    href="/store"
                    className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.12em] font-semibold text-slate-600 dark:text-slate-400 hover:text-[#00FFDF] px-3 py-2 transition-colors"
                  >
                    <span>Browse Store</span>
                    <span>&rarr;</span>
                  </Link>
                </div>
              </div>

              {/* Right Studio Feature Card */}
              <div className="lg:col-span-5">
                <div className="relative kernel-hud-card rounded-2xl overflow-hidden p-2.5 bg-[#07090D] border-white/15 glow-primary">
                  {/* Tactical HUD corner ticks */}
                  <span className="pointer-events-none absolute top-2 left-2 h-3 w-3 border-t-2 border-l-2 border-[#00FFDF]/70 z-20" />
                  <span className="pointer-events-none absolute top-2 right-2 h-3 w-3 border-t-2 border-r-2 border-[#00FFDF]/70 z-20" />
                  <span className="pointer-events-none absolute bottom-2 left-2 h-3 w-3 border-b-2 border-l-2 border-[#7F27FF]/70 z-20" />
                  <span className="pointer-events-none absolute bottom-2 right-2 h-3 w-3 border-b-2 border-r-2 border-[#7F27FF]/70 z-20" />
                  <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-black">
                    <EditableImage
                      src={siteContent.hero.bannerImageUrl || '/eternals-logo.jpg'}
                      alt="Eternals Studio Showcase"
                      label="Hero Feature Visual"
                      onChange={(url) =>
                        updateSiteContent({ hero: { ...siteContent.hero, bannerImageUrl: url } })
                      }
                      className="w-full h-full object-cover"
                      containerClassName="h-full"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-transparent to-transparent pointer-events-none" />
                    <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4 pointer-events-none">
                      <div>
                        <span className="font-mono text-[10px] uppercase tracking-[0.22em] text-[#00FFDF]">
                          ETERNALS // STUDIO
                        </span>
                        <p className="text-sm font-bold text-white mt-0.5">
                          Direct-to-Client Creative &amp; Code
                        </p>
                      </div>
                      <span className="font-mono text-[10px] uppercase tracking-wider px-2.5 py-1 rounded bg-black/70 backdrop-blur-md text-[#00FFDF] border border-[#00FFDF]/30">
                        24-48H SLA
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Cyber-Tactical Marquee Ticker Strip (eternalsgg.com signature) */}
        <section className="relative z-10 border-t border-slate-200/70 dark:border-white/10 bg-slate-100/80 dark:bg-[#050608]/95 overflow-hidden py-3">
          <div className="animate-marquee flex items-center gap-10 whitespace-nowrap font-dot-matrix text-xs sm:text-sm uppercase tracking-[0.22em] text-slate-700 dark:text-slate-300">
            {[0, 1].map((dup) => (
              <div key={dup} className="flex items-center gap-10 pr-10">
                <span className="text-slate-900 dark:text-[#00FFDF]">ETERNALS STUDIO</span>
                <span className="text-[#7F27FF]">//</span>
                <span>WEB ENGINEERING</span>
                <span className="text-[#00FFDF]">//</span>
                <span>ESPORTS BRAND IDENTITY</span>
                <span className="text-[#7F27FF]">//</span>
                <span>3D LOOKDEV &amp; SPATIAL</span>
                <span className="text-[#00FFDF]">//</span>
                <span>BROADCAST MOTION</span>
                <span className="text-[#7F27FF]">//</span>
                <span>1-OF-1 DIGITAL DROPS</span>
                <span className="text-[#00FFDF]">//</span>
              </div>
            ))}
          </div>
        </section>

        {/* Metrics Strip */}
        <section className="relative z-10 border-y border-slate-200/70 dark:border-white/10 bg-white/60 dark:bg-black/80 backdrop-blur-md">
          <div className="mx-auto max-w-7xl px-6 sm:px-8 py-10 grid grid-cols-2 md:grid-cols-4 gap-8">
            {siteContent.stats.map((stat) => (
              <div key={stat.id} className="flex flex-col gap-1">
                <span className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-950 dark:text-[#00FFDF] font-dot-matrix dark:glow-text-primary">
                  <EditableText
                    value={stat.value}
                    label="Stat Value"
                    onChange={(val) => updateStat(stat.id, { value: val })}
                  />
                </span>
                <span className="text-[11px] font-mono font-medium text-slate-500 dark:text-slate-400 uppercase tracking-[0.18em]">
                  <EditableText
                    value={stat.label}
                    label="Stat Label"
                    onChange={(val) => updateStat(stat.id, { label: val })}
                  />
                </span>
              </div>
            ))}
          </div>
        </section>

        {/* Core Capabilities */}
        {siteContent.sections.showServicesGrid && (
          <section className="relative z-10 mx-auto max-w-7xl px-6 sm:px-8 py-20 space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-2 max-w-xl">
                <span className="font-mono text-xs uppercase tracking-[0.22em] text-slate-700 dark:text-[#00FFDF] font-semibold">
                  // 01 Capabilities
                </span>
                <h2 className="font-dot-matrix text-3xl sm:text-4xl uppercase text-slate-950 dark:text-white">
                  <EditableText
                    value={siteContent.servicesPage.headerTitle || 'Studio Disciplines'}
                    label="Services Heading"
                    onChange={(val) =>
                      updateSiteContent({
                        servicesPage: { ...siteContent.servicesPage, headerTitle: val },
                      })
                    }
                  />
                </h2>
              </div>
              <Link
                href="/services"
                className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-[0.12em] font-semibold text-slate-700 dark:text-[#00FFDF] hover:underline"
              >
                <span>View Full Process &amp; Services</span>
                <ArrowRight size={14} />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {services.map((svc) => (
                <div
                  key={svc.index}
                  className="group studio-card rounded-2xl p-6 flex flex-col justify-between gap-6 transition-all hover:-translate-y-1 hover:border-[#00FFDF]/40"
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-black border border-slate-200/70 dark:border-white/10 text-slate-800 dark:text-[#00FFDF] flex items-center justify-center group-hover:border-[#00FFDF]/40 transition-colors">
                        {svc.icon}
                      </div>
                      <span className="font-mono text-xs text-slate-500 group-hover:text-[#00FFDF] transition-colors">
                        {svc.index}
                      </span>
                    </div>
                    <h3 className="font-bold text-lg text-slate-900 dark:text-white group-hover:text-[#00FFDF] transition-colors">
                      {svc.title}
                    </h3>
                    <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                      {svc.description}
                    </p>
                  </div>
                  <Link
                    href="/contact"
                    className="text-xs font-mono uppercase tracking-[0.12em] font-semibold text-slate-700 dark:text-slate-300 group-hover:text-[#00FFDF] inline-flex items-center gap-1 transition-colors"
                  >
                    <span>Inquire</span>
                    <ArrowRight size={12} />
                  </Link>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Loyalty & Partner Program Spotlight Section */}
        <section className="mx-auto max-w-7xl px-6 sm:px-8 py-10">
          <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-[#07090D] text-white p-8 sm:p-12 lg:p-14 relative overflow-hidden shadow-2xl">
            <div className="absolute right-0 top-0 w-96 h-96 bg-[#00FFDF]/10 rounded-full blur-3xl pointer-events-none" />
            <div className="absolute -left-20 bottom-0 w-80 h-80 bg-[#7F27FF]/12 rounded-full blur-3xl pointer-events-none" />
            <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
              <div className="lg:col-span-7 space-y-5">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-md bg-[#00FFDF]/10 border border-[#00FFDF]/30 text-[#00FFDF] font-mono text-[11px] uppercase tracking-[0.16em] font-semibold">
                  <Award size={13} />
                  <span>// 02 Loyalty &amp; Partner Program</span>
                </div>
                <h2 className="text-3xl sm:text-4xl font-bold tracking-tight">
                  Partner with Eternals Studio &amp; Earn Up to 20% Weekly Commission
                </h2>
                <p className="text-sm sm:text-base text-slate-300 leading-relaxed max-w-xl">
                  Built for esports organizations, creators, tournament hosts, and agencies. Earn Studio Loyalty Points on every purchase, unlock audience discount codes, and receive weekly Friday revenue-share payouts.
                </p>
                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <Link
                    href="/partners#apply-form"
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] text-black font-bold font-mono uppercase tracking-[0.08em] text-xs shadow-[0_0_24px_rgba(0,255,223,0.18)] transition-all"
                  >
                    <span>Apply for Partnership</span>
                    <ArrowRight size={14} />
                  </Link>
                  <Link
                    href="/partners"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg border border-white/15 hover:border-[#00FFDF]/40 text-slate-200 font-semibold font-mono uppercase tracking-[0.08em] text-xs transition-all"
                  >
                    <span>Compare Bronze, Silver &amp; VIP Tiers</span>
                  </Link>
                </div>
              </div>

              <div className="lg:col-span-5 grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="p-5 rounded-xl bg-black/70 border border-white/10 space-y-2">
                  <Coins size={18} className="text-[#00FFDF]" />
                  <h3 className="font-bold text-sm text-white">10%–20% Revenue Share</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Disbursed every Friday on referred commissions &amp; store bundles.
                  </p>
                </div>
                <div className="p-5 rounded-xl bg-black/70 border border-white/10 space-y-2">
                  <Users size={18} className="text-[#C499FF]" />
                  <h3 className="font-bold text-sm text-white">Client Loyalty Points</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Earn 1 point per $1 spent — redeemable for asset drops &amp; discounts.
                  </p>
                </div>
                <div className="sm:col-span-2 p-4 rounded-xl bg-black/60 border border-white/10 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2.5 text-xs text-slate-300">
                    <CheckCircle2 size={15} className="text-[#00FFDF] shrink-0" />
                    <span>Open to streamers, clans, agencies &amp; repeat clients</span>
                  </div>
                  <Link
                    href="/partners"
                    className="font-mono text-[11px] font-bold uppercase tracking-wider text-[#00FFDF] hover:underline shrink-0"
                  >
                    Learn More &rarr;
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Client Reviews Section (Now with Public Review Submission!) */}
        {siteContent.sections.showReviewsSection && (
          <section className="mx-auto max-w-7xl px-6 sm:px-8 py-20 space-y-12">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div className="space-y-2 max-w-2xl">
                <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.22em] text-slate-700 dark:text-[#00FFDF] font-semibold">
                  <Star size={13} className="fill-[#00FFDF] text-[#00FFDF]" />
                  <span>// 03 Client Signals</span>
                </div>
                <h2 className="font-dot-matrix text-3xl sm:text-4xl uppercase text-slate-950 dark:text-white">
                  <EditableText
                    value={siteContent.sections?.reviewsTitle || 'Trusted by Creators & Organizations'}
                    label="Reviews Title"
                    onChange={(val) =>
                      updateSiteContent({
                        sections: { ...siteContent.sections, reviewsTitle: val },
                      })
                    }
                  />
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400">
                  Real feedback submitted directly by our clients, partners, and store buyers.
                </p>
              </div>

              <button
                type="button"
                onClick={() => setReviewModalOpen(true)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-slate-900 dark:bg-[#00FFDF] hover:bg-slate-800 dark:hover:bg-[#00E6C8] text-white dark:text-black font-bold font-mono uppercase tracking-[0.08em] text-xs shadow-sm transition-all cursor-pointer self-start md:self-auto"
              >
                <MessageSquarePlus size={15} />
                <span>Leave a Review</span>
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {displayedReviews.slice(0, 8).map((rev) => (
                <div
                  key={rev.id}
                  className="studio-card rounded-2xl p-6 flex flex-col justify-between gap-5 transition-all hover:-translate-y-0.5 hover:border-[#00FFDF]/40"
                >
                  <div className="flex flex-col gap-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-0.5 text-[#00FFDF]">
                        {[...Array(Math.max(1, Math.min(5, rev.rating || 5)))].map((_, i) => (
                          <Star key={i} size={14} className="fill-[#00FFDF] text-[#00FFDF]" />
                        ))}
                      </div>
                      {rev.verified && (
                        <span className="font-mono text-[9px] uppercase tracking-wider px-2 py-0.5 rounded bg-[#00FFDF]/10 text-slate-700 dark:text-[#00FFDF] border border-[#00FFDF]/25">
                          Verified
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-300">
                      &ldquo;{rev.content}&rdquo;
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-200/60 dark:border-white/10 flex items-center gap-3">
                    <div className="h-9 w-9 rounded-lg bg-black border border-white/15 flex items-center justify-center text-[#00FFDF] font-mono font-bold text-xs shrink-0">
                      {rev.author.charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="font-bold text-sm text-slate-900 dark:text-slate-100 truncate">
                        {rev.author}
                      </div>
                      <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                        {rev.role} &bull;{' '}
                        <span className="text-slate-700 dark:text-[#C499FF] font-medium">
                          {rev.company}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Bottom CTA */}
        {siteContent.sections.showCtaBanner && (
          <section className="mx-auto max-w-7xl px-6 sm:px-8 pb-20">
            <div className="studio-card rounded-2xl p-10 sm:p-14 flex flex-col md:flex-row md:items-center justify-between gap-8 relative overflow-hidden">
              <div className="absolute right-0 bottom-0 w-72 h-72 bg-[#7F27FF]/10 rounded-full blur-3xl pointer-events-none" />
              <div className="space-y-2 max-w-2xl relative z-10">
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-950 dark:text-white">
                  <EditableText
                    value={siteContent.sections.ctaBannerTitle}
                    label="CTA Title"
                    onChange={(val) =>
                      updateSiteContent({
                        sections: { ...siteContent.sections, ctaBannerTitle: val },
                      })
                    }
                  />
                </h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                  <EditableText
                    value={siteContent.sections.ctaBannerDescription}
                    label="CTA Description"
                    multiline
                    onChange={(val) =>
                      updateSiteContent({
                        sections: { ...siteContent.sections, ctaBannerDescription: val },
                      })
                    }
                  />
                </p>
              </div>
              <Link
                href={siteContent.sections.ctaBannerButtonLink || '/contact'}
                className="relative z-10 inline-flex items-center gap-2 px-7 py-3.5 text-xs font-mono uppercase tracking-[0.08em] font-bold text-black bg-[#00FFDF] hover:bg-[#00E6C8] rounded-lg shadow-[0_0_24px_rgba(0,255,223,0.18)] transition-all shrink-0 self-start md:self-auto"
              >
                <span>{siteContent.sections.ctaBannerButtonText || 'Start a Project'}</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </section>
        )}
      </main>

      <ReviewModal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        onSubmitted={(newRev) => {
          setLiveReviews((prev) => [newRev, ...prev]);
        }}
      />

      <Footer />
    </>
  );
}
