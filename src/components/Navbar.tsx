'use client';

import React, { useEffect, useState, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { UserButton, useUser } from '@clerk/nextjs';
import {
  ShoppingBag,
  Moon,
  Sun,
  Menu,
  X,
  ChevronDown,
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
  const [studioMenuOpen, setStudioMenuOpen] = useState(false);
  const [isClockedIn, setIsClockedIn] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const studioMenuRef = useRef<HTMLDivElement | null>(null);

  const { cart, toggleCart } = useCart();
  const { hasAdminPrivileges, toggleAdminSidebar } = useAdmin();
  const { siteContent } = useSiteContent();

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

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (studioMenuRef.current && !studioMenuRef.current.contains(e.target as Node)) {
        setStudioMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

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

  const isActive = (path: string) =>
    path === '/' ? pathname === '/' : pathname === path || Boolean(pathname?.startsWith(`${path}/`));

  const studioActive =
    isActive('/about') || isActive('/partners') || isActive('/contact');

  const studioSubLinks = [
    { label: 'About', href: '/about', desc: 'People, philosophy, and approach' },
    { label: 'Partnerships', href: '/partners', desc: 'Affiliate and partner programs' },
    { label: 'Contact', href: '/contact', desc: 'General inquiries and support' },
  ];

  const showOverlay = scrolled || mobileMenuOpen;

  return (
    <header
      className={`sticky top-0 z-50 w-full transition-all duration-200 ${
        showOverlay
          ? 'bg-[#FAFAFB]/85 dark:bg-[#08090A]/80 backdrop-blur-md border-b border-black/[0.08] dark:border-white/[0.08]'
          : 'bg-[#FAFAFB]/0 dark:bg-[#08090A]/0 border-b border-transparent'
      }`}
    >
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-6 sm:px-10 lg:px-12 gap-6">
        {/* Left: Brand Logo & Wordmark */}
        <Link
          href="/"
          className="flex items-center gap-3 text-[#111214] dark:text-[#F5F5F7] group shrink-0"
        >
          <div className="h-8 w-8 rounded-lg overflow-hidden border border-black/[0.08] dark:border-white/[0.1] shrink-0">
            <img
              src={siteContent.branding.logoUrl || '/eternals-logo.jpg'}
              alt="Eternals Studio"
              className="w-full h-full object-cover"
            />
          </div>
          <span className="font-display font-semibold text-[15px] tracking-[-0.015em]">
            {siteContent.branding.siteName || 'Eternals Studio'}
          </span>
        </Link>

        {/* Center: Primary Navigation */}
        <nav aria-label="Primary" className="hidden lg:flex items-center gap-8">
          <Link
            href="/portfolio"
            className={`text-[14px] font-medium transition-colors duration-200 ${
              isActive('/portfolio')
                ? 'text-[#111214] dark:text-[#F5F5F7]'
                : 'text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Work
          </Link>

          <Link
            href="/services"
            className={`text-[14px] font-medium transition-colors duration-200 ${
              isActive('/services')
                ? 'text-[#111214] dark:text-[#F5F5F7]'
                : 'text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Services
          </Link>

          {/* Studio dropdown (About, Partnerships, Contact) */}
          <div
            ref={studioMenuRef}
            className="relative"
            onMouseEnter={() => setStudioMenuOpen(true)}
            onMouseLeave={() => setStudioMenuOpen(false)}
          >
            <button
              type="button"
              onClick={() => setStudioMenuOpen((prev) => !prev)}
              aria-expanded={studioMenuOpen}
              className={`inline-flex items-center gap-1 text-[14px] font-medium transition-colors duration-200 cursor-pointer py-2 ${
                studioActive
                  ? 'text-[#111214] dark:text-[#F5F5F7]'
                  : 'text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7]'
              }`}
            >
              <span>Studio</span>
              <ChevronDown
                size={14}
                className={`transition-transform duration-200 ${studioMenuOpen ? 'rotate-180' : ''}`}
              />
            </button>

            {studioMenuOpen && (
              <div className="absolute left-1/2 -translate-x-1/2 top-full pt-1 w-60 z-50">
                <div className="rounded-[10px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#111214] p-1.5 shadow-lg shadow-black/20">
                  {studioSubLinks.map((item) => (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setStudioMenuOpen(false)}
                      className={`block rounded-lg px-3 py-2.5 transition-colors duration-150 ${
                        isActive(item.href)
                          ? 'bg-black/[0.04] dark:bg-white/[0.06] text-[#111214] dark:text-[#F5F5F7]'
                          : 'text-[#111214] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.05]'
                      }`}
                    >
                      <div className="text-[14px] font-medium leading-snug">{item.label}</div>
                      <div className="text-[12px] text-[#52555E] dark:text-[#A1A1A6] mt-0.5">
                        {item.desc}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            )}
          </div>

          <Link
            href="/store"
            className={`text-[14px] font-medium transition-colors duration-200 ${
              isActive('/store')
                ? 'text-[#111214] dark:text-[#F5F5F7]'
                : 'text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7]'
            }`}
          >
            Store
          </Link>
        </nav>

        {/* Right: Account, Cart, Theme & Primary CTA */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Role-specific quick links for signed-in users */}
          {isSignedIn && isTeamOrAdmin && (
            <Link
              href="/team"
              className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors"
              title="Team Workspace"
            >
              {isClockedIn ? (
                <span className="h-2 w-2 rounded-full bg-[#00E5C3]" />
              ) : (
                <Users size={14} />
              )}
              <span>Team</span>
              {isClockedIn && <Clock size={12} className="text-[#00E5C3]" />}
            </Link>
          )}

          {isSignedIn && (
            <Link
              href="/client"
              className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors"
              title="Client Portal"
            >
              <Briefcase size={14} />
              <span>Portal</span>
            </Link>
          )}

          {hasAdminPrivileges && (
            <>
              <Link
                href="/admin"
                className="hidden xl:inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[13px] font-medium text-[#00B89C] dark:text-[#00E5C3] hover:opacity-80 transition-opacity"
              >
                <Shield size={14} />
                <span>Admin</span>
              </Link>
              <button
                type="button"
                onClick={toggleAdminSidebar}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-[#00B89C] dark:text-[#00E5C3] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
                aria-label="Quick Admin Drawer"
                title="Quick Admin Console"
              >
                <Shield size={16} />
              </button>
            </>
          )}

          {/* Theme Toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Toggle theme"
          >
            {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
          </button>

          {/* Shopping Cart */}
          <button
            type="button"
            onClick={toggleCart}
            className="relative flex h-9 w-9 items-center justify-center rounded-lg text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Shopping cart"
          >
            <ShoppingBag size={16} />
            {cart.length > 0 && (
              <span className="absolute top-1 right-1 flex h-4 min-w-4 px-1 items-center justify-center rounded-full bg-[#00E5C3] text-[10px] font-semibold text-[#08090A]">
                {cart.length}
              </span>
            )}
          </button>

          {/* Account */}
          {isSignedIn ? (
            <div className="flex items-center pl-0.5">
              <UserButton />
            </div>
          ) : (
            <Link
              href="/sign-in"
              className="hidden sm:inline-flex items-center px-2.5 py-1.5 text-[14px] font-medium text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors"
            >
              Account
            </Link>
          )}

          {/* Primary CTA: Solid turquoise with dark text */}
          <Link
            href="/contact?tab=request"
            className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#00E5C3] hover:bg-[#19EFD0] text-[#08090A] font-medium text-[14px] px-4 py-2 transition-colors duration-200"
          >
            Start a project
          </Link>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="flex lg:hidden h-9 w-9 items-center justify-center rounded-lg text-[#111214] dark:text-[#F5F5F7] hover:bg-black/[0.04] dark:hover:bg-white/[0.06] transition-colors cursor-pointer"
            aria-label="Toggle Menu"
          >
            {mobileMenuOpen ? <X size={18} /> : <Menu size={18} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Menu */}
      {mobileMenuOpen && (
        <nav
          aria-label="Mobile"
          className="lg:hidden border-t border-black/[0.08] dark:border-white/[0.08] bg-[#FAFAFB] dark:bg-[#08090A] px-6 py-6"
        >
          <ul className="flex flex-col gap-1">
            {[
              { label: 'Work', href: '/portfolio' },
              { label: 'Services', href: '/services' },
              { label: 'About', href: '/about' },
              { label: 'Store', href: '/store' },
              { label: 'Partnerships', href: '/partners' },
              { label: 'Contact', href: '/contact' },
            ].map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`block py-2.5 text-[16px] font-medium transition-colors ${
                    isActive(item.href)
                      ? 'text-[#00B89C] dark:text-[#00E5C3]'
                      : 'text-[#111214] dark:text-[#F5F5F7]'
                  }`}
                >
                  {item.label}
                </Link>
              </li>
            ))}
          </ul>

          <div className="mt-5 pt-5 border-t border-black/[0.08] dark:border-white/[0.08] flex flex-col gap-3">
            {isSignedIn ? (
              <div className="flex flex-wrap gap-4 text-[14px] font-medium text-[#52555E] dark:text-[#A1A1A6]">
                <Link href="/client" onClick={() => setMobileMenuOpen(false)}>
                  Client Portal
                </Link>
                {isTeamOrAdmin && (
                  <Link href="/team" onClick={() => setMobileMenuOpen(false)}>
                    Team Portal
                  </Link>
                )}
                {hasAdminPrivileges && (
                  <Link
                    href="/admin"
                    onClick={() => setMobileMenuOpen(false)}
                    className="text-[#00B89C] dark:text-[#00E5C3]"
                  >
                    Admin
                  </Link>
                )}
              </div>
            ) : (
              <Link
                href="/sign-in"
                onClick={() => setMobileMenuOpen(false)}
                className="text-[14px] font-medium text-[#52555E] dark:text-[#A1A1A6]"
              >
                Sign in to your account
              </Link>
            )}

            <Link
              href="/contact?tab=request"
              onClick={() => setMobileMenuOpen(false)}
              className="inline-flex items-center justify-center rounded-lg bg-[#00E5C3] text-[#08090A] font-medium text-[14px] px-4 py-2.5 text-center"
            >
              Start a project
            </Link>
          </div>
        </nav>
      )}
    </header>
  );
}
