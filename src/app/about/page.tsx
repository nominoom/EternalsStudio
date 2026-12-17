'use client';

import React from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import EditableText from '../../components/EditableText';
import EditableImage from '../../components/EditableImage';
import { useSiteContent } from '../../context/SiteContentContext';
import { Users, Check, ArrowRight } from 'lucide-react';

export default function AboutPage() {
  const { siteContent, updateSiteContent, updateTeamMember } = useSiteContent();

  const aboutBannerSrc =
    siteContent.branding.aboutHeaderImageUrl ||
    siteContent.branding.logoUrl ||
    '/eternals-logo.jpg';

  const expertise = [
    { name: 'Custom React & Next.js Engineering', desc: 'Fast, production-hardened web apps, portals, and storefronts.' },
    { name: 'UI/UX Systems & Prototyping', desc: 'Editorial design systems and responsive component libraries.' },
    { name: 'Esports & Broadcast Graphics', desc: 'Team crests, animated stream packages, and tournament HUDs.' },
    { name: '3D Modeling & Lookdev', desc: 'Cinema 4D & Blender renders with 4K PBR material pipelines.' },
    { name: 'Commerce & Payment Architecture', desc: 'Stripe checkout, custom invoicing, and digital delivery workflows.' },
    { name: 'Brand Strategy & Identity', desc: 'Scalable visual systems built for longevity across digital and print.' },
  ];

  return (
    <>
      <Navbar />

      <main className="flex-1 relative overflow-hidden bg-transparent text-slate-900 dark:text-slate-50 py-14 px-6 sm:px-8">
        {/* Top Banner Section — Eternals Studio Banner prominently layered under refined gradient overlay */}
        <section className="mx-auto max-w-7xl relative z-10 mb-20">
          <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#050608] text-white shadow-2xl min-h-[320px] sm:min-h-[380px] flex items-center justify-center">
            {/* Banner Image Layer */}
            <div className="absolute inset-0">
              <EditableImage
                src={aboutBannerSrc}
                alt="Eternals Studio About Us Banner"
                label="About Us Top Banner"
                onChange={(url) =>
                  updateSiteContent({
                    branding: { ...siteContent.branding, aboutHeaderImageUrl: url },
                  })
                }
                className="w-full h-full object-cover opacity-70"
                containerClassName="h-full"
              />
              {/* Balanced Brand Gradient Overlay so the banner artwork remains crisp while keeping text legible */}
              <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/55 to-[#7F27FF]/25 pointer-events-none" />
            </div>

            <div className="relative z-10 p-10 sm:p-16 text-center flex flex-col items-center gap-4 max-w-3xl">
              <div className="h-14 w-14 rounded-xl bg-black/70 backdrop-blur-md border border-[#00FFDF]/40 p-1.5 overflow-hidden shadow-lg">
                <img
                  src={siteContent.branding.logoUrl || '/eternals-logo.jpg'}
                  alt="Eternals Emblem"
                  className="w-full h-full object-cover rounded-lg"
                />
              </div>

              <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#00FFDF] font-semibold">
                // ABOUT ETERNALS STUDIO
              </span>

              <h1 className="font-dot-matrix text-3xl sm:text-5xl uppercase tracking-tight text-white glow-text-primary">
                <EditableText
                  value={siteContent.aboutPage.headerTitle}
                  label="About Header Title"
                  onChange={(val) =>
                    updateSiteContent({
                      aboutPage: { ...siteContent.aboutPage, headerTitle: val },
                    })
                  }
                />
              </h1>

              <p className="text-sm sm:text-lg text-slate-200 max-w-xl leading-relaxed">
                <EditableText
                  value={siteContent.aboutPage.headerSubtitle}
                  label="About Header Subtitle"
                  multiline
                  onChange={(val) =>
                    updateSiteContent({
                      aboutPage: { ...siteContent.aboutPage, headerSubtitle: val },
                    })
                  }
                />
              </p>
            </div>
          </div>
        </section>

        {/* Mission Section */}
        <section className="mx-auto max-w-7xl relative z-10 grid grid-cols-1 md:grid-cols-2 gap-12 items-center mb-24">
          <div className="flex flex-col gap-5">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-slate-700 dark:text-[#00FFDF] font-semibold">
              // 01 Studio Philosophy
            </span>
            <h2 className="text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
              <EditableText
                value={siteContent.aboutPage.storyTitle || 'Our Mission'}
                label="Mission Title"
                onChange={(val) =>
                  updateSiteContent({ aboutPage: { ...siteContent.aboutPage, storyTitle: val } })
                }
              />
            </h2>
            <div className="text-sm leading-relaxed text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
              <EditableText
                value={siteContent.aboutPage.storyContent}
                label="Mission Story"
                multiline
                onChange={(val) =>
                  updateSiteContent({ aboutPage: { ...siteContent.aboutPage, storyContent: val } })
                }
              />
            </div>

            {siteContent.aboutPage.visionContent && (
              <div className="pt-4 border-t border-slate-200/70 dark:border-slate-800 space-y-1.5">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
                  <EditableText
                    value={siteContent.aboutPage.visionTitle || 'Our Core Vision'}
                    label="Core Vision Title"
                    onChange={(val) =>
                      updateSiteContent({
                        aboutPage: { ...siteContent.aboutPage, visionTitle: val },
                      })
                    }
                  />
                </h3>
                <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400">
                  <EditableText
                    value={siteContent.aboutPage.visionContent}
                    label="Core Vision Description"
                    multiline
                    onChange={(val) =>
                      updateSiteContent({
                        aboutPage: { ...siteContent.aboutPage, visionContent: val },
                      })
                    }
                  />
                </p>
              </div>
            )}
          </div>

          <div className="studio-card rounded-2xl p-10 min-h-[22rem] flex flex-col items-center justify-center text-center gap-6 bg-[#07090D] text-white border-white/10">
            <div className="h-28 w-28 sm:h-32 sm:w-32 rounded-2xl overflow-hidden border border-[#00FFDF]/40 shadow-2xl">
              <img
                src={siteContent.branding.logoUrl || '/eternals-logo.jpg'}
                alt="Eternals Studio Official Emblem"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="space-y-1.5">
              <div className="text-2xl sm:text-3xl font-bold tracking-[0.14em] uppercase text-white">
                {siteContent.branding.siteName}
              </div>
              <div className="font-mono text-[11px] uppercase tracking-[0.26em] text-[#00FFDF]">
                {siteContent.branding.logoSubtitle}
              </div>
            </div>
            <Link
              href="/partners"
              className="inline-flex items-center gap-1.5 font-mono uppercase tracking-wider text-xs font-semibold text-slate-300 hover:text-[#00FFDF] transition-colors"
            >
              <span>Explore Loyalty &amp; Partner Program</span>
              <ArrowRight size={13} />
            </Link>
          </div>
        </section>

        {/* Expertise Grid */}
        <section className="mx-auto max-w-7xl relative z-10 mb-24 space-y-10">
          <div className="space-y-2 max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-slate-700 dark:text-[#00FFDF] font-semibold">
              // 02 Technical &amp; Creative Stack
            </span>
            <h2 className="text-3xl font-bold text-slate-950 dark:text-white tracking-tight">
              Our Expertise
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {expertise.map((exp, i) => (
              <div
                key={i}
                className="studio-card rounded-2xl p-6 flex flex-col gap-2.5 hover:border-[#00FFDF]/40 transition-colors"
              >
                <div className="flex items-center gap-2.5 font-bold text-sm text-slate-900 dark:text-white">
                  <span className="h-5 w-5 rounded bg-[#00FFDF]/15 text-slate-900 dark:text-[#00FFDF] flex items-center justify-center shrink-0">
                    <Check size={12} />
                  </span>
                  <h3>{exp.name}</h3>
                </div>
                <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 pl-7">
                  {exp.desc}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Team Grid */}
        {siteContent.sections.showTeamSection && (
          <section className="mx-auto max-w-7xl relative z-10 space-y-10">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-[0.22em] text-slate-700 dark:text-[#C499FF] font-semibold">
                <Users size={13} />
                <span>// 03 The Collective</span>
              </div>
              <h2 className="text-3xl sm:text-4xl font-bold text-slate-950 dark:text-white tracking-tight">
                <EditableText
                  value={siteContent.sections?.teamTitle || 'Meet the Studio Team'}
                  label="Team Section Title"
                  onChange={(val) =>
                    updateSiteContent({
                      sections: { ...siteContent.sections, teamTitle: val },
                    })
                  }
                />
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {siteContent.team.map((member) => (
                <div
                  key={member.id}
                  className="group studio-card rounded-2xl p-6 flex flex-col justify-between gap-5 transition-all hover:-translate-y-0.5 hover:border-[#00FFDF]/40"
                >
                  <div className="flex flex-col gap-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="relative">
                        {member.avatarUrl ? (
                          <EditableImage
                            src={member.avatarUrl}
                            alt={member.name}
                            label={`${member.name} Avatar`}
                            onChange={(url) => updateTeamMember(member.id, { avatarUrl: url })}
                            className="h-14 w-14 rounded-xl object-cover border border-white/15"
                          />
                        ) : (
                          <div
                            className={`h-14 w-14 rounded-xl ${member.color || 'bg-[#00FFDF] text-black'} text-white font-bold text-xl flex items-center justify-center`}
                          >
                            {member.initial || member.name.charAt(0)}
                          </div>
                        )}
                      </div>

                      <span className="font-mono text-[10px] font-semibold uppercase tracking-wider px-2.5 py-1 rounded bg-[#00FFDF]/10 text-slate-800 dark:text-[#00FFDF] border border-[#00FFDF]/25">
                        Core Team
                      </span>
                    </div>

                    <div>
                      <h3 className="font-bold text-lg text-slate-900 dark:text-white">
                        <EditableText
                          value={member.name}
                          label="Team Member Name"
                          onChange={(val) => updateTeamMember(member.id, { name: val })}
                        />
                      </h3>
                      <span className="text-xs font-mono font-medium text-slate-700 dark:text-[#00FFDF]">
                        <EditableText
                          value={member.role}
                          label="Team Member Role"
                          onChange={(val) => updateTeamMember(member.id, { role: val })}
                        />
                      </span>
                    </div>

                    {member.bio && (
                      <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                        <EditableText
                          value={member.bio}
                          label="Team Member Bio"
                          multiline
                          onChange={(val) => updateTeamMember(member.id, { bio: val })}
                        />
                      </p>
                    )}

                    {member.specialties && member.specialties.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {member.specialties.map((spec, sIdx) => (
                          <span
                            key={sIdx}
                            className="text-[10px] font-mono font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-black text-slate-600 dark:text-slate-400 border border-slate-200/70 dark:border-white/10"
                          >
                            {spec}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-200/60 dark:border-white/10 flex items-center justify-between text-xs text-slate-400">
                    <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {member.discord ? `@${member.discord}` : 'Eternals Studio'}
                    </span>
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#00FFDF]">Active</span>
                  </div>
                </div>
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </>
  );
}
