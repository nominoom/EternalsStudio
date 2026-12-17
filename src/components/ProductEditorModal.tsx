'use client';

import React, { useState, useEffect } from 'react';
import { Product } from '../lib/catalog';
import MediaRenderer, { isAnimatedMediaUrl } from './MediaRenderer';
import { X, Upload, Plus, Trash2, Loader2, Check, Film, Sparkles, Percent } from 'lucide-react';

interface ProductEditorModalProps {
  isOpen: boolean;
  product?: Product | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function ProductEditorModal({
  isOpen,
  product,
  onClose,
  onSaved,
}: ProductEditorModalProps) {
  const isEditing = Boolean(product?.id);

  const [name, setName] = useState('');
  const [category, setCategory] = useState<Product['category']>('graphics');
  const [price, setPrice] = useState('29.99');
  const [originalPrice, setOriginalPrice] = useState('');
  const [discountPercent, setDiscountPercent] = useState('');
  const [description, setDescription] = useState('');
  const [fullDescription, setFullDescription] = useState('');
  const [showcaseMedia, setShowcaseMedia] = useState<string[]>([]);
  const [mediaUrlInput, setMediaUrlInput] = useState('');
  const [demoVideoUrl, setDemoVideoUrl] = useState('');
  const [downloadFileUrl, setDownloadFileUrl] = useState('');
  const [featuresText, setFeaturesText] = useState('');
  const [formatsInput, setFormatsInput] = useState('');
  const [isExclusive, setIsExclusive] = useState(false);
  const [isSold, setIsSold] = useState(false);

  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (product) {
      setName(product.name || '');
      setCategory(product.category || 'graphics');
      setPrice(String(product.price ?? ''));
      setOriginalPrice(product.original_price ? String(product.original_price) : '');
      setDiscountPercent(product.discount_percent ? String(product.discount_percent) : '');
      setDescription(product.description || '');
      setFullDescription(product.fullDescription || product.description || '');
      const initialGallery =
        product.showcase_images && product.showcase_images.length > 0
          ? product.showcase_images
          : [product.animated_graphic_url, product.image_url].filter(Boolean) as string[];
      setShowcaseMedia(Array.from(new Set(initialGallery)));
      setDemoVideoUrl(product.demo_video_url || '');
      setDownloadFileUrl(product.download_file_url || '');
      setFeaturesText((product.features || []).join('\n'));
      setFormatsInput((product.file_formats || []).join(', '));
      setIsExclusive(Boolean(product.is_exclusive));
      setIsSold(Boolean(product.is_sold));
    } else {
      setName('');
      setCategory('graphics');
      setPrice('');
      setOriginalPrice('');
      setDiscountPercent('');
      setDescription('');
      setFullDescription('');
      setShowcaseMedia([]);
      setDemoVideoUrl('');
      setDownloadFileUrl('');
      setFeaturesText('');
      setFormatsInput('');
      setIsExclusive(false);
      setIsSold(false);
    }
    setMediaUrlInput('');
    setError(null);
  }, [product, isOpen]);

  if (!isOpen) return null;

  const handleMediaUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setUploading(true);
    setError(null);

    const list = Array.from(files);
    let done = 0;

    list.forEach((file) => {
      if (!file.type.startsWith('image/') && !file.type.startsWith('video/')) {
        setError('Supported media: PNG, JPG, WebP, SVG, GIF, MP4, WebM.');
        done++;
        if (done === list.length) setUploading(false);
        return;
      }
      if (file.size > 20 * 1024 * 1024) {
        setError(`"${file.name}" exceeds 20MB.`);
        done++;
        if (done === list.length) setUploading(false);
        return;
      }

      const reader = new FileReader();
      reader.onload = () => {
        setShowcaseMedia((prev) => [...prev, reader.result as string]);
        done++;
        if (done === list.length) setUploading(false);
      };
      reader.onerror = () => {
        done++;
        if (done === list.length) setUploading(false);
      };
      reader.readAsDataURL(file);
    });
  };

  const handleApplyQuickPercent = (pct: number) => {
    const base = parseFloat(originalPrice || price);
    if (isNaN(base) || base <= 0) return;
    setOriginalPrice(base.toFixed(2));
    setDiscountPercent(String(pct));
    setPrice((base * (1 - pct / 100)).toFixed(2));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const numericPrice = parseFloat(price);
    if (!name.trim() || isNaN(numericPrice) || numericPrice < 0) {
      setError('Please enter a valid product name and price.');
      return;
    }

    const origNum = originalPrice ? parseFloat(originalPrice) : null;
    const pctNum = discountPercent ? parseFloat(discountPercent) : null;
    const primaryMedia = showcaseMedia[0] || '';
    const animatedMedia = showcaseMedia.find((u) => isAnimatedMediaUrl(u)) || '';

    setSaving(true);
    setError(null);

    const payload = {
      ...(isEditing ? { id: product!.id } : {}),
      name: name.trim(),
      category,
      price: numericPrice,
      original_price: origNum && origNum > numericPrice ? origNum : null,
      discount_percent: pctNum && pctNum > 0 ? pctNum : null,
      description: description.trim(),
      fullDescription: fullDescription.trim() || description.trim(),
      image_url: primaryMedia,
      animated_graphic_url: animatedMedia,
      showcase_images: showcaseMedia,
      demo_video_url: demoVideoUrl.trim(),
      download_file_url: downloadFileUrl.trim(),
      is_exclusive: isExclusive,
      is_sold: isExclusive ? isSold : false,
      features: featuresText
        .split('\n')
        .map((f) => f.trim())
        .filter(Boolean),
      file_formats: formatsInput
        .split(',')
        .map((f) => f.trim())
        .filter(Boolean),
    };

    try {
      const res = await fetch('/api/admin/products', {
        method: isEditing ? 'PUT' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to save product');
      }
      onSaved();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Could not save product');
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
              {isEditing ? `Edit Product — ${product?.name}` : 'Create Store Product'}
            </h3>
            <p className="text-xs text-slate-500">
              Manage pictures &amp; animated graphics, pricing, markdown discounts, and 1-of-1 exclusivity.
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

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Predator Animated Stream Pack"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:border-teal-500"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Category *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as Product['category'])}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:border-teal-500"
              >
                <option value="templates">Templates</option>
                <option value="graphics">Graphics</option>
                <option value="assets">3D Assets</option>
                <option value="presets">Presets</option>
              </select>
            </div>
          </div>

          {/* Pricing & Sale Discount Section */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Percent size={14} className="text-teal-500" />
                Pricing &amp; Product Discount
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] text-slate-400 font-semibold">Quick Sale:</span>
                {[15, 25, 40, 50].map((pct) => (
                  <button
                    key={pct}
                    type="button"
                    onClick={() => handleApplyQuickPercent(pct)}
                    className="px-2 py-0.5 rounded-md bg-teal-500/10 hover:bg-teal-500/20 text-teal-600 dark:text-teal-400 text-[10px] font-bold border border-teal-500/25 cursor-pointer"
                  >
                    -{pct}%
                  </button>
                ))}
                {(originalPrice || discountPercent) && (
                  <button
                    type="button"
                    onClick={() => {
                      if (originalPrice) setPrice(originalPrice);
                      setOriginalPrice('');
                      setDiscountPercent('');
                    }}
                    className="px-2 py-0.5 rounded-md bg-slate-200 dark:bg-slate-800 text-slate-500 text-[10px] font-bold cursor-pointer"
                  >
                    Clear Sale
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Active Selling Price ($ USD) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  placeholder="29.99"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm font-bold focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Original Price ($ Compare-At)
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={originalPrice}
                  onChange={(e) => setOriginalPrice(e.target.value)}
                  placeholder="e.g. 49.99"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Or Discount Badge (%)
                </label>
                <input
                  type="number"
                  step="1"
                  min="0"
                  max="95"
                  value={discountPercent}
                  onChange={(e) => setDiscountPercent(e.target.value)}
                  placeholder="e.g. 25"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>
          </div>

          {/* 1-of-1 Exclusive Settings */}
          <div className="p-4 rounded-2xl bg-amber-500/5 border border-amber-500/25 space-y-3">
            <label className="flex items-start gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isExclusive}
                onChange={(e) => setIsExclusive(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded accent-amber-500 cursor-pointer"
              />
              <div>
                <span className="text-xs font-bold text-amber-700 dark:text-amber-300 flex items-center gap-1.5">
                  <Sparkles size={13} />
                  Set as 1-of-1 Exclusive Product
                </span>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Sold exclusively to a single client/organization. Automatically locks as Sold Out once purchased.
                </p>
              </div>
            </label>

            {isExclusive && (
              <label className="flex items-center gap-2.5 pl-7 pt-1 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isSold}
                  onChange={(e) => setIsSold(e.target.checked)}
                  className="h-4 w-4 rounded accent-rose-500 cursor-pointer"
                />
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Mark this 1-of-1 item as Sold Out / Claimed
                </span>
              </label>
            )}
          </div>

          {/* Pictures & Animated Graphics Showcase */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/80 dark:border-slate-800 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                  <Film size={14} className="text-teal-500" />
                  Pictures &amp; Animated Graphics
                </span>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Upload static covers or animated previews (GIF, WebP, MP4, WebM). First item is the primary store card cover.
                </p>
              </div>
              <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 text-xs font-bold cursor-pointer shrink-0">
                {uploading ? <Loader2 size={13} className="animate-spin" /> : <Upload size={13} />}
                <span>Upload Media</span>
                <input
                  type="file"
                  multiple
                  accept="image/*,video/mp4,video/webm"
                  onChange={handleMediaUpload}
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
                onClick={() => {
                  if (!mediaUrlInput.trim()) return;
                  setShowcaseMedia((prev) => [...prev, mediaUrlInput.trim()]);
                  setMediaUrlInput('');
                }}
                className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-500 text-xs font-bold cursor-pointer flex items-center gap-1"
              >
                <Plus size={13} />
                <span>Add</span>
              </button>
            </div>

            {showcaseMedia.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                {showcaseMedia.map((url, idx) => (
                  <div
                    key={`${idx}-${url.slice(0, 24)}`}
                    className="relative group aspect-video rounded-xl overflow-hidden border border-slate-200 dark:border-slate-800 bg-slate-900"
                  >
                    <MediaRenderer src={url} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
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
                            const copy = [...showcaseMedia];
                            const [picked] = copy.splice(idx, 1);
                            copy.unshift(picked);
                            setShowcaseMedia(copy);
                          }}
                          className="px-1.5 py-0.5 rounded bg-slate-900/90 text-white text-[9px] font-bold cursor-pointer"
                        >
                          Cover
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() =>
                          setShowcaseMedia((prev) => prev.filter((_, i) => i !== idx))
                        }
                        className="p-1 rounded bg-red-500 text-white cursor-pointer"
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
              Short Summary *
            </label>
            <textarea
              rows={2}
              required
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Concise description shown on store product cards..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:border-teal-500"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
              Detailed Product Overview
            </label>
            <textarea
              rows={3}
              value={fullDescription}
              onChange={(e) => setFullDescription(e.target.value)}
              placeholder="Full specification breakdown shown on the product detail page..."
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:border-teal-500"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                Included Features (One per line)
              </label>
              <textarea
                rows={3}
                value={featuresText}
                onChange={(e) => setFeaturesText(e.target.value)}
                placeholder={"Layered PSD & AI Masters\n60fps WebM Stingers\nCommercial License"}
                className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:border-teal-500"
              />
            </div>

            <div className="space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  File Formats (Comma-separated)
                </label>
                <input
                  type="text"
                  value={formatsInput}
                  onChange={(e) => setFormatsInput(e.target.value)}
                  placeholder="AI, PSD, WebM, MP4"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 dark:text-slate-400 mb-1">
                  Deliverable Download URL (ZIP)
                </label>
                <input
                  type="text"
                  value={downloadFileUrl}
                  onChange={(e) => setDownloadFileUrl(e.target.value)}
                  placeholder="https://... or /downloads/pack.zip"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:border-teal-500"
                />
              </div>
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
              <span>{isEditing ? 'Save Product Changes' : 'Create Product'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
