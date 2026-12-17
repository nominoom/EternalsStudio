'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../../components/Navbar';
import Footer from '../../../components/Footer';
import MediaRenderer, { isAnimatedMediaUrl } from '../../../components/MediaRenderer';
import PortfolioSvgCover from '../../../components/PortfolioSvgCover';
import PortfolioEditorModal from '../../../components/PortfolioEditorModal';
import {
  PortfolioProject,
  STATIC_PORTFOLIO_PROJECTS,
  slugifyPortfolioId,
} from '../../../lib/portfolioCatalog';
import { useAdmin } from '../../../context/AdminContext';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  FileText,
  Edit3,
  Trash2,
  Calendar,
  Building2,
  Layers,
  Film,
  ArrowUpRight,
} from 'lucide-react';

export default function PortfolioProjectDetailPage() {
  const params = useParams();
  const router = useRouter();
  const rawId = decodeURIComponent((params?.id as string) || '');
  const { hasAdminPrivileges, triggerCatalogRefresh } = useAdmin();

  const [project, setProject] = useState<PortfolioProject | null>(null);
  const [related, setRelated] = useState<PortfolioProject[]>([]);
  const [activeMediaIdx, setActiveMediaIdx] = useState(0);
  const [loading, setLoading] = useState(true);
  const [editorOpen, setEditorOpen] = useState(false);

  const loadProject = useCallback(async () => {
    if (!rawId) return;
    setLoading(true);
    try {
      const res = await fetch('/api/portfolio', { cache: 'no-store' });
      const data = await res.json();
      const all: PortfolioProject[] = Array.isArray(data.projects)
        ? data.projects
        : STATIC_PORTFOLIO_PROJECTS;

      const localCustom =
        typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('localCustomPortfolio') || '[]')
          : [];
      for (const lp of localCustom) {
        const lid = lp.id || slugifyPortfolioId(lp.title || 'custom');
        if (!all.some((p) => p.id === lid)) {
          all.unshift({ ...lp, id: lid, desc: lp.description || lp.desc || '' });
        }
      }

      const found =
        all.find((p) => p.id === rawId || slugifyPortfolioId(p.title) === rawId) || null;
      setProject(found);
      setActiveMediaIdx(0);

      if (found) {
        const siblings = all
          .filter((p) => p.id !== found.id)
          .sort((a, b) => (a.category === found.category ? -1 : b.category === found.category ? 1 : 0))
          .slice(0, 3);
        setRelated(siblings);
      }
    } catch {
      const fallback =
        STATIC_PORTFOLIO_PROJECTS.find(
          (p) => p.id === rawId || slugifyPortfolioId(p.title) === rawId
        ) || null;
      setProject(fallback);
    } finally {
      setLoading(false);
    }
  }, [rawId]);

  useEffect(() => {
    loadProject();
  }, [loadProject]);

  const handleDelete = async () => {
    if (!project) return;
    if (!confirm(`Delete "${project.title}" from the portfolio?`)) return;
    try {
      await fetch(`/api/admin/portfolio?id=${encodeURIComponent(project.id)}`, {
        method: 'DELETE',
      });
      triggerCatalogRefresh();
      router.push('/portfolio');
    } catch {}
  };

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-[70vh] flex items-center justify-center">
          <p className="text-sm font-medium text-slate-500 animate-pulse">Loading case study...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (!project) {
    return (
      <>
        <Navbar />
        <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-6 gap-4">
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Case Study Not Found</h1>
          <p className="text-sm text-slate-500 max-w-sm">
            This portfolio entry may have been moved or removed.
          </p>
          <Link
            href="/portfolio"
            className="mt-2 px-5 py-2.5 rounded-lg bg-[#00FFDF] text-black font-mono uppercase tracking-wider text-xs font-bold"
          >
            Back to Portfolio
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  const gallery =
    project.gallery_urls && project.gallery_urls.length > 0
      ? project.gallery_urls
      : [project.animated_graphic_url, project.image_url].filter(Boolean) as string[];

  const activeMedia = gallery[activeMediaIdx] || gallery[0] || '';

  return (
    <>
      <Navbar />

      <main className="flex-1 py-12 px-6 sm:px-8">
        <div className="mx-auto max-w-7xl space-y-10">
          {/* Top Bar: Breadcrumbs & Admin Edit Controls */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Link
                href="/portfolio"
                className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300 hover:text-[#00FFDF] font-semibold transition-colors"
              >
                <ArrowLeft size={14} />
                <span>Portfolio</span>
              </Link>
              <span>/</span>
              <span className="uppercase font-mono text-slate-700 dark:text-[#00FFDF]">
                {project.category}
              </span>
              <span>/</span>
              <span className="truncate max-w-xs text-slate-500">{project.title}</span>
            </div>

            {hasAdminPrivileges && (
              <div className="flex items-center gap-2">
                <button
                  onClick={() => setEditorOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] text-black font-bold font-mono uppercase tracking-wider text-xs shadow-sm transition-colors cursor-pointer"
                >
                  <Edit3 size={13} />
                  <span>Edit Case Study</span>
                </button>
                <button
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-red-500/30 bg-red-500/10 hover:bg-red-500/20 text-red-500 font-semibold font-mono uppercase tracking-wider text-xs transition-colors cursor-pointer"
                >
                  <Trash2 size={13} />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>

          {/* Case Study Header */}
          <header className="space-y-4 max-w-4xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs uppercase tracking-[0.22em] text-slate-700 dark:text-[#00FFDF] font-semibold">
                // {project.subtitle}
              </span>
              {(project.badges || []).map((b, i) => (
                <span
                  key={i}
                  className="text-[10px] font-mono font-bold uppercase tracking-wider px-2.5 py-0.5 rounded bg-slate-200/70 dark:bg-white/10 text-slate-700 dark:text-slate-300"
                >
                  {b}
                </span>
              ))}
            </div>
            <h1 className="text-3xl sm:text-5xl font-bold tracking-tight text-slate-900 dark:text-white">
              {project.title}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 dark:text-slate-300 leading-relaxed">
              {project.desc}
            </p>
          </header>

          {/* Full-Width Primary Media / Animated Graphics Stage */}
          <div className="space-y-4">
            <div className="relative aspect-[16/9] w-full rounded-2xl overflow-hidden bg-black border border-slate-200/70 dark:border-white/10 shadow-2xl">
              {activeMedia ? (
                <MediaRenderer
                  src={activeMedia}
                  alt={project.title}
                  controls={activeMedia.endsWith('.mp4') || activeMedia.endsWith('.webm')}
                  className="w-full h-full object-contain bg-black"
                />
              ) : (
                <PortfolioSvgCover svgKey={project.svg_key} />
              )}

              {isAnimatedMediaUrl(activeMedia) && (
                <span className="absolute top-4 left-4 inline-flex items-center gap-1.5 px-3 py-1 rounded bg-black/85 backdrop-blur-md text-[#00FFDF] border border-[#00FFDF]/30 text-[11px] font-mono uppercase tracking-wider font-bold">
                  <Film size={13} />
                  <span>Animated Graphic</span>
                </span>
              )}
            </div>

            {gallery.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-2">
                {gallery.map((mediaUrl, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveMediaIdx(idx)}
                    className={`relative h-20 w-36 rounded-lg overflow-hidden border-2 shrink-0 transition-all cursor-pointer ${
                      activeMediaIdx === idx
                        ? 'border-[#00FFDF] shadow-md scale-[1.02]'
                        : 'border-slate-200 dark:border-white/10 opacity-65 hover:opacity-100'
                    }`}
                  >
                    <MediaRenderer src={mediaUrl} alt={`Frame ${idx + 1}`} className="w-full h-full object-cover" />
                    {isAnimatedMediaUrl(mediaUrl) && (
                      <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/85 text-[#00FFDF] text-[9px] font-mono font-bold">
                        Motion
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* 2-Column Case Study Breakdown & Specs */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start pt-4">
            {/* Left Narrative (8 cols) */}
            <div className="lg:col-span-8 space-y-6">
              <div className="studio-card rounded-2xl p-8 space-y-4">
                <h2 className="font-mono text-xs uppercase tracking-[0.22em] text-slate-700 dark:text-[#00FFDF] font-semibold">
                  // Case Study &amp; Execution
                </h2>
                <div className="text-sm sm:text-base leading-relaxed text-slate-700 dark:text-slate-300 whitespace-pre-wrap space-y-4">
                  {project.fullCaseStudy || project.desc}
                </div>
              </div>

              {/* Project Deliverables */}
              <div className="studio-card rounded-2xl p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
                <div className="space-y-1">
                  <h3 className="font-bold text-base text-slate-900 dark:text-white">
                    Project Assets &amp; Source Deliverables
                  </h3>
                  <p className="text-xs text-slate-500">
                    {project.file_url
                      ? 'Publicly attached specification or deliverable package available for download.'
                      : 'Source files are archived in the client’s private portal or available upon commission inquiry.'}
                  </p>
                </div>

                {project.file_url ? (
                  <a
                    href={project.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={project.file_name || `${slugifyPortfolioId(project.title)}-assets`}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] text-black font-bold font-mono uppercase tracking-wider text-xs transition-all shrink-0"
                  >
                    <FileText size={15} />
                    <span>{project.file_name || 'Download Asset Package'}</span>
                    <Download size={14} />
                  </a>
                ) : (
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-slate-900 dark:bg-[#00FFDF] text-white dark:text-black font-bold font-mono uppercase tracking-wider text-xs transition-all shrink-0"
                  >
                    <span>Commission Similar Work</span>
                    <ArrowRight size={14} />
                  </Link>
                )}
              </div>
            </div>

            {/* Right Metadata Card (4 cols) */}
            <aside className="lg:col-span-4 studio-card rounded-2xl p-7 space-y-6">
              <h3 className="font-mono text-xs uppercase tracking-[0.22em] text-slate-400 font-semibold">
                // Project Metadata
              </h3>

              <div className="space-y-4 text-sm">
                <div className="flex items-center justify-between py-2.5 border-b border-slate-200/60 dark:border-white/10">
                  <span className="text-slate-500 flex items-center gap-2 text-xs">
                    <Building2 size={14} className="text-[#00FFDF]" />
                    Client
                  </span>
                  <span className="font-semibold text-slate-900 dark:text-slate-100 text-xs">
                    {project.client_name || 'Eternals Studio Client'}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5 border-b border-slate-200/60 dark:border-white/10">
                  <span className="text-slate-500 flex items-center gap-2 text-xs">
                    <Layers size={14} className="text-[#00FFDF]" />
                    Discipline
                  </span>
                  <span className="font-semibold uppercase font-mono text-xs text-slate-800 dark:text-[#00FFDF]">
                    {project.category}
                  </span>
                </div>

                <div className="flex items-center justify-between py-2.5 border-b border-slate-200/60 dark:border-white/10">
                  <span className="text-slate-500 flex items-center gap-2 text-xs">
                    <Calendar size={14} className="text-[#00FFDF]" />
                    Year
                  </span>
                  <span className="font-semibold font-mono text-slate-900 dark:text-slate-100 text-xs">
                    {project.project_date || '2026'}
                  </span>
                </div>
              </div>

              <div className="space-y-2.5">
                <span className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-500 block">
                  Tools &amp; Tags
                </span>
                <div className="flex flex-wrap gap-1.5">
                  {(project.tags || []).map((tag, idx) => (
                    <span
                      key={idx}
                      className="px-2.5 py-1 rounded bg-slate-100 dark:bg-black border border-slate-200/70 dark:border-white/10 text-xs font-mono text-slate-700 dark:text-slate-300"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            </aside>
          </div>

          {/* Related Work */}
          {related.length > 0 && (
            <section className="pt-10 border-t border-slate-200/70 dark:border-white/10 space-y-6">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-bold text-slate-900 dark:text-white">
                  More from the Archive
                </h2>
                <Link
                  href="/portfolio"
                  className="text-xs font-mono uppercase tracking-wider font-semibold text-slate-700 dark:text-[#00FFDF] hover:underline"
                >
                  View All Projects &rarr;
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {related.map((item) => {
                  const cover =
                    item.animated_graphic_url ||
                    (item.gallery_urls && item.gallery_urls[0]) ||
                    item.image_url;
                  return (
                    <Link
                      key={item.id}
                      href={`/portfolio/${encodeURIComponent(item.id)}`}
                      className="group studio-card rounded-2xl overflow-hidden transition-all hover:-translate-y-1 hover:border-[#00FFDF]/40"
                    >
                      <div className="aspect-[16/10] bg-black overflow-hidden">
                        {cover ? (
                          <MediaRenderer
                            src={cover}
                            alt={item.title}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <PortfolioSvgCover svgKey={item.svg_key} />
                        )}
                      </div>
                      <div className="p-5 flex items-center justify-between gap-2">
                        <div>
                          <span className="font-mono text-[10px] uppercase tracking-wider text-[#00FFDF]">
                            {item.subtitle}
                          </span>
                          <h3 className="font-bold text-sm text-slate-900 dark:text-white mt-0.5 group-hover:text-[#00FFDF] transition-colors">
                            {item.title}
                          </h3>
                        </div>
                        <ArrowUpRight size={15} className="text-slate-400 group-hover:text-[#00FFDF]" />
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>
          )}
        </div>
      </main>

      <PortfolioEditorModal
        isOpen={editorOpen}
        project={project}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {
          loadProject();
          triggerCatalogRefresh();
        }}
      />

      <Footer />
    </>
  );
}
