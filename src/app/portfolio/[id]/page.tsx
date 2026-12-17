'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../../components/Navbar';
import Footer from '../../../components/Footer';
import MediaRenderer from '../../../components/MediaRenderer';
import PortfolioSvgCover from '../../../components/PortfolioSvgCover';
import PortfolioEditorModal from '../../../components/PortfolioEditorModal';
import {
  PortfolioProject,
  STATIC_PORTFOLIO_PROJECTS,
  slugifyPortfolioId,
} from '../../../lib/portfolioCatalog';
import { useAdmin } from '../../../context/AdminContext';
import { ArrowLeft, ArrowUpRight, Download, Edit3, Trash2 } from 'lucide-react';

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
          .sort((a, b) =>
            a.category === found.category ? -1 : b.category === found.category ? 1 : 0
          )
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
        <div className="min-h-[70vh] flex items-center justify-center bg-[#FAFAFB] dark:bg-[#08090A]">
          <p className="text-[14px] text-[#52555E] dark:text-[#A1A1A6]">Loading case study…</p>
        </div>
        <Footer />
      </>
    );
  }

  if (!project) {
    return (
      <>
        <Navbar />
        <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-6 gap-4 bg-[#FAFAFB] dark:bg-[#08090A]">
          <h1 className="text-subheading text-[#111214] dark:text-[#F5F5F7]">
            Case study not found
          </h1>
          <p className="text-[15px] text-[#52555E] dark:text-[#A1A1A6] max-w-sm">
            This project may have been moved or removed.
          </p>
          <Link
            href="/portfolio"
            className="mt-2 px-5 py-2.5 rounded-lg bg-[#00E5C3] text-[#08090A] font-medium text-[14px]"
          >
            Back to work
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  const gallery =
    project.gallery_urls && project.gallery_urls.length > 0
      ? project.gallery_urls
      : ([project.animated_graphic_url, project.image_url].filter(Boolean) as string[]);

  const activeMedia = gallery[activeMediaIdx] || gallery[0] || '';

  return (
    <>
      <Navbar />

      <main className="flex-1 bg-[#FAFAFB] dark:bg-[#08090A] text-[#111214] dark:text-[#F5F5F7]">
        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-12 py-12 md:py-20 space-y-14 md:space-y-20">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <Link
              href="/portfolio"
              className="inline-flex items-center gap-2 text-[14px] font-medium text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors"
            >
              <ArrowLeft size={15} />
              <span>All work</span>
            </Link>

            {hasAdminPrivileges && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setEditorOpen(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00E5C3] hover:bg-[#19EFD0] text-[#08090A] font-medium text-[13px] transition-colors cursor-pointer"
                >
                  <Edit3 size={14} />
                  <span>Edit case study</span>
                </button>
                <button
                  type="button"
                  onClick={handleDelete}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-red-500/30 text-red-500 hover:bg-red-500/10 font-medium text-[13px] transition-colors cursor-pointer"
                >
                  <Trash2 size={14} />
                  <span>Delete</span>
                </button>
              </div>
            )}
          </div>

          {/* Case Study Header */}
          <header className="max-w-4xl space-y-5">
            <p className="text-[14px] font-medium text-[#52555E] dark:text-[#A1A1A6]">
              {project.subtitle}
            </p>
            <h1 className="text-section text-[#111214] dark:text-[#F5F5F7]">
              {project.title}
            </h1>
            <p className="text-[18px] leading-relaxed text-[#52555E] dark:text-[#A1A1A6] max-w-3xl">
              {project.desc}
            </p>
          </header>

          {/* Primary Cover Media */}
          <section className="space-y-4">
            <div className="relative aspect-[16/9] w-full rounded-[12px] overflow-hidden bg-[#111214]">
              {activeMedia ? (
                <MediaRenderer
                  src={activeMedia}
                  alt={project.title}
                  controls={activeMedia.endsWith('.mp4') || activeMedia.endsWith('.webm')}
                  className="w-full h-full object-cover"
                />
              ) : (
                <PortfolioSvgCover svgKey={project.svg_key} />
              )}
            </div>

            {gallery.length > 1 && (
              <div className="flex items-center gap-3 overflow-x-auto pb-1">
                {gallery.map((mediaUrl, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => setActiveMediaIdx(idx)}
                    className={`relative h-20 w-36 rounded-lg overflow-hidden border-2 shrink-0 transition-opacity cursor-pointer ${
                      activeMediaIdx === idx
                        ? 'border-[#00E5C3] opacity-100'
                        : 'border-transparent opacity-60 hover:opacity-100'
                    }`}
                  >
                    <MediaRenderer
                      src={mediaUrl}
                      alt={`${project.title} frame ${idx + 1}`}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </section>

          {/* Structured Metadata + Narrative */}
          <section className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 pt-4 border-t border-black/[0.08] dark:border-white/[0.08]">
            {/* Left Specs */}
            <dl className="lg:col-span-4 space-y-6 text-[14px]">
              {project.client_name && (
                <div>
                  <dt className="text-[#52555E] dark:text-[#A1A1A6]">Client</dt>
                  <dd className="mt-1 font-medium text-[#111214] dark:text-[#F5F5F7]">
                    {project.client_name}
                  </dd>
                </div>
              )}

              <div>
                <dt className="text-[#52555E] dark:text-[#A1A1A6]">Discipline</dt>
                <dd className="mt-1 font-medium text-[#111214] dark:text-[#F5F5F7] capitalize">
                  {project.subtitle || project.category}
                </dd>
              </div>

              {project.project_date && (
                <div>
                  <dt className="text-[#52555E] dark:text-[#A1A1A6]">Year</dt>
                  <dd className="mt-1 font-mono text-[#111214] dark:text-[#F5F5F7]">
                    {project.project_date}
                  </dd>
                </div>
              )}

              {project.tags && project.tags.length > 0 && (
                <div>
                  <dt className="text-[#52555E] dark:text-[#A1A1A6]">Deliverables</dt>
                  <dd className="mt-1 text-[#111214] dark:text-[#F5F5F7] leading-relaxed">
                    {project.tags.join(', ')}
                  </dd>
                </div>
              )}

              {project.file_url && (
                <div className="pt-2">
                  <a
                    href={project.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 text-[14px] font-medium text-[#00B89C] dark:text-[#00E5C3] hover:underline"
                  >
                    <Download size={15} />
                    <span>{project.file_name || 'Download project file'}</span>
                  </a>
                </div>
              )}
            </dl>

            {/* Right Narrative */}
            <div className="lg:col-span-8 space-y-8 max-w-3xl">
              <div className="space-y-3">
                <h2 className="text-subheading text-[#111214] dark:text-[#F5F5F7]">
                  Overview &amp; approach
                </h2>
                <p className="text-[16px] sm:text-[17px] leading-[1.7] text-[#52555E] dark:text-[#A1A1A6] whitespace-pre-line">
                  {project.fullCaseStudy || project.desc}
                </p>
              </div>

              <div className="pt-4">
                <Link
                  href="/contact?tab=request"
                  className="inline-flex items-center justify-center rounded-lg bg-[#00E5C3] hover:bg-[#19EFD0] text-[#08090A] font-medium text-[15px] px-6 py-3 transition-colors"
                >
                  Start a similar project
                </Link>
              </div>
            </div>
          </section>

          {/* Additional Full-Width Gallery Frames */}
          {gallery.length > 1 && (
            <section className="space-y-8 pt-6">
              {gallery.slice(1).map((mediaUrl, idx) => (
                <div
                  key={idx}
                  className="relative aspect-[16/9] w-full rounded-[12px] overflow-hidden bg-[#111214]"
                >
                  <MediaRenderer
                    src={mediaUrl}
                    alt={`${project.title} detail ${idx + 2}`}
                    controls={mediaUrl.endsWith('.mp4') || mediaUrl.endsWith('.webm')}
                    className="w-full h-full object-cover"
                  />
                </div>
              ))}
            </section>
          )}

          {/* Related Projects */}
          {related.length > 0 && (
            <section className="pt-16 border-t border-black/[0.08] dark:border-white/[0.08] space-y-10">
              <div className="flex items-end justify-between gap-4">
                <h2 className="text-subheading text-[#111214] dark:text-[#F5F5F7]">
                  Related work
                </h2>
                <Link
                  href="/portfolio"
                  className="text-[14px] font-medium text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors"
                >
                  View all
                </Link>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {related.map((item) => {
                  const media =
                    item.animated_graphic_url ||
                    (item.gallery_urls && item.gallery_urls[0]) ||
                    item.image_url;
                  return (
                    <Link
                      key={item.id}
                      href={`/portfolio/${encodeURIComponent(item.id)}`}
                      className="group block"
                    >
                      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-[10px] bg-[#111214]">
                        {media ? (
                          <MediaRenderer
                            src={media}
                            alt={item.title}
                            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                          />
                        ) : (
                          <PortfolioSvgCover svgKey={item.svg_key} />
                        )}
                      </div>
                      <div className="mt-3.5 flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-[16px] font-medium text-[#111214] dark:text-[#F5F5F7] group-hover:text-[#00B89C] dark:group-hover:text-[#00E5C3] transition-colors">
                            {item.title}
                          </h3>
                          <p className="text-[13px] text-[#52555E] dark:text-[#A1A1A6] mt-0.5">
                            {item.subtitle}
                          </p>
                        </div>
                        <ArrowUpRight
                          size={16}
                          className="text-[#52555E] dark:text-[#A1A1A6] group-hover:text-[#00E5C3] transition-colors shrink-0 mt-0.5"
                        />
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
