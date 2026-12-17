'use client';

import React from 'react';
import Link from 'next/link';
import { useSiteContent } from '../context/SiteContentContext';

export default function Footer() {
  const { siteContent, cmsStore } = useSiteContent();

  const footerData = cmsStore?.footer;

  const rawTwitter = footerData?.socialLinks?.twitter || siteContent.footer.twitterUrl;
  const xUrl =
    !rawTwitter ||
    rawTwitter === 'https://twitter.com' ||
    rawTwitter === 'https://twitter.com/eternals'
      ? 'https://x.com/EternalsVisual'
      : rawTwitter;

  const rawDiscord = footerData?.socialLinks?.discord || siteContent.footer.discordUrl;
  const discordUrl =
    rawDiscord && rawDiscord !== 'https://discord.gg' ? rawDiscord : '';

  const rawGithub = footerData?.socialLinks?.github || siteContent.footer.githubUrl;
  const githubUrl =
    rawGithub && rawGithub !== 'https://github.com' && rawGithub !== 'https://github.com/'
      ? rawGithub
      : '';

  const supportEmail = siteContent.contactPage.supportEmail || 'Support@eternals.studio';
  const businessEmail =
    siteContent.contactPage.businessEmail ||
    siteContent.contactPage.email ||
    'Eternalsanctuarygg@gmail.com';

  return (
    <footer className="w-full border-t border-black/[0.08] dark:border-white/[0.08] bg-[#F2F3F5] dark:bg-[#08090A] text-[#52555E] dark:text-[#A1A1A6] transition-colors duration-200">
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-12 py-16 md:py-20">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 lg:gap-16">
          {/* Brand Summary */}
          <div className="md:col-span-5 flex flex-col gap-5">
            <Link
              href="/"
              className="flex items-center gap-3 text-[#111214] dark:text-[#F5F5F7] w-fit"
            >
              <div className="h-8 w-8 rounded-lg overflow-hidden border border-black/[0.08] dark:border-white/[0.1] shrink-0">
                <img
                  src={footerData?.logoUrl || siteContent.branding.logoUrl || '/eternals-logo.jpg'}
                  alt="Eternals Studio"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="font-display font-semibold text-[15px] tracking-[-0.015em]">
                {footerData?.siteName || siteContent.branding.siteName || 'Eternals Studio'}
              </span>
            </Link>

            <p className="text-[14px] leading-relaxed max-w-sm">
              {footerData?.description ||
                siteContent.footer.description ||
                'Brand identity, motion graphics, 3D visuals, and web development for teams, creators, and modern companies.'}
            </p>

            <div className="flex flex-wrap items-center gap-5 pt-1 text-[14px]">
              <a
                href={xUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#111214] dark:text-[#F5F5F7] hover:text-[#00B89C] dark:hover:text-[#00E5C3] transition-colors"
              >
                X / Twitter
              </a>
              {discordUrl && (
                <a
                  href={discordUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#111214] dark:text-[#F5F5F7] hover:text-[#00B89C] dark:hover:text-[#00E5C3] transition-colors"
                >
                  Discord
                </a>
              )}
              {githubUrl && (
                <a
                  href={githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#111214] dark:text-[#F5F5F7] hover:text-[#00B89C] dark:hover:text-[#00E5C3] transition-colors"
                >
                  GitHub
                </a>
              )}
            </div>
          </div>

          {/* Navigation Columns */}
          <div className="md:col-span-3 grid grid-cols-2 gap-8">
            <div className="flex flex-col gap-3">
              <h3 className="text-[13px] font-medium text-[#111214] dark:text-[#F5F5F7]">
                Studio
              </h3>
              <ul className="flex flex-col gap-2.5 text-[14px]">
                <li>
                  <Link href="/portfolio" className="hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors">
                    Work
                  </Link>
                </li>
                <li>
                  <Link href="/services" className="hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors">
                    Services
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors">
                    About
                  </Link>
                </li>
                <li>
                  <Link href="/store" className="hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors">
                    Store
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-[13px] font-medium text-[#111214] dark:text-[#F5F5F7]">
                Connect
              </h3>
              <ul className="flex flex-col gap-2.5 text-[14px]">
                <li>
                  <Link href="/contact?tab=request" className="hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors">
                    Start a project
                  </Link>
                </li>
                <li>
                  <Link href="/partners" className="hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors">
                    Partnerships
                  </Link>
                </li>
                <li>
                  <Link href="/client" className="hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors">
                    Client Portal
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          {/* Direct Contact */}
          <div className="md:col-span-4 flex flex-col gap-3">
            <h3 className="text-[13px] font-medium text-[#111214] dark:text-[#F5F5F7]">
              Inquiries
            </h3>
            <div className="flex flex-col gap-3 text-[14px]">
              <div>
                <div className="text-[12px] text-[#52555E] dark:text-[#A1A1A6]">
                  Projects &amp; business
                </div>
                <a
                  href={`mailto:${businessEmail}`}
                  className="text-[#111214] dark:text-[#F5F5F7] hover:text-[#00B89C] dark:hover:text-[#00E5C3] transition-colors break-all"
                >
                  {businessEmail}
                </a>
              </div>
              <div>
                <div className="text-[12px] text-[#52555E] dark:text-[#A1A1A6]">
                  Client support
                </div>
                <a
                  href={`mailto:${supportEmail}`}
                  className="text-[#111214] dark:text-[#F5F5F7] hover:text-[#00B89C] dark:hover:text-[#00E5C3] transition-colors"
                >
                  {supportEmail}
                </a>
              </div>
              {siteContent.contactPage.phone && (
                <div>
                  <a
                    href={`tel:${siteContent.contactPage.phone}`}
                    className="hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors"
                  >
                    {siteContent.contactPage.phone}
                  </a>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="mt-16 pt-6 border-t border-black/[0.08] dark:border-white/[0.08] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-[13px]">
          <p>{footerData?.copyrightText || siteContent.footer.copyrightText}</p>
          <div className="flex items-center gap-6">
            <Link
              href="/privacy-policy"
              className="hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms-of-service"
              className="hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors"
            >
              Terms of Service
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
