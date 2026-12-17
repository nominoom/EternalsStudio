'use client';

import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import EditableText from '../../components/EditableText';
import EditableImage from '../../components/EditableImage';
import MediaRenderer, { isAnimatedMediaUrl } from '../../components/MediaRenderer';
import PortfolioSvgCover from '../../components/PortfolioSvgCover';
import PortfolioEditorModal from '../../components/PortfolioEditorModal';
import {
  PortfolioProject,
  STATIC_PORTFOLIO_PROJECTS,
  slugifyPortfolioId,
} from '../../lib/portfolioCatalog';
import { useAdmin } from '../../context/AdminContext';
import { useSiteContent } from '../../context/SiteContentContext';
import { ArrowRight, Trash2, Edit3, Plus, Film, ArrowUpRight } from 'lucide-react';

export default function PortfolioPage() {
  const { hasAdminPrivileges, isAdminMode, catalogVersion, triggerCatalogRefresh } = useAdmin();
  const { siteContent, updateSiteContent } = useSiteContent();

  const [filter, setFilter] = useState<string>('all');
  const [projects, setProjects] = useState<PortfolioProject[]>(STATIC_PORTFOLIO_PROJECTS);
  const [loading, setLoading] = useState<boolean>(true);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);

  const categories = [
    { value: 'all', label: 'All Work' },
    { value: 'branding', label: 'Branding' },
    { value: 'esports', label: 'Esports' },
    { value: 'sports', label: 'Sports' },
    { value: '3d', label: '3D & Spatial' },
    { value: 'illustration', label: 'Illustration' },
    { value: 'design', label: 'Design Systems' },
  ];

  const loadPortfolio = useCallback(async () => {
    try {
      const res = await fetch('/api/portfolio', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.projects)) {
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
        setProjects(merged.filter((p) => !deletedLocal.includes(p.id)));
      }
    } catch {
      setProjects(STATIC_PORTFOLIO_PROJECTS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPortfolio();
  }, [loadPortfolio, catalogVersion]);

  const handleDelete = async (project: PortfolioProject, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!confirm(`Remove "${project.title}" from the portfolio?`)) return;

    setProjects((prev) => prev.filter((p) => p.id !== project.id));

    try {
      const deleted = JSON.parse(localStorage.getItem('deletedPortfolioIds') || '[]');
      if (!deleted.includes(project.id)) {
        localStorage.setItem('deletedPortfolioIds', JSON.stringify([...deleted, project.id]));
      }
    } catch {}

    try {
      await fetch(`/api/admin/portfolio?id=${encodeURIComponent(project.id)}`, {
        method: 'DELETE',
      });
    } catch {}

    triggerCatalogRefresh();
  };

  const handleOpenEdit = (project: PortfolioProject, e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setEditingProject(project);
    setEditorOpen(true);
  };

  const filteredProjects =
    filter === 'all' ? projects : projects.filter((p) => p.category === filter);

  const showAdminTools = hasAdminPrivileges;
  const bottomBannerSrc =
    siteContent.branding.portfolioBannerImageUrl ||
    siteContent.branding.logoUrl ||
    '/eternals-logo.jpg';

  return (
    <>
      <Navbar />

      <main className="flex-1 relative overflow-hidden bg-transparent text-slate-900 dark:text-slate-50 py-14 px-6 sm:px-8">
        {/* Header */}
        <section className="mx-auto max-w-7xl relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 mb-10 border-b border-slate-200/70 dark:border-white/10">
          <div className="space-y-3 max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-slate-700 dark:text-[#00FFDF] font-semibold">
              // Selected Archive &amp; Case Studies
            </span>
            <h1 className="font-dot-matrix text-4xl sm:text-5xl uppercase tracking-tight text-slate-900 dark:text-white dark:glow-text-primary">
              Studio Portfolio
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Brand identities, broadcast motion graphics, 3D lookdev, and production web engineering. Select any project to read the full case study.
            </p>
          </div>

          {showAdminTools && (
            <button
              onClick={() => {
                setEditingProject(null);
                setEditorOpen(true);
              }}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] text-black font-bold font-mono uppercase tracking-[0.08em] text-xs shadow-sm transition-all cursor-pointer self-start md:self-auto"
            >
              <Plus size={15} />
              <span>Add Case Study</span>
            </button>
          )}
        </section>

        {/* Filter Bar */}
        <section className="mx-auto max-w-7xl relative z-10 mb-10 flex flex-wrap items-center gap-2">
          {categories.map((cat) => (
            <button
              key={cat.value}
              onClick={() => setFilter(cat.value)}
              className={`px-3.5 py-2 rounded-lg text-[11px] font-mono uppercase tracking-[0.1em] font-semibold transition-all cursor-pointer ${
                filter === cat.value
                  ? 'bg-slate-900 text-white dark:bg-[#00FFDF] dark:text-black shadow-sm'
                  : 'bg-white dark:bg-[#0A0C11] border border-slate-200/80 dark:border-white/10 text-slate-600 dark:text-slate-400 hover:border-slate-300 dark:hover:border-[#00FFDF]/40'
              }`}
            >
              {cat.label}
            </button>
          ))}
        </section>

        {/* Projects Grid — Links directly to Full Page /portfolio/[id] */}
        {loading ? (
          <div className="mx-auto max-w-7xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 mb-20">
            {[...Array(6)].map((_, idx) => (
              <div
                key={idx}
                className="h-80 rounded-2xl bg-slate-200/50 dark:bg-slate-900/60 animate-pulse border border-slate-200/40 dark:border-slate-800/50"
              />
            ))}
          </div>
        ) : (
          <section className="mx-auto max-w-7xl relative z-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-7 mb-20">
            {filteredProjects.map((proj) => {
              const primaryMedia =
                proj.animated_graphic_url ||
                (proj.gallery_urls && proj.gallery_urls[0]) ||
                proj.image_url;
              const hasMotion =
                isAnimatedMediaUrl(primaryMedia) ||
                (proj.gallery_urls || []).some((u) => isAnimatedMediaUrl(u));

              return (
                <Link
                  key={proj.id}
                  href={`/portfolio/${encodeURIComponent(proj.id)}`}
                  className="group studio-card rounded-2xl overflow-hidden flex flex-col justify-between transition-all duration-300 hover:-translate-y-1 hover:border-[#00FFDF]/40"
                >
                  <div>
                    {/* Visual Stage */}
                    <div className="relative aspect-[16/10] w-full overflow-hidden bg-black">
                      {primaryMedia ? (
                        <MediaRenderer
                          src={primaryMedia}
                          alt={proj.title}
                          className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                      ) : (
                        <PortfolioSvgCover svgKey={proj.svg_key} />
                      )}

                      {/* Top-left badges */}
                      <div className="absolute top-3.5 left-3.5 flex flex-wrap gap-1.5">
                        {(proj.badges || []).map((badge, j) => (
                          <span
                            key={j}
                            className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-black/80 backdrop-blur-md text-slate-100 border border-white/15"
                          >
                            {badge}
                          </span>
                        ))}
                        {hasMotion && (
                          <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-[#00FFDF] text-black">
                            <Film size={10} />
                            <span>Motion</span>
                          </span>
                        )}
                      </div>

                      {/* Admin Edit & Delete Controls */}
                      {(showAdminTools || isAdminMode) && showAdminTools && (
                        <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={(e) => handleOpenEdit(proj, e)}
                            className="flex h-8 px-2.5 items-center gap-1 rounded-lg bg-black/90 hover:bg-[#00FFDF] hover:text-black text-white text-[11px] font-mono font-bold border border-white/15 shadow-md transition-colors cursor-pointer"
                            title="Edit title, tags, pictures & animated graphics"
                          >
                            <Edit3 size={12} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={(e) => handleDelete(proj, e)}
                            className="flex h-8 w-8 items-center justify-center rounded-lg bg-black/90 hover:bg-red-500 text-slate-200 hover:text-white border border-white/15 shadow-md transition-colors cursor-pointer"
                            title="Delete project"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Text Body */}
                    <div className="p-6 flex flex-col gap-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] font-semibold text-slate-700 dark:text-[#00FFDF] uppercase tracking-wider">
                          {proj.subtitle}
                        </span>
                        <ArrowUpRight
                          size={15}
                          className="text-slate-400 group-hover:text-[#00FFDF] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0"
                        />
                      </div>

                      <h3 className="font-bold text-lg text-slate-900 dark:text-slate-100 group-hover:text-[#00FFDF] transition-colors">
                        {proj.title}
                      </h3>

                      <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2">
                        {proj.desc}
                      </p>
                    </div>
                  </div>

                  {/* Tags Footer */}
                  <div className="px-6 pb-5 pt-2 flex flex-wrap gap-1.5">
                    {(proj.tags || []).slice(0, 4).map((tag, j) => (
                      <span
                        key={j}
                        className="text-[10px] font-mono font-medium px-2.5 py-0.5 rounded bg-slate-100 dark:bg-black border border-slate-200/70 dark:border-white/10 text-slate-600 dark:text-slate-400"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </Link>
              );
            })}
          </section>
        )}

        {/* Updated Eternals Studio Bottom Banner on Portfolio Page */}
        <section className="mx-auto max-w-7xl relative z-10">
          <div className="relative rounded-2xl overflow-hidden border border-white/10 bg-[#050608] text-white shadow-2xl">
            {/* Background Studio Banner Artwork */}
            <div className="absolute inset-0">
              <EditableImage
                src={bottomBannerSrc}
                alt="Eternals Studio Banner"
                label="Portfolio Bottom Banner"
                onChange={(url) =>
                  updateSiteContent({
                    branding: { ...siteContent.branding, portfolioBannerImageUrl: url },
                  })
                }
                className="w-full h-full object-cover opacity-30"
                containerClassName="h-full"
              />
              <div className="absolute inset-0 bg-gradient-to-r from-black via-black/85 to-[#7F27FF]/25 pointer-events-none" />
            </div>

            <div className="relative z-10 p-10 sm:p-16 flex flex-col lg:flex-row lg:items-center justify-between gap-8">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6 max-w-2xl">
                <div className="h-16 w-16 rounded-xl overflow-hidden border border-[#00FFDF]/40 shadow-xl shrink-0">
                  <img
                    src={siteContent.branding.logoUrl || '/eternals-logo.jpg'}
                    alt="Eternals Studio Emblem"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-2">
                  <span className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#00FFDF] font-semibold">
                    ETERNALS STUDIO // CUSTOM COMMISSIONS
                  </span>
                  <h2 className="text-2xl sm:text-4xl font-bold tracking-tight text-white">
                    <EditableText
                      value={siteContent.sections.ctaBannerTitle || 'Ready to commission your next visual identity?'}
                      label="Portfolio Bottom Banner Headline"
                      onChange={(val) =>
                        updateSiteContent({
                          sections: { ...siteContent.sections, ctaBannerTitle: val },
                        })
                      }
                    />
                  </h2>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    <EditableText
                      value={
                        siteContent.sections.ctaBannerDescription ||
                        'Submit a project brief for bespoke branding, animated broadcast graphics, 3D assets, or full-stack web engineering.'
                      }
                      label="Portfolio Bottom Banner Description"
                      multiline
                      onChange={(val) =>
                        updateSiteContent({
                          sections: { ...siteContent.sections, ctaBannerDescription: val },
                        })
                      }
                    />
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3 shrink-0">
                <Link
                  href="/contact"
                  className="inline-flex items-center gap-2 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] text-black font-bold font-mono uppercase tracking-[0.08em] text-xs px-6 py-3.5 shadow-[0_0_24px_rgba(0,255,223,0.18)] transition-all active:scale-95"
                >
                  <span>Submit Project Brief</span>
                  <ArrowRight size={15} />
                </Link>
                <Link
                  href="/partners"
                  className="inline-flex items-center gap-2 rounded-lg border border-white/15 bg-black/70 hover:border-[#00FFDF]/40 text-slate-200 font-semibold font-mono uppercase tracking-[0.08em] text-xs px-5 py-3.5 transition-all"
                >
                  <span>Partner Program</span>
                </Link>
              </div>
            </div>
          </div>
        </section>
      </main>

      <PortfolioEditorModal
        isOpen={editorOpen}
        project={editingProject}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {
          loadPortfolio();
          triggerCatalogRefresh();
        }}
      />

      <Footer />
    </>
  );
}
