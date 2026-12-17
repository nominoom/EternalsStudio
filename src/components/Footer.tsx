'use client';

import React from 'react';
import Link from 'next/link';
import { Mail, Phone, Clock, Briefcase, LifeBuoy } from 'lucide-react';
import { useSiteContent } from '../context/SiteContentContext';

export default function Footer() {
  const { siteContent, cmsStore } = useSiteContent();

  const footerData = cmsStore?.footer || {
    siteName: siteContent.branding.siteName,
    logoUrl: siteContent.branding.logoUrl || '/eternals-logo.jpg',
    description: siteContent.footer.description || siteContent.branding.logoSubtitle,
    copyrightText: siteContent.footer.copyrightText,
    columns: [
      {
        id: 'fc-1',
        title: 'Studio',
        links: [
          { id: 'fcl-0', label: 'Home', href: '/' },
          { id: 'fcl-1', label: 'Services', href: '/services' },
          { id: 'fcl-2', label: 'Portfolio', href: '/portfolio' },
          { id: 'fcl-3', label: 'Digital Store', href: '/store' },
          { id: 'fcl-4', label: 'Client Portal', href: '/client' },
        ],
      },
      {
        id: 'fc-2',
        title: 'Company',
        links: [
          { id: 'fcl-6', label: 'About Us', href: '/about' },
          { id: 'fcl-9', label: 'Loyalty & Partner Program', href: '/partners' },
          { id: 'fcl-10', label: 'Contact & Project Briefs', href: '/contact' },
        ],
      },
    ],
    socialLinks: {
      twitter: 'https://x.com/EternalsVisual',
      github: siteContent.footer.githubUrl,
      discord: siteContent.footer.discordUrl,
    },
  };

  const rawTwitter = footerData.socialLinks?.twitter || siteContent.footer.twitterUrl;
  const xUrl =
    !rawTwitter ||
    rawTwitter === 'https://twitter.com' ||
    rawTwitter === 'https://twitter.com/eternals'
      ? 'https://x.com/EternalsVisual'
      : rawTwitter;

  const supportEmail = siteContent.contactPage.supportEmail || 'Support@eternals.studio';
  const businessEmail =
    siteContent.contactPage.businessEmail ||
    siteContent.contactPage.email ||
    'Eternalsanctuarygg@gmail.com';

  // Filter out Team Portal (/team) from footer columns & ensure Loyalty/Partner Program is visible
  const sanitizedColumns = (footerData.columns || []).slice(0, 2).map((col, idx) => {
    const filteredLinks = (col.links || []).filter(
      (link) =>
        link.href !== '/team' &&
        link.label.toLowerCase() !== 'team portal'
    );
    if (
      idx === 1 &&
      !filteredLinks.some((link) => link.href === '/partners')
    ) {
      filteredLinks.push({
        id: 'fcl-partners-auto',
        label: 'Loyalty & Partner Program',
        href: '/partners',
      });
    }
    return {
      ...col,
      links: filteredLinks,
    };
  });

  return (
    <footer className="w-full border-t border-slate-200/70 dark:border-white/10 bg-white dark:bg-[#050608] text-slate-600 dark:text-slate-400 py-14 transition-colors duration-200">
      <div className="mx-auto max-w-7xl px-6 sm:px-8 grid grid-cols-1 md:grid-cols-12 gap-10">
        {/* Column 1: Brand Info (4 cols) */}
        <div className="md:col-span-4 flex flex-col gap-4">
          <Link
            href="/"
            className="flex items-center gap-2.5 font-bold text-lg text-slate-900 dark:text-slate-50 w-fit"
          >
            <div className="h-8 w-8 rounded-lg overflow-hidden border border-slate-200 dark:border-slate-800 flex-shrink-0">
              <img
                src={footerData.logoUrl || siteContent.branding.logoUrl || '/eternals-logo.jpg'}
                alt="Eternals Studio Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <span>{footerData.siteName || siteContent.branding.siteName}</span>
          </Link>
          <p className="text-sm leading-relaxed text-slate-500 dark:text-slate-400 max-w-sm">
            {footerData.description || siteContent.branding.logoSubtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3 mt-1">
            <a
              href={xUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-[#0A0C11] hover:border-[#00FFDF]/50 hover:text-[#00FFDF] text-xs font-mono font-semibold transition-all"
            >
              <span className="font-black text-slate-900 dark:text-white">X</span>
              <span>@EternalsVisual</span>
            </a>
            {footerData.socialLinks?.discord && (
              <a
                href={footerData.socialLinks.discord}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 hover:border-teal-500/40 hover:text-teal-500 text-xs font-semibold transition-all"
              >
                <span>Discord</span>
              </a>
            )}
            {footerData.socialLinks?.github && (
              <a
                href={footerData.socialLinks.github}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/70 hover:border-teal-500/40 hover:text-teal-500 text-xs font-semibold transition-all"
              >
                <span>GitHub</span>
              </a>
            )}
          </div>
        </div>

        {/* Columns 2 & 3: Navigation & Company (4 cols) */}
        <div className="md:col-span-4 grid grid-cols-2 gap-6">
          {sanitizedColumns.map((col) => (
            <div key={col.id} className="flex flex-col gap-3.5">
              <h3 className="font-mono font-semibold text-[11px] text-slate-900 dark:text-slate-200 uppercase tracking-[0.16em]">
                {col.title}
              </h3>
              <ul className="flex flex-col gap-2.5 text-sm">
                {col.links?.map((link) => (
                  <li key={link.id}>
                    <Link
                      href={link.href}
                      className="hover:text-teal-600 dark:hover:text-teal-400 transition-colors"
                    >
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        {/* Column 4: Support vs Business Contact Details (4 cols) */}
        <div className="md:col-span-4 flex flex-col gap-3.5">
          <h3 className="font-mono font-semibold text-[11px] text-slate-900 dark:text-slate-200 uppercase tracking-[0.16em]">
            Support &amp; Business Desk
          </h3>
          <ul className="flex flex-col gap-3 text-sm">
            <li className="flex items-start gap-2.5">
              <LifeBuoy size={16} className="text-teal-500 mt-0.5 shrink-0" />
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Customer Support
                </span>
                <a
                  href={`mailto:${supportEmail}`}
                  className="font-semibold text-slate-800 dark:text-slate-200 hover:text-teal-500 transition-colors"
                >
                  {supportEmail}
                </a>
              </div>
            </li>
            <li className="flex items-start gap-2.5">
              <Briefcase size={16} className="text-indigo-400 mt-0.5 shrink-0" />
              <div className="flex flex-col">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Business, Quotes &amp; Partnerships
                </span>
                <a
                  href={`mailto:${businessEmail}`}
                  className="font-semibold text-slate-800 dark:text-slate-200 hover:text-teal-500 transition-colors break-all"
                >
                  {businessEmail}
                </a>
              </div>
            </li>
            <li className="flex items-center gap-2.5 pt-0.5">
              <Phone size={15} className="text-teal-500 shrink-0" />
              <a
                href={`tel:${siteContent.contactPage.phone}`}
                className="hover:text-teal-500 transition-colors text-xs font-medium"
              >
                {siteContent.contactPage.phone}
              </a>
            </li>
            <li className="flex items-center gap-2.5">
              <Clock size={15} className="text-teal-500 shrink-0" />
              <span className="text-xs">{siteContent.contactPage.responseTimeText || '24 ~ 48 Hours SLA'}</span>
            </li>
          </ul>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-6 sm:px-8 mt-12 pt-6 border-t border-slate-200/60 dark:border-slate-800/60 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-400 dark:text-slate-500">
        <p>{footerData.copyrightText || siteContent.footer.copyrightText}</p>
        <div className="flex items-center gap-6">
          <Link href="/partners" className="hover:text-teal-500 transition-colors">
            Partner Program
          </Link>
          <Link href="/privacy-policy" className="hover:text-teal-500 transition-colors">
            Privacy Policy
          </Link>
          <Link href="/terms-of-service" className="hover:text-teal-500 transition-colors">
            Terms of Service
          </Link>
        </div>
      </div>
    </footer>
  );
}
