'use client';

import React, { useState, useEffect } from 'react';
import { PortfolioCategory, PortfolioProject } from '../lib/portfolioCatalog';
import MediaRenderer, { isAnimatedMediaUrl } from './MediaRenderer';
import { X, Upload, Plus, Trash2, Loader2, Check, Film, Tag } from 'lucide-react';

interface PortfolioEditorModalProps {
  isOpen: boolean;
  project?: PortfolioProject | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function PortfolioEditorModal({
  isOpen,
  project,
  onClose,
  onSaved,
}: PortfolioEditorModalProps) {
  const isEditing = Boolean(project?.id);

  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<PortfolioCategory>('branding');
  const [desc, setDesc] = useState('');
  const [fullCaseStudy, setFullCaseStudy] = useState('');
  const [tags, setTags] = useState<string[]>([]);
  const [tagInput, setTagInput] = useState('');
  const [badgesInput, setBadgesInput] = useState('Featured');
  const [clientName, setClientName] = useState('');
  const [projectDate, setProjectDate] = useState('2026');
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [fileUrl, setFileUrl] = useState('');
  const [fileName, setFileName] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploadingMedia, setUploadingMedia] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (project) {
      setTitle(project.title || '');
      setSubtitle(project.subtitle || '');
      setCategory(project.category || 'branding');
      setDesc(project.desc || '');
      setFullCaseStudy(project.fullCaseStudy || project.desc || '');
      setTags(project.tags || []);
      setBadgesInput((project.badges || ['Client']).join(', '));
      setClientName(project.client_name || 'Eternals Studio Client');
      setProjectDate(project.project_date || '2026');
      const media =
        project.gallery_urls && project.gallery_urls.length > 0
          ? project.gallery_urls
          : project.image_url
            ? [project.image_url]
            : [];
      setGalleryUrls(media);
      setFileUrl(project.file_url || '');
      setFileName(project.file_name || '');
    } else {
      setTitle('');
      setSubtitle('');
      setCategory('branding');
      setDesc('');
      setFullCaseStudy('');
      setTags([]);
      setBadgesInput('Featured');
      setClientName('Eternals Studio Client');
      setProjectDate(String(new Date().getFullYear()));
      setGalleryUrls([]);
      setFileUrl('');
      setFileName('');
    }
    setTagInput('');
    setMediaUrlInput('');
    setError(null);
  }, [project, isOpen]);

  if (!isOpen) return null;

  const handleAddTag = () => {
    const split = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    if (split.length === 0) return;
    setTags((prev) => Array.from(new Set([...prev, ...split])));
    setTagInput('');
  };

  const handleRemoveTag = (target: string) => {
    setTags((prev) => prev.filter((t) => t !== target));
  };

  const handleMediaFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploadingMedia(true);
    setError(null);

    const fileArray = Array.from(files);
    let processed = 0;

    fileArray.forEach((file) => {
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
        setError('Supported formats: PNG, JPG, WebP, SVG, GIF, MP4, WebM.');
        processed++;
        if (processed === fileArray.length) setUploadingMedia(false);
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        setError(`"${file.name}" exceeds 20MB limit.`);
        processed++;
        if (processed === fileArray.length) setUploadingMedia(false);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        setGalleryUrls((prev) => [...prev, dataUrl]);
        processed++;
        if (processed === fileArray.length) setUploadingMedia(false);
      };
      reader.onerror = () => {
        processed++;
        if (processed === fileArray.length) setUploadingMedia(false);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleAddMediaUrl = () => {
    const clean = mediaUrlInput.trim();
    if (!clean) return;
    setGalleryUrls((prev) => [...prev, clean]);
    setMediaUrlInput('');
  };

  const handleDeliverableUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 25 * 1024 * 1024) {
      setError('Deliverable archive must be under 25MB (or paste a Drive/Dropbox link).');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setFileUrl(reader.result as string);
      setFileName(file.name);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !subtitle.trim() || !desc.trim()) {
      setError('Title, subtitle, and summary description are required.');
      return;
    }

    const pendingTags = tagInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
    const finalTags = Array.from(new Set([...tags, ...pendingTags]));
    const finalBadges = badgesInput
      .split(',')
      .map((b) => b.trim())
      .filter(Boolean);

    const primaryMedia = galleryUrls[0] || '';
    const animatedUrl = galleryUrls.find((u) => isAnimatedMediaUrl(u)) || '';

    setSaving(true);
    setError(null);

    const payload = {
      ...(isEditing ? { id: project!.id } : {}),
      title: title.trim(),
      subtitle: subtitle.trim(),
      category,
      description: desc.trim(),
      fullCaseStudy: fullCaseStudy.trim() || desc.trim(),
      tags: finalTags,
      badges: finalBadges.length > 0 ? finalBadges : ['Client'],
      image_url: primaryMedia,
      animated_graphic_url: animatedUrl,
      gallery_urls: galleryUrls,
      file_url: fileUrl,
      file_name: fileName,
      client_name: clientName.trim(),
      project_date: projectDate.trim(),
    };

    try {
      const res = await fetch('/api/admin/portfolio', {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save portfolio project');
      }
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not save portfolio project');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden my-8"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/70 dark:border-slate-800">
          <div>
            <h3 className="font-bold text-lg text-slate-900 dark:text-slate-100">
              {isEditing ? 'Edit Portfolio Case Study' : 'New Portfolio Case Study'}
            </h3>
            <p className="text-xs text-slate-500">
              Update titles, tags, gallery pictures, animated graphics (GIF/WebP/MP4/WebM), and deliverables.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-5 max-h-[78vh] overflow-y-auto">
          {error && (
            <div className="p-3 rounded-xl bg-red-500/10 border border-red-500/25 text-xs font-semibold text-red-500">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Project Title *
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Apex Predator Broadcast Pack"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Subtitle / Discipline *
              </label>
              <input
                type="text"
                required
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="e.g. Motion Graphics & Brand System"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as PortfolioCategory)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:border-teal-500"
              >
                <option value="branding">Branding</option>
                <option value="esports">Esports</option>
                <option value="sports">Sports</option>
                <option value="3d">3D Model</option>
                <option value="illustration">Illustration</option>
                <option value="design">Design</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Client / Partner
              </label>
              <input
                type="text"
                value={clientName}
                onChange={(e) => setClientName(e.target.value)}
                placeholder="Client Name"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Year / Date
              </label>
              <input
                type="text"
                value={projectDate}
                onChange={(e) => setProjectDate(e.target.value)}
                placeholder="2026"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:border-teal-500"
              />
            </div>
          </div>

          {/* Tags Editor */}
          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1.5">
              Project Tags (Tools, Deliverables &amp; Keywords)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={tagInput}
                onChange={(e) => setTagInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddTag();
                  }
                }}
                placeholder="Type tag(s) e.g. After Effects, 3D, Vector and press Add"
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:border-teal-500"
              />
              <button
                type="button"
                onClick={handleAddTag}
                className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-teal-500/15 hover:text-teal-500 text-xs font-bold transition-colors cursor-pointer"
              >
                Add Tag
              </button>
            </div>
            {tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 mt-2.5">
                {tags.map((t) => (
                  <span
                    key={t}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-500/10 border border-teal-500/25 text-teal-600 dark:text-teal-400 text-xs font-semibold"
                  >
                    <Tag size={11} />
                    <span>{t}</span>
                    <button
                      type="button"
                      onClick={() => handleRemoveTag(t)}
                      className="hover:text-red-400 cursor-pointer"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Card Badges (Comma-separated, e.g. Featured, Motion, Brand)
            </label>
            <input
              type="text"
              value={badgesInput}
              onChange={(e) => setBadgesInput(e.target.value)}
              placeholder="Featured, Client"
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:border-teal-500"
            />
          </div>

          {/* Pictures & Animated Graphics Gallery */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Film size={14} className="text-teal-500" />
                  Pictures &amp; Animated Graphics Gallery
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  First item is the primary cover. Supports static images (PNG, JPG, WebP, SVG) and animated graphics (GIF, APNG, MP4, WebM).
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold cursor-pointer transition-colors shrink-0">
                {uploadingMedia ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                <span>Upload Media</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,video/mp4,video/webm"
                  onChange={handleMediaFileUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                value={mediaUrlInput}
                onChange={(e) => setMediaUrlInput(e.target.value)}
                placeholder="Or paste image / GIF / MP4 / WebM URL..."
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-teal-500"
              />
              <button
                type="button"
                onClick={handleAddMediaUrl}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-500 text-xs font-bold cursor-pointer flex items-center gap-1"
              >
                <Plus size={13} />
                <span>Add URL</span>
              </button>
            </div>

            {galleryUrls.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {galleryUrls.map((url, idx) => (
                  <div
                    key={`${idx}-${url.slice(0, 24)}`}
                    className="relative group aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900"
                  >
                    <MediaRenderer src={url} alt={`Media ${idx + 1}`} className="w-full h-full object-cover" />
                    {idx === 0 && (
                      <span className="absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-teal-500 text-slate-950 text-[9px] font-black uppercase">
                        Cover
                      </span>
                    )}
                    {isAnimatedMediaUrl(url) && (
                      <span className="absolute top-1.5 left-1.5 px-1.5 py-0.5 rounded bg-indigo-500 text-white text-[9px] font-bold uppercase">
                        Animated
                      </span>
                    )}
                    <div className="absolute top-1.5 right-1.5 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {idx > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            const copy = [...galleryUrls];
                            const [picked] = copy.splice(idx, 1);
                            copy.unshift(picked);
                            setGalleryUrls(copy);
                          }}
                          className="px-1.5 py-0.5 rounded bg-slate-900/90 text-white text-[9px] font-bold cursor-pointer"
                          title="Set as Primary Cover"
                        >
                          Cover
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setGalleryUrls((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-1 rounded bg-red-500 text-white cursor-pointer"
                        title="Remove media"
                      >
                        <Trash2 size={11} />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Card Summary *
            </label>
            <textarea
              rows={2}
              required
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
              placeholder="Concise summary displayed on the portfolio grid..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Full-Page Case Study Narrative
            </label>
            <textarea
              rows={4}
              value={fullCaseStudy}
              onChange={(e) => setFullCaseStudy(e.target.value)}
              placeholder="Detailed creative process, technical breakdown, and results shown on the dedicated full page..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Optional Deliverable Download (File Upload or URL)
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={fileUrl}
                onChange={(e) => setFileUrl(e.target.value)}
                placeholder="https://drive.google.com/... or upload archive"
                className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:border-teal-500"
              />
              <label className="px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 text-xs font-bold cursor-pointer flex items-center gap-1.5">
                <Upload size={12} />
                <span>Attach File</span>
                <input type="file" onChange={handleDeliverableUpload} className="hidden" />
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200/70 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shadow-md transition-all cursor-pointer disabled:opacity-50"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Check size={14} />}
              <span>{isEditing ? 'Save Portfolio Updates' : 'Publish Case Study'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
