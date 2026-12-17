'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../../components/Navbar';
import Footer from '../../../components/Footer';
import MediaRenderer, { isAnimatedMediaUrl } from '../../../components/MediaRenderer';
import ProductEditorModal from '../../../components/ProductEditorModal';
import {
  Product,
  FALLBACK_PRODUCTS,
  getProductPricing,
  isProductSoldOut,
} from '../../../lib/catalog';
import { useCart } from '../../../context/CartContext';
import { useAdmin } from '../../../context/AdminContext';
import {
  ArrowLeft,
  ShoppingCart,
  Sparkles,
  ShieldCheck,
  Download,
  Play,
  Check,
  Zap,
  Lock,
  Edit3,
  Film,
} from 'lucide-react';

export default function ProductDetailPage() {
  const params = useParams();
  const productId = decodeURIComponent((params?.id as string) || '');
  const { addToCart, setIsCartOpen } = useCart();
  const { hasAdminPrivileges, triggerCatalogRefresh } = useAdmin();

  const [product, setProduct] = useState<Product | null>(null);
  const [loading, setLoading] = useState(true);
  const [activeMediaIndex, setActiveMediaIndex] = useState(0);
  const [showVideo, setShowVideo] = useState(false);
  const [editorOpen, setEditorOpen] = useState(false);

  const loadProduct = useCallback(async () => {
    if (!productId) return;
    setLoading(true);
    try {
      const res = await fetch(`/api/products?id=${encodeURIComponent(productId)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (res.ok && data.product) {
        setProduct(data.product);
        setActiveMediaIndex(0);
        setLoading(false);
        return;
      }
    } catch {}

    // Fallback check
    const localCustom =
      typeof window !== 'undefined'
        ? JSON.parse(localStorage.getItem('localCustomProducts') || '[]')
        : [];
    const foundLocal = localCustom.find((p: any) => p.id === productId);
    const fallback = FALLBACK_PRODUCTS.find((p) => p.id === productId);
    setProduct(foundLocal || fallback || null);
    setLoading(false);
  }, [productId]);

  useEffect(() => {
    loadProduct();
  }, [loadProduct]);

  if (loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-[70vh] flex items-center justify-center">
          <p className="text-sm font-medium text-slate-500 animate-pulse">Loading product showcase...</p>
        </div>
        <Footer />
      </>
    );
  }

  if (!product) {
    return (
      <>
        <Navbar />
        <div className="min-h-[70vh] flex flex-col items-center justify-center text-center px-6 gap-4">
          <h2 className="text-2xl font-bold text-slate-800 dark:text-slate-100">Product Not Found</h2>
          <p className="text-sm text-slate-500 max-w-sm">
            The digital item you requested does not exist or has been archived.
          </p>
          <Link
            href="/store"
            className="mt-2 px-5 py-2.5 rounded-lg bg-[#00FFDF] text-black font-mono uppercase tracking-wider text-xs font-bold"
          >
            Back to Store
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  const isSold = Boolean(product.is_sold || isProductSoldOut(product.id));
  const { effectivePrice, compareAtPrice, discountPercent } = getProductPricing(product);

  const rawMedia =
    product.showcase_images && product.showcase_images.length > 0
      ? product.showcase_images
      : [product.animated_graphic_url, product.image_url].filter(Boolean) as string[];
  const mediaList = Array.from(new Set(rawMedia));
  const currentMedia = mediaList[activeMediaIndex] || mediaList[0] || '/eternals-logo.jpg';

  const handleAddToCartAndOpen = () => {
    if (isSold) return;
    addToCart(product);
    setIsCartOpen(true);
  };

  return (
    <>
      <Navbar />

      <main className="flex-1 relative overflow-hidden bg-transparent text-slate-900 dark:text-slate-50 py-12 px-6 sm:px-8">
        <div className="mx-auto max-w-7xl relative z-10 flex flex-col gap-8">
          {/* Breadcrumbs & Admin Edit */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Link
                href="/store"
                className="hover:text-[#00FFDF] transition-colors flex items-center gap-1.5 font-semibold text-slate-700 dark:text-slate-300"
              >
                <ArrowLeft size={14} />
                <span>Store</span>
              </Link>
              <span>/</span>
              <span className="uppercase font-mono text-slate-700 dark:text-[#00FFDF]">
                {product.category}
              </span>
              <span>/</span>
              <span className="text-slate-500 truncate max-w-xs">{product.name}</span>
            </div>

            {hasAdminPrivileges && (
              <button
                onClick={() => setEditorOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] text-black font-mono uppercase tracking-wider font-bold text-xs shadow-sm cursor-pointer"
              >
                <Edit3 size={13} />
                <span>Edit Product / Price / Media</span>
              </button>
            )}
          </div>

          {/* Product Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
            {/* Left Media Showcase (7 cols) */}
            <div className="lg:col-span-7 flex flex-col gap-4">
              <div className="relative aspect-video w-full rounded-2xl overflow-hidden bg-black border border-slate-200/60 dark:border-white/10 shadow-2xl flex items-center justify-center">
                {showVideo && product.demo_video_url ? (
                  <iframe
                    src={product.demo_video_url}
                    title={`${product.name} Demo Video`}
                    className="w-full h-full"
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                  />
                ) : (
                  <MediaRenderer
                    src={currentMedia}
                    alt={product.name}
                    controls={currentMedia.endsWith('.mp4') || currentMedia.endsWith('.webm')}
                    className="w-full h-full object-contain bg-black"
                  />
                )}

                <div className="absolute top-4 left-4 flex flex-wrap gap-2">
                  {product.is_exclusive && (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-amber-400 text-black font-mono font-black text-xs shadow-lg">
                      <Sparkles size={12} />
                      <span>{isSold ? '1-OF-1 CLAIMED' : '1-OF-1 EXCLUSIVE'}</span>
                    </div>
                  )}
                  {isAnimatedMediaUrl(currentMedia) && !showVideo && (
                    <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-black/85 text-[#00FFDF] border border-[#00FFDF]/30 font-mono font-bold text-xs">
                      <Film size={12} />
                      <span>Animated Graphic</span>
                    </div>
                  )}
                </div>

                {product.demo_video_url && (
                  <button
                    onClick={() => setShowVideo(!showVideo)}
                    className="absolute bottom-4 right-4 flex items-center gap-2 px-3.5 py-1.5 rounded-lg bg-black/85 backdrop-blur-md text-white text-xs font-mono font-bold hover:bg-black border border-white/15 transition-all cursor-pointer shadow-lg"
                  >
                    <Play size={13} className="text-[#00FFDF]" />
                    <span>{showVideo ? 'View Media Gallery' : 'Watch Demo Reel'}</span>
                  </button>
                )}
              </div>

              {/* Thumbnails */}
              {(mediaList.length > 1 || product.demo_video_url) && (
                <div className="flex items-center gap-3 overflow-x-auto pb-2">
                  {mediaList.map((thumb, idx) => (
                    <button
                      key={idx}
                      onClick={() => {
                        setActiveMediaIndex(idx);
                        setShowVideo(false);
                      }}
                      className={`relative h-20 w-32 rounded-lg overflow-hidden border-2 transition-all cursor-pointer shrink-0 ${
                        activeMediaIndex === idx && !showVideo
                          ? 'border-[#00FFDF] shadow-md scale-[1.02]'
                          : 'border-slate-200 dark:border-white/10 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <MediaRenderer src={thumb} alt={`Frame ${idx + 1}`} className="w-full h-full object-cover" />
                    </button>
                  ))}
                  {product.demo_video_url && (
                    <button
                      onClick={() => setShowVideo(true)}
                      className={`relative h-20 w-32 rounded-lg overflow-hidden border-2 bg-black text-white flex flex-col items-center justify-center gap-1 transition-all cursor-pointer shrink-0 ${
                        showVideo
                          ? 'border-[#00FFDF] shadow-md scale-[1.02]'
                          : 'border-slate-200 dark:border-white/10 opacity-60 hover:opacity-100'
                      }`}
                    >
                      <Play size={18} className="text-[#00FFDF]" />
                      <span className="text-[10px] font-mono font-bold">Video Demo</span>
                    </button>
                  )}
                </div>
              )}

              {/* Guarantees */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-2">
                <div className="p-4 rounded-xl studio-card flex items-center gap-3">
                  <Download size={18} className="text-[#00FFDF] shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">Instant Delivery</span>
                    <span className="text-[10px] text-slate-500">Unlocked in Client Portal</span>
                  </div>
                </div>
                <div className="p-4 rounded-xl studio-card flex items-center gap-3">
                  <ShieldCheck size={18} className="text-[#C499FF] shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">Commercial Rights</span>
                    <span className="text-[10px] text-slate-500">Royalty-free license</span>
                  </div>
                </div>
                <div className="p-4 rounded-xl studio-card flex items-center gap-3">
                  <Zap size={18} className="text-[#00FFDF] shrink-0" />
                  <div className="flex flex-col">
                    <span className="text-xs font-bold text-slate-900 dark:text-slate-100">Master Source</span>
                    <span className="text-[10px] text-slate-500">Layered studio files</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Purchase Card (5 cols) */}
            <div className="lg:col-span-5 flex flex-col gap-6">
              <div className="studio-card rounded-2xl p-8 flex flex-col gap-6">
                <div className="flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-4">
                    <span className="px-3 py-1 rounded font-mono text-[11px] font-semibold uppercase tracking-wider bg-[#00FFDF]/10 text-slate-800 dark:text-[#00FFDF] border border-[#00FFDF]/25">
                      {product.category}
                    </span>
                    {discountPercent && !isSold && (
                      <span className="px-2.5 py-0.5 rounded font-mono text-xs font-bold bg-[#00FFDF]/15 text-[#00FFDF] border border-[#00FFDF]/30">
                        Save {discountPercent}%
                      </span>
                    )}
                  </div>

                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                    {product.name}
                  </h1>

                  <div className="flex items-baseline gap-2.5 mt-1">
                    <span className="text-3xl font-mono font-bold text-slate-900 dark:text-[#00FFDF]">
                      ${effectivePrice.toFixed(2)}
                    </span>
                    {compareAtPrice && (
                      <span className="text-base font-mono text-slate-400 line-through">
                        ${compareAtPrice.toFixed(2)}
                      </span>
                    )}
                    <span className="text-xs font-mono text-slate-400">USD</span>
                  </div>
                </div>

                <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                  {product.fullDescription || product.description}
                </p>

                {product.is_exclusive && (
                  <div className="p-4 rounded-xl bg-amber-500/10 border border-amber-500/25 flex items-start gap-3">
                    <Lock size={18} className="text-amber-500 shrink-0 mt-0.5" />
                    <div className="flex flex-col">
                      <span className="text-xs font-bold text-amber-700 dark:text-amber-300">
                        1-of-1 Exclusive Release
                      </span>
                      <span className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed mt-0.5">
                        Sold to a single buyer only. Upon checkout completion, this asset is permanently locked from future purchases.
                      </span>
                    </div>
                  </div>
                )}

                {product.features && product.features.length > 0 && (
                  <div className="flex flex-col gap-2.5 pt-2 border-t border-slate-200/60 dark:border-white/10">
                    <span className="font-mono text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Included Deliverables
                    </span>
                    <ul className="flex flex-col gap-2">
                      {product.features.map((feat, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300"
                        >
                          <Check size={14} className="text-[#00FFDF] shrink-0 mt-0.5" />
                          <span>{feat}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="flex flex-col gap-3 pt-4 border-t border-slate-200/60 dark:border-white/10">
                  {isSold ? (
                    <div className="w-full py-3.5 rounded-lg bg-slate-200 dark:bg-white/5 text-slate-500 dark:text-slate-400 font-mono uppercase font-bold text-xs text-center">
                      Sold Out &bull; 1-of-1 Exclusive Claimed
                    </div>
                  ) : (
                    <button
                      onClick={handleAddToCartAndOpen}
                      className="w-full py-3.5 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] text-black font-mono uppercase tracking-[0.08em] font-bold text-xs shadow-[0_0_24px_rgba(0,255,223,0.18)] active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer"
                    >
                      <ShoppingCart size={16} />
                      <span>Add to Cart &bull; ${effectivePrice.toFixed(2)}</span>
                    </button>
                  )}

                  <span className="text-[11px] text-center text-slate-400">
                    Promo codes can be applied inside your cart drawer before Stripe checkout.
                  </span>
                </div>
              </div>

              {/* Technical Specs */}
              <div className="studio-card rounded-2xl p-6 flex flex-col gap-4">
                <h3 className="font-mono text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                  // Technical Specifications
                </h3>
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="flex flex-col p-3 rounded-lg bg-slate-50 dark:bg-black/60 border border-slate-200/50 dark:border-white/10">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Formats</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                      {product.file_formats && product.file_formats.length > 0
                        ? product.file_formats.join(', ')
                        : 'Master Source Archive'}
                    </span>
                  </div>
                  <div className="flex flex-col p-3 rounded-lg bg-slate-50 dark:bg-black/60 border border-slate-200/50 dark:border-white/10">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">Delivery</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                      {product.file_size || 'Direct Portal Access'}
                    </span>
                  </div>
                  <div className="flex flex-col p-3 rounded-lg bg-slate-50 dark:bg-black/60 border border-slate-200/50 dark:border-white/10 col-span-2">
                    <span className="text-[10px] font-mono text-slate-400 uppercase">License</span>
                    <span className="font-semibold text-slate-800 dark:text-slate-200 mt-0.5">
                      {product.license ||
                        (product.is_exclusive
                          ? 'Exclusive 1-of-1 Full IP Transfer'
                          : 'Commercial & Personal Use License')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>

      <ProductEditorModal
        isOpen={editorOpen}
        product={product}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {
          loadProduct();
          triggerCatalogRefresh();
        }}
      />

      <Footer />
    </>
  );
}
