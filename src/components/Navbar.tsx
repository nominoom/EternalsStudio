'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton, useUser } from '@clerk/nextjs';
import {
  ShoppingCart,
  Moon,
  Sun,
  ArrowRight,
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

  return (
    <>
      {siteContent.branding.showAnnouncementBar && (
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

      <header className="sticky top-0 z-50 w-full border-b border-slate-200/70 bg-white/90 backdrop-blur-xl dark:border-white/10 dark:bg-black/85 transition-colors duration-200">
        <div className="mx-auto flex h-18 max-w-7xl items-center justify-between px-5 sm:px-8 gap-4">
          {/* Brand Logo */}
          <Link
            href="/"
            className="flex items-center gap-3 font-bold text-lg tracking-tight text-slate-900 dark:text-white group shrink-0"
          >
            <div className="h-9 w-9 rounded-lg overflow-hidden border border-slate-200 dark:border-white/15 group-hover:border-[#00FFDF]/60 shadow-sm transition-all flex-shrink-0">
              <img
                src={siteContent.branding.logoUrl || '/eternals-logo.jpg'}
                alt="Eternals Studio Logo"
                className="w-full h-full object-cover"
              />
            </div>
            <div className="flex flex-col">
              <span className="font-dot-matrix leading-none tracking-[0.08em] uppercase text-base sm:text-lg dark:glow-text-primary">
                {siteContent.branding.siteName}
              </span>
              <span className="text-[10px] font-mono uppercase tracking-[0.24em] text-slate-500 dark:text-[#00FFDF] mt-1">
                STUDIO // VISUALS
              </span>
            </div>
          </Link>

          {/* Navigation Links (Desktop) */}
          <nav className="hidden lg:block">
            <ul className="flex items-center gap-1">
              {navLinks.map((link) => {
                const isActive =
                  link.path === '/'
                    ? pathname === '/'
                    : pathname === link.path || pathname?.startsWith(`${link.path}/`);
                return (
                  <li key={link.path}>
                    <Link
                      href={link.path}
                      className={`px-3 py-1.5 rounded-lg text-xs font-mono uppercase tracking-[0.1em] transition-all duration-150 inline-flex items-center gap-1.5 ${
                        isActive
                          ? 'text-slate-950 dark:text-[#00FFDF] bg-slate-100 dark:bg-[#00FFDF]/10 border border-transparent dark:border-[#00FFDF]/25 font-semibold'
                          : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100/60 dark:hover:bg-white/5'
                      }`}
                    >
                      <span>{link.name}</span>
                      {link.badge && (
                        <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded-full bg-teal-500/15 text-teal-600 dark:text-teal-400 border border-teal-500/30">
                          {link.badge}
                        </span>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          {/* Top-Right Action Controls */}
          <div className="flex items-center gap-2 sm:gap-2.5">
            {/* Team Portal in Top Right (visible to Team & Admin roles) */}
            {isSignedIn && isTeamOrAdmin && (
              <Link
                href="/team"
                className={`hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  pathname === '/team'
                    ? 'bg-teal-500/15 text-teal-600 dark:text-teal-300 border-teal-500/40'
                    : 'bg-slate-100/80 dark:bg-slate-900/90 text-slate-700 dark:text-slate-200 border-slate-200/80 dark:border-slate-800 hover:border-teal-500/40'
                }`}
                title="Open Team Workspace & Timesheets"
              >
                {isClockedIn ? (
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
                  </span>
                ) : (
                  <Users size={13} className="text-teal-500" />
                )}
                <span>Team Portal</span>
                {isClockedIn && <Clock size={11} className="text-emerald-400" />}
              </Link>
            )}

            {/* Client Portal quick link for signed-in users */}
            {isSignedIn && (
              <Link
                href="/client"
                className={`hidden md:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                  pathname === '/client'
                    ? 'bg-slate-900 text-white dark:bg-white dark:text-slate-950 border-transparent'
                    : 'bg-transparent text-slate-600 dark:text-slate-300 border-slate-200/80 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900'
                }`}
                title="Open Client Portal"
              >
                <Briefcase size={13} />
                <span>Client Portal</span>
              </Link>
            )}

            {/* Admin Quick Console & Dashboard */}
            {hasAdminPrivileges && (
              <>
                <Link
                  href="/admin"
                  className={`hidden xl:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold border transition-all ${
                    pathname?.startsWith('/admin')
                      ? 'bg-teal-600 text-white border-teal-500'
                      : 'border-teal-500/30 bg-teal-500/10 text-teal-600 dark:text-teal-400 hover:bg-teal-500/15'
                  }`}
                >
                  <Shield size={13} />
                  <span>Admin</span>
                </Link>
                <button
                  onClick={toggleAdminSidebar}
                  className="flex h-9 w-9 items-center justify-center rounded-xl border border-teal-500/25 bg-teal-500/5 text-teal-600 dark:text-teal-400 hover:bg-teal-500/15 transition-all cursor-pointer"
                  aria-label="Quick Admin Drawer"
                  title="Quick Add & Edit Console"
                >
                  <Shield size={16} />
                </button>
              </>
            )}

            {/* Theme Toggler */}
            <button
              onClick={toggleTheme}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-800 bg-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-all cursor-pointer"
              aria-label="Toggle theme"
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>

            {/* Cart Button */}
            <button
              onClick={toggleCart}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-800 bg-transparent text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900 transition-all relative cursor-pointer"
              aria-label="Cart"
            >
              <ShoppingCart size={16} />
              {cart.length > 0 && (
                <span className="absolute -top-1 -right-1 flex h-4.5 min-w-4.5 px-1 items-center justify-center rounded-full bg-teal-500 text-[10px] font-bold text-slate-950 shadow-sm">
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
              <div className="hidden sm:flex items-center gap-2.5 pl-1">
                <Link
                  href="/sign-in"
                  className="text-xs font-semibold text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white transition-colors px-2 py-1.5"
                >
                  Sign In
                </Link>
                <Link
                  href="/contact"
                  className="flex items-center gap-1.5 rounded-lg bg-slate-950 dark:bg-[#00FFDF] hover:bg-slate-800 dark:hover:bg-[#00E6C8] text-white dark:text-black font-bold text-xs uppercase tracking-wider px-4 py-2 shadow-sm transition-all active:scale-95"
                >
                  <span>Start Project</span>
                  <ArrowRight size={13} />
                </Link>
              </div>
            )}

            {/* Mobile Menu Button */}
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="flex lg:hidden h-9 w-9 items-center justify-center rounded-xl border border-slate-200/80 dark:border-slate-800 bg-transparent text-slate-600 dark:text-slate-400"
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
