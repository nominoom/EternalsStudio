'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton, useUser } from '@clerk/nextjs';
import {
  ShoppingCart,
  Moon,
  Sun,
  ChevronRight,
  Menu,
  X,
  Shield,
  Users,
  Briefcase,
  Clock,
} from 'lucide-react';
import { useCart } from '../context/CartContext';
import { useAdmin } from '../context/AdminContext';
import { useSiteContent } from '../context/SiteContentContext';

export default function Navbar() {
  const pathname = usePathname();
  const { user, isSignedIn } = useUser();
  const [theme, setTheme] = useState<'light' | 'dark'>('dark');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { cart, toggleCart } = useCart();
  const { hasAdminPrivileges, toggleAdminSidebar } = useAdmin();
  const { siteContent, cmsStore } = useSiteContent();

  useEffect(() => {
    const savedTheme = localStorage.getItem('eternals_theme_v2') as 'light' | 'dark' | null;
    const initialTheme = savedTheme || 'dark';

    setTheme(initialTheme);
    if (initialTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  }, []);

  // Listen for active team timesheet clock-in status in browser storage
  useEffect(() => {
    const syncClockState = () => {
      try {
        const activeSession = localStorage.getItem('eternals_active_timesheet');
        setIsClockedIn(Boolean(activeSession));
      } catch {
        setIsClockedIn(false);
      }
    };
    syncClockState();
    window.addEventListener('storage', syncClockState);
    window.addEventListener('eternals-timesheet-change', syncClockState);
    return () => {
      window.removeEventListener('storage', syncClockState);
      window.removeEventListener('eternals-timesheet-change', syncClockState);
    };
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 16);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const toggleTheme = () => {
    const nextTheme = theme === 'light' ? 'dark' : 'light';
    setTheme(nextTheme);
    localStorage.setItem('eternals_theme_v2', nextTheme);

    if (nextTheme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  const isTeamOrAdmin = hasAdminPrivileges || user?.publicMetadata?.role === 'team';

  const mainNav = cmsStore?.navigation?.main;
  const rawLinks: Array<{ name: string; path: string; badge?: string; external?: boolean }> =
    mainNav?.items?.length
      ? mainNav.items.map((item) => ({
          name: item.label,
          path: item.href,
          // Strip legacy "Hot" badge on Store tab
          badge:
            item.href === '/store' && item.badge?.toLowerCase() === 'hot'
              ? undefined
              : item.badge,
          external: item.isExternal,
        }))
      : [
          { name: 'Home', path: '/' },
          { name: 'Services', path: '/services' },
          { name: 'Portfolio', path: '/portfolio' },
          { name: 'Store', path: '/store' },
          { name: 'Partners', path: '/partners' },
          { name: 'About', path: '/about' },
          { name: 'Contact', path: '/contact' },
        ];

  // Guarantee Home button is present first and Loyalty/Partners is accessible
  const navLinks = [...rawLinks];
  if (!navLinks.some((l) => l.path === '/')) {
    navLinks.unshift({ name: 'Home', path: '/' });
  }
  if (!navLinks.some((l) => l.path === '/partners')) {
    const storeIdx = navLinks.findIndex((l) => l.path === '/store');
    if (storeIdx >= 0) {
      navLinks.splice(storeIdx + 1, 0, { name: 'Partners', path: '/partners' });
    } else {
      navLinks.push({ name: 'Partners', path: '/partners' });
    }
  }

  const isHomeHero = pathname === '/' && siteContent.hero.showHero;
  const showOverlay = scrolled || mobileMenuOpen;

  // Split site name so the second word ("STUDIO") gets the cyan accent like the reference
  const nameParts = (siteContent.branding.siteName || 'ETERNALS STUDIO').trim().split(/\s+/);
  const brandPrimary = nameParts[0] || 'ETERNALS';
  const brandAccent = nameParts.slice(1).join(' ');

  return (
    <>
      {siteContent.branding.showAnnouncementBar && !isHomeHero && (
        <div className="w-full bg-black border-b border-white/10 py-2 px-4 text-center text-[11px] font-mono tracking-wide text-slate-300 flex items-center justify-center gap-2.5">
          <span className="inline-block h-1.5 w-1.5 rounded-full bg-[#00FFDF] shadow-[0_0_8px_#00FFDF]" />
          <span>{siteContent.branding.announcementBarText}</span>
          {siteContent.branding.announcementBarLink && (
            <Link
              href={siteContent.branding.announcementBarLink}
              className="font-semibold text-[#00FFDF] hover:text-[#00E6C8] underline underline-offset-4 transition-colors"
            >
              Details &rarr;
            </Link>
          )}
        </div>
      )}

      <header
        className={`${
          isHomeHero ? 'fixed top-0 inset-x-0' : 'sticky top-0'
        } z-50 w-full transition-all duration-300 ${
          isHomeHero
            ? showOverlay
              ? 'bg-[#04070B]/80 backdrop-blur-xl border-b border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.45)]'
              : 'bg-transparent border-b border-transparent'
            : showOverlay
              ? 'bg-white/90 dark:bg-[#04070B]/85 backdrop-blur-xl border-b border-slate-200/70 dark:border-white/10 shadow-sm'
              : 'bg-white/60 dark:bg-transparent backdrop-blur-sm border-b border-transparent'
        }`}
      >
        <div className="mx-auto flex h-16 sm:h-18 max-w-[1440px] items-center justify-between px-6 sm:px-10 gap-6">
          {/* Left: Brand Logo + Divider + Navigation Links */}
          <div className="flex items-center gap-6 min-w-0">
            <Link
              href="/"
              className={`flex items-center gap-2.5 font-bold tracking-tight group shrink-0 ${
                isHomeHero ? 'text-white' : 'text-slate-900 dark:text-white'
              }`}
            >
              <div
                className={`h-7 w-7 rounded-md overflow-hidden border transition-all flex-shrink-0 ${
                  isHomeHero
                    ? 'border-white/15 group-hover:border-[#00FFDF]/60'
                    : 'border-slate-200 dark:border-white/15 group-hover:border-[#00FFDF]/60'
                }`}
              >
                <img
                  src={siteContent.branding.logoUrl || '/eternals-logo.jpg'}
                  alt="Eternals Studio Logo"
                  className="w-full h-full object-cover"
                />
              </div>
              <span className="font-mono font-bold tracking-[0.14em] uppercase text-xs sm:text-sm flex items-center gap-1.5">
                <span>{brandPrimary}</span>
                {brandAccent && (
                  <span className="text-[#00FFDF] font-semibold">{brandAccent}</span>
                )}
              </span>
            </Link>

            {/* Hairline vertical divider */}
            <span
              className={`hidden lg:block h-4 w-px ${
                isHomeHero ? 'bg-white/15' : 'bg-slate-300 dark:bg-white/15'
              }`}
              aria-hidden="true"
            />

            {/* Navigation Links (Desktop) */}
            <nav className="hidden lg:block">
              <ul className="flex items-center gap-5 xl:gap-6">
                {navLinks.map((link) => {
                  const isActive =
                    link.path === '/'
                      ? pathname === '/'
                      : pathname === link.path || pathname?.startsWith(`${link.path}/`);
                  return (
                    <li key={link.path}>
                      <Link
                        href={link.path}
                        className={`relative py-2 text-[11px] font-mono uppercase tracking-[0.14em] transition-colors duration-200 inline-flex items-center gap-1.5 ${
                          isHomeHero
                            ? isActive
                              ? 'text-white font-semibold'
                              : 'text-slate-400 hover:text-white'
                            : isActive
                              ? 'text-slate-950 dark:text-white font-semibold'
                              : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                        }`}
                      >
                        <span>{link.name}</span>
                        {link.badge && (
                          <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-[#00FFDF]/15 text-[#00FFDF] border border-[#00FFDF]/30">
                            {link.badge}
                          </span>
                        )}
                        {isActive && (
                          <span className="absolute inset-x-0 -bottom-0.5 h-[2px] bg-[#00FFDF] shadow-[0_0_8px_#00FFDF]" />
                        )}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </div>

          {/* Top-Right Action Controls */}
          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            {/* Team Portal in Top Right (visible to Team & Admin roles) */}
            {isSignedIn && isTeamOrAdmin && (
              <Link
                href="/team"
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-mono uppercase tracking-[0.1em] font-semibold border transition-all ${
                  pathname === '/team'
                    ? 'bg-[#00FFDF]/15 text-[#00FFDF] border-[#00FFDF]/40'
                    : isHomeHero
                      ? 'bg-white/[0.04] text-slate-200 border-white/15 hover:border-[#00FFDF]/40'
                      : 'bg-slate-100/80 dark:bg-white/[0.04] text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-white/15 hover:border-[#00FFDF]/40'
                }`}
                title="Open Team Workspace & Timesheets"
              >
                {isClockedIn ? (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                ) : (
                  <Users size={13} className="text-[#00FFDF]" />
                )}
                <span>Team</span>
                {isClockedIn && <Clock size={11} className="text-emerald-400" />}
              </Link>
            )}

            {/* Client Portal quick link for signed-in users */}
            {isSignedIn && (
              <Link
                href="/client"
                className={`hidden md:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-mono uppercase tracking-[0.1em] font-semibold border transition-all ${
                  pathname === '/client'
                    ? 'bg-[#00FFDF]/15 text-[#00FFDF] border-[#00FFDF]/40'
                    : isHomeHero
                      ? 'bg-transparent text-slate-300 border-white/15 hover:text-white hover:border-white/30'
                      : 'bg-transparent text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/5'
                }`}
                title="Open Client Portal"
              >
                <Briefcase size={13} />
                <span>Portal</span>
              </Link>
            )}

            {/* Admin Quick Console & Dashboard */}
            {hasAdminPrivileges && (
              <>
                <Link
                  href="/admin"
                  className={`hidden xl:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-[11px] font-mono uppercase tracking-[0.1em] font-semibold border transition-all ${
                    pathname?.startsWith('/admin')
                      ? 'bg-[#00FFDF] text-black border-[#00FFDF]'
                      : 'border-[#00FFDF]/30 bg-[#00FFDF]/10 text-[#00FFDF] hover:bg-[#00FFDF]/20'
                  }`}
                >
                  <Shield size={13} />
                  <span>Admin</span>
                </Link>
                <button
                  onClick={toggleAdminSidebar}
                  className="flex h-8 w-8 items-center justify-center rounded-md border border-[#00FFDF]/25 bg-[#00FFDF]/5 text-[#00FFDF] hover:bg-[#00FFDF]/15 transition-all cursor-pointer"
                  aria-label="Quick Admin Drawer"
                  title="Quick Add & Edit Console"
                >
                  <Shield size={15} />
                </button>
              </>
            )}

            {/* Theme Toggler */}
            <button
              onClick={toggleTheme}
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors cursor-pointer ${
                isHomeHero
                  ? 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
            </button>

            {/* Cart Button */}
            <button
              onClick={toggleCart}
              className={`flex h-8 w-8 items-center justify-center rounded-md transition-colors relative cursor-pointer ${
                isHomeHero
                  ? 'text-slate-400 hover:text-white hover:bg-white/[0.06]'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/[0.06]'
              }`}
              aria-label="Cart"
            >
              <ShoppingCart size={15} />
              {cart.length > 0 && (
                <span className="absolute -top-0.5 -right-0.5 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-[#00FFDF] text-[10px] font-bold text-black shadow-sm">
                  {cart.length}
                </span>
              )}
            </button>

            {/* User Auth Buttons */}
            {isSignedIn ? (
              <div className="flex items-center pl-1">
                <UserButton />
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-3 pl-1">
                <Link
                  href="/sign-in"
                  className={`text-[11px] font-mono uppercase tracking-[0.14em] transition-colors px-2 py-1.5 ${
                    isHomeHero
                      ? 'text-slate-300 hover:text-white'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  Sign In
                </Link>
                <Link
                  href="/contact"
                  className={`group inline-flex items-center gap-2 rounded-md border px-4 py-2 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] transition-all active:scale-[0.98] ${
                    isHomeHero
                      ? 'border-[#00FFDF]/45 bg-[#00FFDF]/10 hover:bg-[#00FFDF]/20 hover:border-[#00FFDF]/80 text-white'
                      : 'border-slate-900 dark:border-[#00FFDF]/45 bg-slate-950 dark:bg-[#00FFDF]/10 hover:bg-slate-800 dark:hover:bg-[#00FFDF]/20 text-white'
                  }`}
                >
                  <span>Start Project</span>
                  <ChevronRight
                    size={13}
                    className="text-[#00FFDF] transition-transform group-hover:translate-x-0.5"
                  />
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className={`flex lg:hidden h-9 w-9 items-center justify-center rounded-md border transition-colors ${
                isHomeHero
                  ? 'border-white/15 text-slate-300 hover:text-white'
                  : 'border-slate-200/80 dark:border-white/15 text-slate-600 dark:text-slate-300'
              }`}
              aria-label="Toggle Menu"
            >
              {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Menu */}
        {mobileMenuOpen && (
          <nav className="lg:hidden border-t border-slate-200/60 dark:border-slate-800/80 bg-white/98 dark:bg-[#060911]/98 backdrop-blur-xl px-6 py-5">
            <ul className="flex flex-col gap-3">
              {navLinks.map((link) => (
                <li key={link.path}>
                  <Link
                    href={link.path}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`block text-sm font-semibold py-1 transition-colors ${
                      pathname === link.path
                        ? 'text-teal-600 dark:text-teal-400'
                        : 'text-slate-700 dark:text-slate-300 hover:text-teal-500'
                    }`}
                  >
                    {link.name}
                  </Link>
                </li>
              ))}
              <li className="pt-2 border-t border-slate-200/60 dark:border-slate-800 flex flex-col gap-2.5">
                {isSignedIn ? (
                  <>
                    <Link
                      href="/client"
                      onClick={() => setMobileMenuOpen(false)}
                      className="inline-flex items-center gap-2 text-sm font-semibold text-slate-800 dark:text-slate-200"
                    >
                      <Briefcase size={15} className="text-teal-500" />
                      <span>Client Portal</span>
                    </Link>
                    {isTeamOrAdmin && (
                      <Link
                        href="/team"
                        onClick={() => setMobileMenuOpen(false)}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-teal-600 dark:text-teal-400"
                      >
                        <Users size={15} />
                        <span>Team Portal</span>
                      </Link>
                    )}
                    {hasAdminPrivileges && (
                      <Link
                        href="/admin"
                        onClick={() => setMobileMenuOpen(false)}
                        className="inline-flex items-center gap-2 text-sm font-semibold text-teal-600 dark:text-teal-400"
                      >
                        <Shield size={15} />
                        <span>Admin Dashboard</span>
                      </Link>
                    )}
                  </>
                ) : (
                  <div className="flex items-center gap-3 pt-1">
                    <Link
                      href="/sign-in"
                      onClick={() => setMobileMenuOpen(false)}
                      className="text-sm font-semibold text-slate-700 dark:text-slate-300"
                    >
                      Sign In
                    </Link>
                    <Link
                      href="/sign-up"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-3.5 py-1.5 rounded-lg bg-teal-500 text-slate-950 text-xs font-bold"
                    >
                      Create Account
                    </Link>
                  </div>
                )}
              </li>
            </ul>
          </nav>
        )}
      </header>
    </>
  );
}
