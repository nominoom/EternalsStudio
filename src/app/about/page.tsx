'use client';

import React from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import EditableText from '../../components/EditableText';
import EditableImage from '../../components/EditableImage';
import { useSiteContent } from '../../context/SiteContentContext';
import { ArrowUpRight } from 'lucide-react';

function isValidExternalUrl(url?: string): boolean {
  if (!url) return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (
    trimmed === 'https://github.com' ||
    trimmed === 'https://github.com/' ||
    trimmed === 'https://twitter.com' ||
    trimmed === 'https://twitter.com/' ||
    trimmed === 'https://twitter.com/eternals'
  ) {
    return false;
  }
  return trimmed.startsWith('http://') || trimmed.startsWith('https://');
}

export default function AboutPage() {
  const { siteContent, updateSiteContent, updateTeamMember } = useSiteContent();

  return (
    <>
      <Navbar />

      <main className="flex-1 bg-[#FAFAFB] dark:bg-[#08090A] text-[#111214] dark:text-[#F5F5F7]">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-12 py-16 md:py-24">
          {/* Header */}
          <header className="max-w-4xl space-y-6 pb-16 md:pb-24 border-b border-black/[0.08] dark:border-white/[0.08]">
            <h1 className="text-section text-[#111214] dark:text-[#F5F5F7]">
              <EditableText
                value={
                  siteContent.aboutPage.headerTitle ||
                  'A multidisciplinary studio built for teams and creators.'
                }
                label="About Header Title"
                onChange={(val) =>
                  updateSiteContent({
                    aboutPage: { ...siteContent.aboutPage, headerTitle: val },
                  })
                }
              />
            </h1>

            <p className="text-[18px] leading-relaxed text-[#52555E] dark:text-[#A1A1A6] max-w-2xl">
              <EditableText
                value={
                  siteContent.aboutPage.headerSubtitle ||
                  'We partner with esports organizations, creators, and modern companies to design clear brand systems, broadcast motion, 3D visuals, and production websites.'
                }
                label="About Header Subtitle"
                multiline
                onChange={(val) =>
                  updateSiteContent({
                    aboutPage: { ...siteContent.aboutPage, headerSubtitle: val },
                  })
                }
              />
            </p>
          </header>

          {/* Philosophy / Story */}
          <section className="py-20 md:py-28 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
            <div className="lg:col-span-4">
              <h2 className="text-subheading text-[#111214] dark:text-[#F5F5F7]">
                <EditableText
                  value={siteContent.aboutPage.storyTitle || 'How we work'}
                  label="Mission Title"
                  onChange={(val) =>
                    updateSiteContent({ aboutPage: { ...siteContent.aboutPage, storyTitle: val } })
                  }
                />
              </h2>
            </div>

            <div className="lg:col-span-8 max-w-3xl space-y-8">
              <div className="text-[16px] sm:text-[17px] leading-[1.7] text-[#52555E] dark:text-[#A1A1A6] whitespace-pre-wrap">
                <EditableText
                  value={siteContent.aboutPage.storyContent}
                  label="Mission Story"
                  multiline
                  onChange={(val) =>
                    updateSiteContent({
                      aboutPage: { ...siteContent.aboutPage, storyContent: val },
                    })
                  }
                />
              </div>

              {siteContent.aboutPage.visionContent && (
                <div className="pt-8 border-t border-black/[0.08] dark:border-white/[0.08] space-y-3">
                  <h3 className="text-[18px] font-display font-medium text-[#111214] dark:text-[#F5F5F7]">
                    <EditableText
                      value={siteContent.aboutPage.visionTitle || 'Our perspective'}
                      label="Core Vision Title"
                      onChange={(val) =>
                        updateSiteContent({
                          aboutPage: { ...siteContent.aboutPage, visionTitle: val },
                        })
                      }
                    />
                  </h3>
                  <p className="text-[16px] leading-[1.7] text-[#52555E] dark:text-[#A1A1A6]">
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
          </section>

          {/* Team */}
          {siteContent.sections.showTeamSection && (
            <section className="py-20 md:py-28 border-t border-black/[0.08] dark:border-white/[0.08] space-y-14">
              <div className="max-w-2xl space-y-3">
                <h2 className="text-section text-[#111214] dark:text-[#F5F5F7]">
                  <EditableText
                    value={siteContent.sections?.teamTitle || 'The people behind the work'}
                    label="Team Section Title"
                    onChange={(val) =>
                      updateSiteContent({
                        sections: { ...siteContent.sections, teamTitle: val },
                      })
                    }
                  />
                </h2>
                <p className="text-[16px] text-[#52555E] dark:text-[#A1A1A6]">
                  Designers, 3D artists, motion directors, and engineers working directly with every client.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
                {siteContent.team.map((member) => {
                  const validTwitter = isValidExternalUrl(member.twitter) ? member.twitter : '';
                  const validGithub = isValidExternalUrl(member.github) ? member.github : '';

                  return (
                    <article
                      key={member.id}
                      className="group flex flex-col justify-between gap-5 p-6 rounded-[12px] bg-white dark:bg-[#111214] border border-black/[0.07] dark:border-white/[0.07] hover:border-black/[0.15] dark:hover:border-white/[0.15] transition-colors"
                    >
                      <div className="space-y-5">
                        <div className="h-16 w-16 rounded-[10px] overflow-hidden bg-[#F2F3F5] dark:bg-[#171819] border border-black/[0.06] dark:border-white/[0.08] flex items-center justify-center shrink-0">
                          {member.avatarUrl ? (
                            <EditableImage
                              src={member.avatarUrl}
                              alt={member.name}
                              label={`${member.name} Avatar`}
                              onChange={(url) => updateTeamMember(member.id, { avatarUrl: url })}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <span className="font-display text-xl font-semibold text-[#52555E] dark:text-[#A1A1A6]">
                              {member.initial || member.name.charAt(0)}
                            </span>
                          )}
                        </div>

                        <div className="space-y-1">
                          <h3 className="text-[18px] font-display font-medium text-[#111214] dark:text-[#F5F5F7]">
                            <EditableText
                              value={member.name}
                              label="Team Member Name"
                              onChange={(val) => updateTeamMember(member.id, { name: val })}
                            />
                          </h3>
                          <p className="text-[14px] text-[#52555E] dark:text-[#A1A1A6]">
                            <EditableText
                              value={member.role}
                              label="Team Member Role"
                              onChange={(val) => updateTeamMember(member.id, { role: val })}
                            />
                          </p>
                        </div>

                        {member.bio && (
                          <p className="text-[14px] leading-relaxed text-[#52555E] dark:text-[#A1A1A6]">
                            <EditableText
                              value={member.bio}
                              label="Team Member Bio"
                              multiline
                              onChange={(val) => updateTeamMember(member.id, { bio: val })}
                            />
                          </p>
                        )}
                      </div>

                      {(validTwitter || validGithub) && (
                        <div className="pt-4 border-t border-black/[0.06] dark:border-white/[0.06] flex items-center gap-4 text-[13px]">
                          {validTwitter && (
                            <a
                              href={validTwitter}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors"
                            >
                              <span>X</span>
                              <ArrowUpRight size={13} />
                            </a>
                          )}
                          {validGithub && (
                            <a
                              href={validGithub}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors"
                            >
                              <span>GitHub</span>
                              <ArrowUpRight size={13} />
                            </a>
                          )}
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          )}

          {/* Closing CTA */}
          <section className="pt-20 pb-8 border-t border-black/[0.08] dark:border-white/[0.08] flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="max-w-xl space-y-3">
              <h2 className="text-section text-[#111214] dark:text-[#F5F5F7]">
                Let&apos;s build something together.
              </h2>
              <p className="text-[16px] text-[#52555E] dark:text-[#A1A1A6]">
                Have a project, rebrand, or broadcast package in mind? Reach out to start the conversation.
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
