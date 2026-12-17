'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import EditableText from '../components/EditableText';
import HeroSection from '../components/HeroSection';
import MediaRenderer from '../components/MediaRenderer';
import PortfolioSvgCover from '../components/PortfolioSvgCover';
import ReviewModal from '../components/ReviewModal';
import { useSiteContent } from '../context/SiteContentContext';
import {
  PortfolioProject,
  STATIC_PORTFOLIO_PROJECTS,
  slugifyPortfolioId,
} from '../lib/portfolioCatalog';
import { ArrowRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';

interface LiveReview {
  id: string;
  author: string;
  role: string;
  company: string;
  rating: number;
  content: string;
  verified?: boolean;
}

const DISCIPLINES = [
  {
    name: 'Web Development',
    description:
      'Production Next.js websites, digital storefronts, client portals, and custom web applications built for speed and clarity.',
    categoryHref: '/portfolio?category=design',
    exampleLabel: 'View web & design work',
  },
  {
    name: 'Brand Identity',
    description:
      'Team crests, logotypes, typography systems, jersey graphics, and brand guidelines built to hold up across apparel and broadcast.',
    categoryHref: '/portfolio?category=branding',
    exampleLabel: 'View branding work',
  },
  {
    name: '3D Design',
    description:
      'Product renders, hard-surface modeling, stage environments, and physically based lookdev for campaigns and web.',
    categoryHref: '/portfolio?category=3d',
    exampleLabel: 'View 3D work',
  },
  {
    name: 'Motion Graphics',
    description:
      'Broadcast packages, stinger transitions, launch trailers, and animated identity systems engineered for live production.',
    categoryHref: '/portfolio?category=esports',
    exampleLabel: 'View motion work',
  },
];

function ProjectMedia({ project }: { project: PortfolioProject }) {
  const media =
    project.animated_graphic_url ||
    (project.gallery_urls && project.gallery_urls[0]) ||
    project.image_url;

  if (media) {
    return (
      <MediaRenderer
        src={media}
        alt={project.title}
        className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
      />
    );
  }
  return (
    <div className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
      <PortfolioSvgCover svgKey={project.svg_key} />
    </div>
  );
}

export default function Home() {
  const { siteContent, updateSiteContent } = useSiteContent();
  const [projects, setProjects] = useState<PortfolioProject[]>(STATIC_PORTFOLIO_PROJECTS);
  const [liveReviews, setLiveReviews] = useState<LiveReview[]>([]);
  const [activeReviewIdx, setActiveReviewIdx] = useState(0);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  useEffect(() => {
    const loadPortfolio = async () => {
      try {
        const res = await fetch('/api/portfolio', { cache: 'no-store' });
        const data = await res.json();
        if (res.ok && Array.isArray(data.projects) && data.projects.length > 0) {
          const localCustom =
            typeof window !== 'undefined'
              ? JSON.parse(localStorage.getItem('localCustomPortfolio') || '[]')
              : [];
          const deletedLocal =
            typeof window !== 'undefined'
              ? JSON.parse(localStorage.getItem('deletedPortfolioIds') || '[]')
              : [];
          const merged = [...data.projects];
          for (const lp of localCustom) {
            const lid = lp.id || slugifyPortfolioId(lp.title || 'custom');
            if (!merged.some((p) => p.id === lid)) {
              merged.unshift({ ...lp, id: lid, desc: lp.description || lp.desc || '' });
            }
          }
          const filtered = merged.filter((p) => !deletedLocal.includes(p.id));
          if (filtered.length > 0) setProjects(filtered);
        }
      } catch {
        // Retain STATIC_PORTFOLIO_PROJECTS fallback
      }
    };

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

    loadPortfolio();
    loadReviews();
  }, []);

  const displayedReviews: LiveReview[] =
    liveReviews.length > 0 ? liveReviews : siteContent.reviews || [];

  const safeReviewIdx =
    displayedReviews.length > 0 ? activeReviewIdx % displayedReviews.length : 0;
  const activeReview = displayedReviews[safeReviewIdx];

  // Prioritize projects with real uploaded/photography imagery for the hero spotlight
  const heroProject =
    projects.find((p) => p.image_url && !p.image_url.includes('eternals-logo')) ||
    projects[0] ||
    null;

  // Select 4 strong projects for Selected Work (excluding duplicate hero if we have enough)
  const selectedWork = (
    projects.length > 4 && heroProject
      ? [heroProject, ...projects.filter((p) => p.id !== heroProject.id)].slice(0, 4)
      : projects.slice(0, 4)
  );

  return (
    <>
      <Navbar />

      <main className="flex-1 bg-[#FAFAFB] dark:bg-[#08090A] text-[#111214] dark:text-[#F5F5F7]">
        {/* SECTION 1 — HERO */}
        <HeroSection featuredProject={heroProject} />

        {/* SECTION 2 — SELECTED WORK */}
        {siteContent.sections.showPortfolioShowcase !== false && selectedWork.length > 0 && (
          <section className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-12 py-20 md:py-32 lg:py-36">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-6 mb-12 md:mb-16">
              <div className="max-w-2xl">
                <h2 className="text-section text-[#111214] dark:text-[#F5F5F7]">
                  Selected work
                </h2>
                <p className="mt-3 text-[16px] sm:text-[17px] text-[#52555E] dark:text-[#A1A1A6]">
                  Recent identities, broadcast systems, 3D visuals, and web platforms.
                </p>
              </div>
              <Link
                href="/portfolio"
                className="inline-flex items-center gap-2 text-[15px] font-medium text-[#111214] dark:text-[#F5F5F7] hover:text-[#00B89C] dark:hover:text-[#00E5C3] transition-colors shrink-0"
              >
                <span>All projects</span>
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="space-y-14 md:space-y-20">
              {/* Lead full-width editorial feature */}
              {selectedWork[0] && (
                <Link
                  href={`/portfolio/${encodeURIComponent(selectedWork[0].id)}`}
                  className="group block"
                >
                  <div className="relative aspect-[16/9] md:aspect-[21/10] w-full overflow-hidden rounded-[12px] bg-[#111214]">
                    <ProjectMedia project={selectedWork[0]} />
                  </div>
                  <div className="mt-5 grid grid-cols-1 md:grid-cols-12 gap-3 md:gap-8 items-baseline">
                    <div className="md:col-span-5 flex items-baseline justify-between md:block">
                      <h3 className="text-subheading text-[#111214] dark:text-[#F5F5F7] group-hover:text-[#00B89C] dark:group-hover:text-[#00E5C3] transition-colors">
                        {selectedWork[0].title}
                      </h3>
                      <p className="text-[14px] text-[#52555E] dark:text-[#A1A1A6] mt-1">
                        {selectedWork[0].subtitle}
                      </p>
                    </div>
                    <p className="md:col-span-7 text-[15px] leading-relaxed text-[#52555E] dark:text-[#A1A1A6] max-w-2xl">
                      {selectedWork[0].desc}
                    </p>
                  </div>
                </Link>
              )}

              {/* Asymmetric 7 / 5 editorial row */}
              {selectedWork.length >= 3 && (
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-start">
                  <Link
                    href={`/portfolio/${encodeURIComponent(selectedWork[1].id)}`}
                    className="group block lg:col-span-7"
                  >
                    <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[12px] bg-[#111214]">
                      <ProjectMedia project={selectedWork[1]} />
                    </div>
                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-4">
                        <h3 className="text-subheading text-[#111214] dark:text-[#F5F5F7] group-hover:text-[#00B89C] dark:group-hover:text-[#00E5C3] transition-colors">
                          {selectedWork[1].title}
                        </h3>
                        <ArrowUpRight
                          size={18}
                          className="text-[#52555E] dark:text-[#A1A1A6] group-hover:text-[#00E5C3] transition-colors shrink-0"
                        />
                      </div>
                      <p className="text-[14px] text-[#52555E] dark:text-[#A1A1A6]">
                        {selectedWork[1].subtitle}
                      </p>
                      <p className="text-[15px] text-[#52555E] dark:text-[#A1A1A6] leading-relaxed pt-1 max-w-xl">
                        {selectedWork[1].desc}
                      </p>
                    </div>
                  </Link>

                  <Link
                    href={`/portfolio/${encodeURIComponent(selectedWork[2].id)}`}
                    className="group block lg:col-span-5"
                  >
                    <div className="relative aspect-[4/3] w-full overflow-hidden rounded-[12px] bg-[#111214]">
                      <ProjectMedia project={selectedWork[2]} />
                    </div>
                    <div className="mt-4 space-y-1.5">
                      <div className="flex items-center justify-between gap-4">
                        <h3 className="text-subheading text-[#111214] dark:text-[#F5F5F7] group-hover:text-[#00B89C] dark:group-hover:text-[#00E5C3] transition-colors">
                          {selectedWork[2].title}
                        </h3>
                        <ArrowUpRight
                          size={18}
                          className="text-[#52555E] dark:text-[#A1A1A6] group-hover:text-[#00E5C3] transition-colors shrink-0"
                        />
                      </div>
                      <p className="text-[14px] text-[#52555E] dark:text-[#A1A1A6]">
                        {selectedWork[2].subtitle}
                      </p>
                      <p className="text-[15px] text-[#52555E] dark:text-[#A1A1A6] leading-relaxed pt-1">
                        {selectedWork[2].desc}
                      </p>
                    </div>
                  </Link>
                </div>
              )}

              {/* Fourth featured project */}
              {selectedWork[3] && (
                <Link
                  href={`/portfolio/${encodeURIComponent(selectedWork[3].id)}`}
                  className="group grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center pt-4"
                >
                  <div className="lg:col-span-5 order-2 lg:order-1 space-y-3">
                    <p className="text-[13px] font-mono text-[#52555E] dark:text-[#A1A1A6]">
                      {selectedWork[3].subtitle}
                    </p>
                    <h3 className="text-subheading text-[#111214] dark:text-[#F5F5F7] group-hover:text-[#00B89C] dark:group-hover:text-[#00E5C3] transition-colors">
                      {selectedWork[3].title}
                    </h3>
                    <p className="text-[15px] leading-relaxed text-[#52555E] dark:text-[#A1A1A6]">
                      {selectedWork[3].desc}
                    </p>
                    <span className="inline-flex items-center gap-1.5 pt-2 text-[14px] font-medium text-[#111214] dark:text-[#F5F5F7] group-hover:text-[#00B89C] dark:group-hover:text-[#00E5C3] transition-colors">
                      <span>Read case study</span>
                      <ArrowUpRight size={15} />
                    </span>
                  </div>
                  <div className="lg:col-span-7 order-1 lg:order-2 relative aspect-[16/10] w-full overflow-hidden rounded-[12px] bg-[#111214]">
                    <ProjectMedia project={selectedWork[3]} />
                  </div>
                </Link>
              )}
            </div>
          </section>
        )}

        {/* SECTION 3 — SERVICES */}
        {siteContent.sections.showServicesGrid && (
          <section className="border-t border-black/[0.08] dark:border-white/[0.08] bg-[#F2F3F5]/60 dark:bg-[#111214]">
            <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-12 py-20 md:py-32 lg:py-36">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-14 md:mb-16">
                <div className="max-w-2xl">
                  <h2 className="text-section text-[#111214] dark:text-[#F5F5F7]">
                    <EditableText
                      value={siteContent.servicesPage.headerTitle || 'Services'}
                      label="Services Heading"
                      onChange={(val) =>
                        updateSiteContent({
                          servicesPage: { ...siteContent.servicesPage, headerTitle: val },
                        })
                      }
                    />
                  </h2>
                  <p className="mt-3 text-[16px] sm:text-[17px] text-[#52555E] dark:text-[#A1A1A6]">
                    Four core disciplines working together from initial concept to launch.
                  </p>
                </div>
                <Link
                  href="/services"
                  className="inline-flex items-center gap-2 text-[15px] font-medium text-[#111214] dark:text-[#F5F5F7] hover:text-[#00B89C] dark:hover:text-[#00E5C3] transition-colors shrink-0"
                >
                  <span>Explore services</span>
                  <ArrowRight size={16} />
                </Link>
              </div>

              <div className="divide-y divide-black/[0.08] dark:divide-white/[0.08] border-y border-black/[0.08] dark:border-white/[0.08]">
                {DISCIPLINES.map((discipline) => (
                  <div
                    key={discipline.name}
                    className="group py-8 md:py-10 grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-10 items-baseline transition-colors"
                  >
                    <h3 className="lg:col-span-4 text-subheading text-[#111214] dark:text-[#F5F5F7]">
                      {discipline.name}
                    </h3>
                    <p className="lg:col-span-5 text-[15px] sm:text-[16px] leading-relaxed text-[#52555E] dark:text-[#A1A1A6]">
                      {discipline.description}
                    </p>
                    <div className="lg:col-span-3 lg:text-right pt-1 lg:pt-0">
                      <Link
                        href={discipline.categoryHref}
                        className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#52555E] dark:text-[#A1A1A6] hover:text-[#00B89C] dark:hover:text-[#00E5C3] transition-colors"
                      >
                        <span>{discipline.exampleLabel}</span>
                        <ArrowUpRight size={15} />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* SECTION 4 — THE STUDIO */}
        <section className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-12 py-20 md:py-32 lg:py-36">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-5 space-y-6">
              <h2 className="text-section text-[#111214] dark:text-[#F5F5F7]">
                The studio
              </h2>
              <p className="text-[17px] leading-relaxed text-[#52555E] dark:text-[#A1A1A6]">
                <EditableText
                  value={
                    siteContent.aboutPage.headerSubtitle ||
                    'We partner with esports organizations, creators, and modern companies to design clear brand systems, broadcast motion, 3D visuals, and production websites.'
                  }
                  label="Studio Summary"
                  multiline
                  onChange={(val) =>
                    updateSiteContent({
                      aboutPage: { ...siteContent.aboutPage, headerSubtitle: val },
                    })
                  }
                />
              </p>
              <Link
                href="/about"
                className="inline-flex items-center gap-2 text-[15px] font-medium text-[#111214] dark:text-[#F5F5F7] hover:text-[#00B89C] dark:hover:text-[#00E5C3] transition-colors"
              >
                <span>About Eternals Studio</span>
                <ArrowRight size={16} />
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-8">
                {siteContent.team.slice(0, 6).map((member) => (
                  <div key={member.id} className="space-y-3">
                    <div className="aspect-square w-full overflow-hidden rounded-[10px] bg-[#F2F3F5] dark:bg-[#171819] border border-black/[0.06] dark:border-white/[0.06] flex items-center justify-center">
                      {member.avatarUrl ? (
                        <img
                          src={member.avatarUrl}
                          alt={member.name}
                          loading="lazy"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <span className="font-display text-2xl font-semibold text-[#52555E] dark:text-[#A1A1A6]">
                          {member.initial || member.name.charAt(0)}
                        </span>
                      )}
                    </div>
                    <div>
                      <div className="text-[15px] font-medium text-[#111214] dark:text-[#F5F5F7]">
                        {member.name}
                      </div>
                      <div className="text-[13px] text-[#52555E] dark:text-[#A1A1A6] mt-0.5">
                        {member.role}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* SECTION 5 — CLIENT FEEDBACK */}
        {siteContent.sections.showReviewsSection && activeReview && (
          <section className="border-t border-black/[0.08] dark:border-white/[0.08] bg-[#F2F3F5]/60 dark:bg-[#111214]">
            <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-12 py-20 md:py-32">
              <div className="max-w-4xl">
                <p className="text-[13px] font-medium text-[#52555E] dark:text-[#A1A1A6] mb-8">
                  Client feedback
                </p>

                <blockquote className="font-display text-2xl sm:text-3xl md:text-[2.15rem] leading-[1.3] tracking-[-0.02em] text-[#111214] dark:text-[#F5F5F7]">
                  &ldquo;{activeReview.content}&rdquo;
                </blockquote>

                <div className="mt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-8 border-t border-black/[0.08] dark:border-white/[0.08]">
                  <div>
                    <div className="text-[15px] font-medium text-[#111214] dark:text-[#F5F5F7]">
                      {activeReview.author}
                    </div>
                    <div className="text-[14px] text-[#52555E] dark:text-[#A1A1A6] mt-0.5">
                      {activeReview.role}
                      {activeReview.company ? `, ${activeReview.company}` : ''}
                    </div>
                  </div>

                  <div className="flex items-center gap-4">
                    {displayedReviews.length > 1 && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            setActiveReviewIdx((prev) =>
                              prev === 0 ? displayedReviews.length - 1 : prev - 1
                            )
                          }
                          aria-label="Previous testimonial"
                          className="h-9 w-9 rounded-lg border border-black/[0.1] dark:border-white/[0.12] flex items-center justify-center text-[#111214] dark:text-[#F5F5F7] hover:border-black/[0.25] dark:hover:border-white/[0.28] transition-colors cursor-pointer"
                        >
                          <ChevronLeft size={16} />
                        </button>
                        <span className="font-mono text-[12px] text-[#52555E] dark:text-[#A1A1A6] px-1">
                          {safeReviewIdx + 1} / {displayedReviews.length}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setActiveReviewIdx((prev) => (prev + 1) % displayedReviews.length)
                          }
                          aria-label="Next testimonial"
                          className="h-9 w-9 rounded-lg border border-black/[0.1] dark:border-white/[0.12] flex items-center justify-center text-[#111214] dark:text-[#F5F5F7] hover:border-black/[0.25] dark:hover:border-white/[0.28] transition-colors cursor-pointer"
                        >
                          <ChevronRight size={16} />
                        </button>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={() => setReviewModalOpen(true)}
                      className="text-[14px] font-medium text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer"
                    >
                      Leave a review
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </section>
        )}

        {/* SECTION 6 — CONTACT */}
        {siteContent.sections.showCtaBanner && (
          <section className="border-t border-black/[0.08] dark:border-white/[0.08]">
            <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-12 py-24 md:py-36">
              <div className="flex flex-col md:flex-row md:items-end justify-between gap-8">
                <div className="max-w-2xl space-y-4">
                  <h2 className="text-section text-[#111214] dark:text-[#F5F5F7]">
                    <EditableText
                      value={
                        siteContent.sections.ctaBannerTitle ||
                        "Let's build something together."
                      }
                      label="CTA Title"
                      onChange={(val) =>
                        updateSiteContent({
                          sections: { ...siteContent.sections, ctaBannerTitle: val },
                        })
                      }
                    />
                  </h2>
                  <p className="text-[17px] text-[#52555E] dark:text-[#A1A1A6] leading-relaxed">
                    <EditableText
                      value={
                        siteContent.sections.ctaBannerDescription ||
                        'Tell us about your project, timeline, and goals. We respond within 24 to 48 hours.'
                      }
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
                  href="/contact?tab=request"
                  className="inline-flex items-center justify-center rounded-lg bg-[#00E5C3] hover:bg-[#19EFD0] text-[#08090A] font-medium text-[15px] px-7 py-3.5 transition-colors duration-200 shrink-0 self-start md:self-auto"
                >
                  {siteContent.sections.ctaBannerButtonText || 'Start a project'}
                </Link>
              </div>
            </div>
          </section>
        )}
      </main>

      <ReviewModal
        isOpen={reviewModalOpen}
        onClose={() => setReviewModalOpen(false)}
        onSubmitted={(newRev) => {
          setLiveReviews((prev) => [newRev, ...prev]);
          setActiveReviewIdx(0);
        }}
      />

      <Footer />
    </>
  );
}
