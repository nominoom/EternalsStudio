'use client';

import React from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import EditableText from '../../components/EditableText';
import { useSiteContent } from '../../context/SiteContentContext';
import { ArrowUpRight } from 'lucide-react';

export default function ServicesPage() {
  const { siteContent, updateSiteContent } = useSiteContent();

  const coreServices = [
    {
      title: 'Web Development',
      desc: 'Custom Next.js websites, digital storefronts, Stripe checkout flows, and client portals built for speed, accessibility, and maintainability.',
      deliverables: 'Marketing sites, web apps, storefronts, CMS architecture',
      workHref: '/portfolio?category=design',
    },
    {
      title: 'Brand Identity',
      desc: 'Team crests, logotypes, typography systems, jersey graphics, and brand guidelines built to stay legible from social avatars to stage banners.',
      deliverables: 'Visual identity, crests & mascots, apparel kits, brand books',
      workHref: '/portfolio?category=branding',
    },
    {
      title: '3D Design',
      desc: 'Hard-surface modeling, product renders, stage environments, and physically based lookdev crafted in Blender and Cinema 4D.',
      deliverables: '4K product renders, spatial environments, 3D web assets',
      workHref: '/portfolio?category=3d',
    },
    {
      title: 'Motion Graphics',
      desc: '60fps broadcast packages, stinger transitions, launch trailers, and animated identity systems engineered for live production.',
      deliverables: 'Stream packages, broadcast HUDs, title sequences, trailers',
      workHref: '/portfolio?category=esports',
    },
  ];

  const processSteps = [
    {
      step: '01',
      name: 'Discovery',
      desc: 'We align on goals, audience, technical scope, deliverables, and timeline before any production starts.',
    },
    {
      step: '02',
      name: 'Direction',
      desc: 'We establish visual references, information architecture, and system foundations so every decision is intentional.',
    },
    {
      step: '03',
      name: 'Design',
      desc: 'We craft interfaces, brand systems, 3D scenes, and motion storyboards with structured review checkpoints.',
    },
    {
      step: '04',
      name: 'Production',
      desc: 'We build production code, render final masters, and test across devices, formats, and broadcast specs.',
    },
    {
      step: '05',
      name: 'Delivery',
      desc: 'All source files and production assets are delivered through your Client Portal with ongoing studio support.',
    },
  ];

  const industries = [
    {
      name: 'Esports Organizations',
      desc: 'Team identities, broadcast graphics, jerseys, and roster web platforms.',
    },
    {
      name: 'Content Creators',
      desc: 'Channel identity systems, animated stream packages, and visual packaging.',
    },
    {
      name: 'Technology & SaaS',
      desc: 'Product websites, design systems, and custom web applications.',
    },
    {
      name: 'Commerce Brands',
      desc: 'Custom storefronts with Stripe checkout and digital fulfillment.',
    },
    {
      name: 'Tournament Organizers',
      desc: 'Broadcast packages, stage visuals, and matchday campaign kits.',
    },
    {
      name: 'Independent Studios',
      desc: 'Brand refreshes, pitch materials, and responsive web presence.',
    },
  ];

  return (
    <>
      <Navbar />

      <main className="flex-1 bg-[#FAFAFB] dark:bg-[#08090A] text-[#111214] dark:text-[#F5F5F7]">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-12 py-16 md:py-24">
          {/* Header */}
          <header className="max-w-3xl space-y-6 pb-16 md:pb-24 border-b border-black/[0.08] dark:border-white/[0.08]">
            <h1 className="text-section text-[#111214] dark:text-[#F5F5F7]">
              <EditableText
                value={siteContent.servicesPage.headerTitle || 'Four disciplines, one studio.'}
                label="Services Header Title"
                onChange={(val) =>
                  updateSiteContent({
                    servicesPage: { ...siteContent.servicesPage, headerTitle: val },
                  })
                }
              />
            </h1>

            <p className="text-[18px] leading-relaxed text-[#52555E] dark:text-[#A1A1A6] max-w-2xl">
              <EditableText
                value={
                  siteContent.servicesPage.headerSubtitle ||
                  'Web development, brand identity, 3D design, and motion graphics delivered by a cohesive team.'
                }
                label="Services Header Subtitle"
                multiline
                onChange={(val) =>
                  updateSiteContent({
                    servicesPage: { ...siteContent.servicesPage, headerSubtitle: val },
                  })
                }
              />
            </p>

            <div className="flex flex-wrap items-center gap-4 pt-2">
              <Link
                href="/contact?tab=request"
                className="inline-flex items-center justify-center rounded-lg bg-[#00E5C3] hover:bg-[#19EFD0] text-[#08090A] font-medium text-[15px] px-6 py-3 transition-colors"
              >
                Start a project
              </Link>
              <Link
                href="/portfolio"
                className="inline-flex items-center justify-center rounded-lg border border-black/[0.12] dark:border-white/[0.14] hover:border-black/[0.28] dark:hover:border-white/[0.3] text-[#111214] dark:text-[#F5F5F7] font-medium text-[15px] px-6 py-3 transition-colors"
              >
                View our work
              </Link>
            </div>
          </header>

          {/* Core Disciplines */}
          <section className="py-20 md:py-28">
            <div className="divide-y divide-black/[0.08] dark:divide-white/[0.08] border-b border-black/[0.08] dark:border-white/[0.08]">
              {coreServices.map((svc) => (
                <div
                  key={svc.title}
                  className="py-10 md:py-12 grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-start"
                >
                  <h2 className="lg:col-span-4 text-subheading text-[#111214] dark:text-[#F5F5F7]">
                    {svc.title}
                  </h2>
                  <div className="lg:col-span-5 space-y-3">
                    <p className="text-[16px] leading-relaxed text-[#52555E] dark:text-[#A1A1A6]">
                      {svc.desc}
                    </p>
                    <p className="text-[13px] font-mono text-[#52555E] dark:text-[#A1A1A6]">
                      {svc.deliverables}
                    </p>
                  </div>
                  <div className="lg:col-span-3 lg:text-right">
                    <Link
                      href={svc.workHref}
                      className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#111214] dark:text-[#F5F5F7] hover:text-[#00B89C] dark:hover:text-[#00E5C3] transition-colors"
                    >
                      <span>Related work</span>
                      <ArrowUpRight size={15} />
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {/* Process */}
          <section className="py-16 md:py-24 border-t border-black/[0.08] dark:border-white/[0.08] space-y-12">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-section text-[#111214] dark:text-[#F5F5F7]">How we work</h2>
              <p className="text-[16px] text-[#52555E] dark:text-[#A1A1A6]">
                A clear five-stage process with direct communication from kickoff to final delivery.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-8 pt-4">
              {processSteps.map((item) => (
                <div
                  key={item.step}
                  className="pt-6 border-t border-black/[0.08] dark:border-white/[0.08] space-y-3"
                >
                  <span className="font-mono text-[12px] text-[#52555E] dark:text-[#A1A1A6]">
                    {item.step}
                  </span>
                  <h3 className="text-[18px] font-display font-medium text-[#111214] dark:text-[#F5F5F7]">
                    {item.name}
                  </h3>
                  <p className="text-[14px] leading-relaxed text-[#52555E] dark:text-[#A1A1A6]">
                    {item.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Who We Work With */}
          <section className="py-16 md:py-24 border-t border-black/[0.08] dark:border-white/[0.08] space-y-12">
            <div className="max-w-2xl space-y-3">
              <h2 className="text-section text-[#111214] dark:text-[#F5F5F7]">Who we partner with</h2>
              <p className="text-[16px] text-[#52555E] dark:text-[#A1A1A6]">
                Teams, creators, and organizations that care about clarity and craft.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-10 gap-y-10">
              {industries.map((ind) => (
                <div key={ind.name} className="space-y-2">
                  <h3 className="text-[17px] font-display font-medium text-[#111214] dark:text-[#F5F5F7]">
                    {ind.name}
                  </h3>
                  <p className="text-[15px] leading-relaxed text-[#52555E] dark:text-[#A1A1A6]">
                    {ind.desc}
                  </p>
                </div>
              ))}
            </div>
          </section>

          {/* Closing CTA */}
          <section className="pt-20 pb-8 border-t border-black/[0.08] dark:border-white/[0.08] flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="max-w-xl space-y-3">
              <h2 className="text-section text-[#111214] dark:text-[#F5F5F7]">
                Let&apos;s build something together.
              </h2>
              <p className="text-[16px] text-[#52555E] dark:text-[#A1A1A6]">
                Send us your brief for a tailored scope and timeline.
              </p>
            </div>
            <Link
              href="/contact?tab=request"
              className="inline-flex items-center justify-center rounded-lg bg-[#00E5C3] hover:bg-[#19EFD0] text-[#08090A] font-medium text-[15px] px-7 py-3.5 transition-colors shrink-0 self-start md:self-auto"
            >
              Start a project
            </Link>
          </section>
        </div>
      </main>

      <Footer />
    </>
  );
}
