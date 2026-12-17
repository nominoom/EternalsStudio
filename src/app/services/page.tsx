'use client';

import React from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import EditableText from '../../components/EditableText';
import EditableImage from '../../components/EditableImage';
import { useSiteContent } from '../../context/SiteContentContext';
import {
  ArrowRight,
  Laptop,
  Award,
  Zap,
  Smile,
  Globe,
  ShoppingBag,
  Terminal,
  Palette,
  Box,
  Video,
} from 'lucide-react';

export default function ServicesPage() {
  const { siteContent, updateSiteContent } = useSiteContent();

  const bannerSrc =
    siteContent.branding.servicesBannerImageUrl ||
    siteContent.branding.logoUrl ||
    '/eternals-logo.jpg';

  const coreServices = [
    {
      title: 'Web & Portal Engineering',
      desc: 'Full-stack Next.js applications, custom storefronts, Stripe billing, and client dashboards.',
      icon: <Terminal size={20} />,
    },
    {
      title: 'Brand & Esports Identity',
      desc: 'Vector crests, mascots, typography systems, merchandise kits, and brand guidelines.',
      icon: <Palette size={20} />,
    },
    {
      title: '3D Modeling & Lookdev',
      desc: '4K PBR product renders, Blender & Cinema 4D environments, and interactive assets.',
      icon: <Box size={20} />,
    },
    {
      title: 'Broadcast & Motion Design',
      desc: '60fps stream overlays, stinger transitions, launch trailers, and matchday graphics.',
      icon: <Video size={20} />,
    },
  ];

  const processSteps = [
    {
      num: '01',
      name: 'Discovery',
      desc: 'Aligning on brand positioning, technical scope, deliverables, and timeline milestones.',
    },
    {
      num: '02',
      name: 'Architecture',
      desc: 'Mapping information architecture, visual moodboards, and stack specifications.',
    },
    {
      num: '03',
      name: 'Design',
      desc: 'Crafting high-fidelity interfaces, vector identity systems, and motion storyboards.',
    },
    {
      num: '04',
      name: 'Production',
      desc: 'Engineering clean production code, rendering 4K assets, and conducting QA reviews.',
    },
    {
      num: '05',
      name: 'Hand-off',
      desc: 'Delivering master source archives in your Client Portal with ongoing studio support.',
    },
  ];

  const industries = [
    { name: 'Esports Organizations', desc: 'Team rosters, broadcast overlays, jerseys, and competitive brand identities.', icon: <Zap size={18} /> },
    { name: 'SaaS Platforms', desc: 'Conversion-focused marketing sites and bespoke web application interfaces.', icon: <Laptop size={18} /> },
    { name: 'E-Commerce Brands', desc: 'Custom storefronts integrated with Stripe checkout and fulfillment flows.', icon: <ShoppingBag size={18} /> },
    { name: 'Content Creators', desc: 'Monograms, animated stream packages, and YouTube packaging systems.', icon: <Globe size={18} /> },
    { name: 'Corporate Teams', desc: 'Executive brand books, pitch decks, and modern web presence.', icon: <Award size={18} /> },
    { name: 'Local Businesses', desc: 'Fast, accessible websites engineered for bookings, reviews, and local SEO.', icon: <Smile size={18} /> },
  ];

  return (
    <>
      <Navbar />

      <main className="flex-1 relative overflow-hidden bg-transparent text-slate-900 dark:text-slate-50 py-14 px-6 sm:px-8">
        {/* Top Eternals Studio Banner */}
        <section className="mx-auto max-w-7xl relative z-10 mb-20">
          <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#050608] text-white shadow-2xl min-h-[300px] sm:min-h-[340px] flex items-center">
            <div className="absolute inset-0">
              <EditableImage
                src={bannerSrc}
                alt="Eternals Studio Services Banner"
                label="Services Eternals Studio Banner"
                onChange={(url) =>
                  updateSiteContent({
                    branding: { ...siteContent.branding, servicesBannerImageUrl: url },
                  })
                }
                className="w-full h-full object-cover opacity-55"
                containerClassName="h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black via-black/80 to-black/45 pointer-events-none" />
            </div>

            <div className="relative z-10 p-10 sm:p-16 max-w-3xl space-y-5">
              <div className="inline-flex items-center gap-2.5">
                <div className="h-10 w-10 rounded-lg overflow-hidden border border-[#00FFDF]/40 shadow-md shrink-0">
                  <img
                    src={siteContent.branding.logoUrl || '/eternals-logo.jpg'}
                    alt="Eternals Studio"
                    className="w-full h-full object-cover"
                  />
                </div>
                <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#00FFDF] font-semibold">
                  ETERNALS STUDIO // SERVICES &amp; CAPABILITIES
                </span>
              </div>

              <h1 className="font-dot-matrix text-4xl sm:text-5xl uppercase tracking-tight text-white glow-text-primary">
                <EditableText
                  value={siteContent.servicesPage.headerTitle || 'Our Services'}
                  label="Services Header Title"
                  onChange={(val) =>
                    updateSiteContent({
                      servicesPage: { ...siteContent.servicesPage, headerTitle: val },
                    })
                  }
                />
              </h1>

              <p className="text-base sm:text-lg text-slate-300 leading-relaxed max-w-xl">
                <EditableText
                  value={
                    siteContent.servicesPage.headerSubtitle ||
                    'Custom web engineering, visual identity systems, 3D lookdev, and broadcast motion tailored to your goals.'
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

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] text-black font-bold font-mono uppercase tracking-[0.08em] text-xs shadow-[0_0_24px_rgba(0,255,223,0.18)] transition-all"
                >
                  <span>Request a Custom Quote</span>
                  <ArrowRight size={14} />
                </Link>
                <Link
                  href="/portfolio"
                  className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-white/5 hover:bg-white/10 backdrop-blur-md border border-white/15 text-white font-semibold font-mono uppercase tracking-[0.08em] text-xs transition-all"
                >
                  <span>Inspect Past Work</span>
                </Link>
              </div>
            </div>
          </div>
        </section>

        {/* Core Disciplines */}
        <section className="mx-auto max-w-7xl relative z-10 mb-24 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {coreServices.map((svc, idx) => (
            <div key={idx} className="studio-card rounded-2xl p-6 flex flex-col gap-4">
              <div className="h-10 w-10 rounded-lg bg-[#00FFDF]/10 border border-[#00FFDF]/25 text-slate-900 dark:text-[#00FFDF] flex items-center justify-center">
                {svc.icon}
              </div>
              <h2 className="font-bold text-lg text-slate-900 dark:text-white">{svc.title}</h2>
              <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">{svc.desc}</p>
            </div>
          ))}
        </section>

        {/* Process Timeline */}
        <section className="mx-auto max-w-7xl relative z-10 mb-24 space-y-10">
          <div className="space-y-2 max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-slate-700 dark:text-[#00FFDF] font-semibold">
              // 01 Workflow
            </span>
            <h2 className="font-dot-matrix text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
              Our 5-Stage Production Process
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-5 gap-5">
            {processSteps.map((step) => (
              <div key={step.num} className="studio-card rounded-2xl p-6 flex flex-col gap-4">
                <span className="font-mono text-2xl font-bold text-slate-900 dark:text-[#00FFDF]">
                  {step.num}
                </span>
                <div className="space-y-1.5">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">{step.name}</h3>
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {step.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Industries */}
        <section className="mx-auto max-w-7xl relative z-10 mb-24 space-y-10">
          <div className="space-y-2 max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-slate-700 dark:text-[#C499FF] font-semibold">
              // 02 Sectors
            </span>
            <h2 className="font-dot-matrix text-3xl uppercase tracking-tight text-slate-900 dark:text-white">
              Industries We Serve
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {industries.map((ind, i) => (
              <div
                key={i}
                className="group studio-card rounded-2xl p-6 flex flex-col gap-4 transition-all hover:-translate-y-0.5 hover:border-[#00FFDF]/40"
              >
                <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-black border border-slate-200/70 dark:border-white/10 text-slate-800 dark:text-[#00FFDF] flex items-center justify-center">
                  {ind.icon}
                </div>
                <div className="space-y-1.5">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white group-hover:text-[#00FFDF] transition-colors">
                    {ind.name}
                  </h3>
                  <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
                    {ind.desc}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Bottom Eternals Studio Banner CTA */}
        <section className="mx-auto max-w-7xl relative z-10">
          <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#050608] text-white shadow-2xl">
            <img
              src={bannerSrc}
              alt="Eternals Studio"
              className="absolute inset-0 w-full h-full object-cover opacity-25 pointer-events-none"
            />
            <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-[#7F27FF]/25 pointer-events-none" />
            <div className="relative z-10 p-10 sm:p-16 flex flex-col md:flex-row md:items-center justify-between gap-8">
              <div className="space-y-2 max-w-xl">
                <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#00FFDF]">
                  // Start Your Build
                </span>
                <h2 className="text-2xl sm:text-4xl font-bold tracking-tight">
                  Ready to Launch Your Project?
                </h2>
                <p className="text-sm text-slate-300 leading-relaxed">
                  Share your requirements and receive a tailored scope, timeline, and direct quote inside your Client Portal.
                </p>
              </div>
              <Link
                href="/contact"
                className="inline-flex items-center gap-2 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] text-black font-bold font-mono uppercase tracking-[0.08em] text-xs px-6 py-3.5 shadow-[0_0_24px_rgba(0,255,223,0.18)] transition-all shrink-0 self-start md:self-auto"
              >
                <span>Submit Project Request</span>
                <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
