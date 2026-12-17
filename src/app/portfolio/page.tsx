'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import MediaRenderer from '../../components/MediaRenderer';
import PortfolioSvgCover from '../../components/PortfolioSvgCover';
import PortfolioEditorModal from '../../components/PortfolioEditorModal';
import {
  PortfolioProject,
  STATIC_PORTFOLIO_PROJECTS,
  slugifyPortfolioId,
} from '../../lib/portfolioCatalog';
import { useAdmin } from '../../context/AdminContext';
import { Trash2, Edit3, Plus, ArrowUpRight } from 'lucide-react';

export default function PortfolioPage() {
  return (
    <React.Suspense
      fallback={
        <>
          <Navbar />
          <div className="min-h-[60vh] flex items-center justify-center bg-[#FAFAFB] dark:bg-[#08090A]">
            <p className="text-[14px] text-[#52555E] dark:text-[#A1A1A6]">Loading work…</p>
          </div>
          <Footer />
        </>
      }
    >
      <PortfolioContent />
    </React.Suspense>
  );
}

function PortfolioContent() {
  const searchParams = useSearchParams();
  const paramCategory = searchParams.get('category') || 'all';

  const { hasAdminPrivileges, isAdminMode, catalogVersion, triggerCatalogRefresh } = useAdmin();

  const [selectedFilter, setSelectedFilter] = useState<string | null>(null);
  const filter = selectedFilter ?? paramCategory;
  const setFilter = (next: string) => setSelectedFilter(next);
  const [projects, setProjects] = useState<PortfolioProject[]>(STATIC_PORTFOLIO_PROJECTS);
  const [loading, setLoading] = useState<boolean>(true);

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<PortfolioProject | null>(null);

  const categories = [
    { value: 'all', label: 'All' },
    { value: 'branding', label: 'Branding' },
    { value: 'esports', label: 'Esports' },
    { value: 'sports', label: 'Sports' },
    { value: '3d', label: '3D Design' },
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

  // Compute tasteful editorial column span for an exhibition rhythm
  const getColSpanClass = (index: number) => {
    if (filter !== 'all') return 'lg:col-span-6';
    const cycle = index % 5;
    if (cycle === 0) return 'lg:col-span-12';
    if (cycle === 1) return 'lg:col-span-7';
    if (cycle === 2) return 'lg:col-span-5';
    return 'lg:col-span-6';
  };

  const getAspectClass = (index: number) => {
    if (filter !== 'all') return 'aspect-[16/10]';
    const cycle = index % 5;
    if (cycle === 0) return 'aspect-[16/9] md:aspect-[21/10]';
    if (cycle === 2) return 'aspect-[4/3]';
    return 'aspect-[16/10]';
  };

  return (
    <>
      <Navbar />

      <main className="flex-1 bg-[#FAFAFB] dark:bg-[#08090A] text-[#111214] dark:text-[#F5F5F7]">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-12 py-16 md:py-24">
          {/* Header */}
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-12 border-b border-black/[0.08] dark:border-white/[0.08]">
            <div className="max-w-2xl space-y-4">
              <h1 className="text-section text-[#111214] dark:text-[#F5F5F7]">Work</h1>
              <p className="text-[17px] text-[#52555E] dark:text-[#A1A1A6] leading-relaxed">
                Selected brand identities, broadcast motion packages, 3D visuals, and web platforms.
              </p>
            </div>

            {showAdminTools && (
              <button
                type="button"
                onClick={() => {
                  setEditingProject(null);
                  setEditorOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#00E5C3] hover:bg-[#19EFD0] text-[#08090A] font-medium text-[14px] transition-colors cursor-pointer self-start md:self-auto"
              >
                <Plus size={16} />
                <span>Add case study</span>
              </button>
            )}
          </header>

          {/* Minimal Category Filter Bar */}
          <nav
            aria-label="Filter projects"
            className="py-8 flex flex-wrap items-center gap-x-7 gap-y-3"
          >
            {categories.map((cat) => {
              const active = filter === cat.value;
              return (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => setFilter(cat.value)}
                  className={`text-[14px] font-medium pb-1 border-b-2 transition-colors cursor-pointer ${
                    active
                      ? 'text-[#111214] dark:text-[#F5F5F7] border-[#00E5C3]'
                      : 'text-[#52555E] dark:text-[#A1A1A6] border-transparent hover:text-[#111214] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  {cat.label}
                </button>
              );
            })}
          </nav>

          {/* Editorial Exhibition Grid */}
          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-x-10 gap-y-16 py-6">
              {[0, 1, 2].map((idx) => (
                <div
                  key={idx}
                  className={`${idx === 0 ? 'lg:col-span-12 aspect-[21/10]' : 'lg:col-span-6 aspect-[16/10]'} rounded-[12px] bg-black/[0.04] dark:bg-white/[0.04] animate-pulse`}
                />
              ))}
            </div>
          ) : filteredProjects.length === 0 ? (
            <div className="py-24 text-center space-y-4">
              <p className="text-[16px] text-[#52555E] dark:text-[#A1A1A6]">
                No projects in this category yet.
              </p>
              <button
                type="button"
                onClick={() => setFilter('all')}
                className="text-[14px] font-medium text-[#00B89C] dark:text-[#00E5C3] hover:underline cursor-pointer"
              >
                View all work
              </button>
            </div>
          ) : (
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-x-10 gap-y-16 md:gap-y-20 pt-4">
              {filteredProjects.map((proj, index) => {
                const primaryMedia =
                  proj.animated_graphic_url ||
                  (proj.gallery_urls && proj.gallery_urls[0]) ||
                  proj.image_url;

                return (
                  <article key={proj.id} className={getColSpanClass(index)}>
                    <Link
                      href={`/portfolio/${encodeURIComponent(proj.id)}`}
                      className="group block"
                    >
                      <div
                        className={`relative ${getAspectClass(index)} w-full overflow-hidden rounded-[12px] bg-[#111214]`}
                      >
                        {primaryMedia ? (
                          <MediaRenderer
                            src={primaryMedia}
                            alt={proj.title}
                            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                          />
                        ) : (
                          <div className="w-full h-full transition-transform duration-700 ease-out group-hover:scale-[1.03]">
                            <PortfolioSvgCover svgKey={proj.svg_key} />
                          </div>
                        )}

                        {/* Admin Edit & Delete Controls */}
                        {(showAdminTools || isAdminMode) && showAdminTools && (
                          <div className="absolute top-3.5 right-3.5 z-20 flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={(e) => handleOpenEdit(proj, e)}
                              className="flex h-8 px-2.5 items-center gap-1 rounded-lg bg-[#08090A]/85 hover:bg-[#00E5C3] hover:text-[#08090A] text-white text-[12px] font-medium border border-white/15 transition-colors cursor-pointer"
                              title="Edit case study"
                            >
                              <Edit3 size={12} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={(e) => handleDelete(proj, e)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#08090A]/85 hover:bg-red-500 text-white border border-white/15 transition-colors cursor-pointer"
                              title="Delete project"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex items-start justify-between gap-6">
                        <div className="space-y-1 max-w-2xl">
                          <h2 className="text-subheading text-[#111214] dark:text-[#F5F5F7] group-hover:text-[#00B89C] dark:group-hover:text-[#00E5C3] transition-colors">
                            {proj.title}
                          </h2>
                          <p className="text-[14px] text-[#52555E] dark:text-[#A1A1A6]">
                            {proj.subtitle}
                          </p>
                          <p className="text-[15px] text-[#52555E] dark:text-[#A1A1A6] leading-relaxed pt-1 line-clamp-2">
                            {proj.desc}
                          </p>
                        </div>
                        <ArrowUpRight
                          size={18}
                          className="text-[#52555E] dark:text-[#A1A1A6] group-hover:text-[#00E5C3] transition-colors shrink-0 mt-1"
                        />
                      </div>
                    </Link>
                  </article>
                );
              })}
            </section>
          )}

          {/* Closing CTA */}
          <section className="mt-24 md:mt-32 pt-16 border-t border-black/[0.08] dark:border-white/[0.08] flex flex-col md:flex-row md:items-end justify-between gap-8">
            <div className="max-w-xl space-y-3">
              <h2 className="text-section text-[#111214] dark:text-[#F5F5F7]">
                Have a project in mind?
              </h2>
              <p className="text-[16px] text-[#52555E] dark:text-[#A1A1A6]">
                Share your brief and timeline. We will follow up within 24 to 48 hours.
              </p>
            </div>
            <Link
              href="/contact?tab=request"
              className="inline-flex items-center justify-center rounded-lg bg-[#00E5C3] hover:bg-[#19EFD0] text-[#08090A] font-medium text-[15px] px-6 py-3 transition-colors shrink-0 self-start md:self-auto"
            >
              Start a project
            </Link>
          </section>
        </div>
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
