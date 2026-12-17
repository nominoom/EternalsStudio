'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import MediaRenderer, { isAnimatedMediaUrl } from '../../components/MediaRenderer';
import ProductEditorModal from '../../components/ProductEditorModal';
import DiscountManagerModal from '../../components/DiscountManagerModal';
import {
  Product,
  FALLBACK_PRODUCTS,
  getProductPricing,
  isProductSoldOut,
  markProductAsSold,
} from '../../lib/catalog';
import { useCart } from '../../context/CartContext';
import { useAdmin } from '../../context/AdminContext';
import {
  CheckCircle2,
  Trash2,
  Edit3,
  Plus,
  Tag,
  Film,
  Sparkles,
  ShoppingCart,
} from 'lucide-react';

export default function Store() {
  return (
    <React.Suspense
      fallback={
        <div className="min-h-screen flex items-center justify-center">
          <p className="text-sm font-medium text-slate-500">Loading store catalog...</p>
        </div>
      }
    >
      <StoreContent />
    </React.Suspense>
  );
}

function StoreContent() {
  const searchParams = useSearchParams();
  const [products, setProducts] = useState<Product[]>(FALLBACK_PRODUCTS);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [showSuccess, setShowSuccess] = useState<boolean>(false);

  const { addToCart, clearCart } = useCart();
  const { hasAdminPrivileges, catalogVersion, triggerCatalogRefresh } = useAdmin();

  const [editorOpen, setEditorOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [discountModalOpen, setDiscountModalOpen] = useState(false);

  const loadProducts = useCallback(async () => {
    try {
      const res = await fetch('/api/products', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.products)) {
        const localCustom =
          typeof window !== 'undefined'
            ? JSON.parse(localStorage.getItem('localCustomProducts') || '[]')
            : [];
        const deletedIds =
          typeof window !== 'undefined'
            ? JSON.parse(localStorage.getItem('deletedProductIds') || '[]')
            : [];

        const merged = [...data.products];
        for (const lp of localCustom) {
          if (!merged.some((p) => p.id === lp.id)) {
            merged.push(lp);
          }
        }
        setProducts(merged.filter((p) => !deletedIds.includes(p.id)));
      }
    } catch {
      setProducts(FALLBACK_PRODUCTS);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts, catalogVersion]);

  useEffect(() => {
    if (searchParams.get('success')) {
      setShowSuccess(true);
      const exclusiveParam = searchParams.get('exclusive');
      if (exclusiveParam) {
        const ids = exclusiveParam.split(',').filter(Boolean);
        ids.forEach((id) => markProductAsSold(id));
        fetch('/api/products', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ soldIds: ids }),
        }).then(() => loadProducts());
      }
      clearCart();
    }
  }, [searchParams, clearCart, loadProducts]);

  const handleDeleteProduct = async (product: Product) => {
    if (!confirm(`Remove "${product.name}" from the store?`)) return;

    setProducts((prev) => prev.filter((p) => p.id !== product.id));

    try {
      const deleted = JSON.parse(localStorage.getItem('deletedProductIds') || '[]');
      if (!deleted.includes(product.id)) {
        localStorage.setItem('deletedProductIds', JSON.stringify([...deleted, product.id]));
      }
    } catch {}

    try {
      await fetch(`/api/admin/products?id=${encodeURIComponent(product.id)}`, {
        method: 'DELETE',
      });
    } catch {}

    triggerCatalogRefresh();
  };

  const categories = [
    { value: 'all', label: 'All Assets' },
    { value: 'templates', label: 'Templates' },
    { value: 'graphics', label: 'Graphics & Motion' },
    { value: 'assets', label: '3D Assets' },
    { value: 'presets', label: 'LUTs & Presets' },
  ];

  const filteredProducts =
    filter === 'all' ? products : products.filter((p) => p.category === filter);

  return (
    <>
      <Navbar />

      <main className="flex-1 relative overflow-hidden bg-transparent text-slate-900 dark:text-slate-50 py-14 px-6 sm:px-8">
        {showSuccess && (
          <div className="mx-auto max-w-7xl mb-8 p-5 rounded-2xl border border-emerald-500/30 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3.5">
              <CheckCircle2 size={26} className="shrink-0" />
              <div>
                <h3 className="font-bold text-base">Order Confirmed</h3>
                <p className="text-xs opacity-90">
                  Your digital assets are unlocked in your Client Portal and a receipt has been sent to your email.
                </p>
              </div>
            </div>
            <Link
              href="/client"
              className="px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs shrink-0"
            >
              Open Client Portal
            </Link>
          </div>
        )}

        {/* Store Header */}
        <section className="mx-auto max-w-7xl relative z-10 flex flex-col md:flex-row md:items-end justify-between gap-6 pb-10 mb-10 border-b border-slate-200/70 dark:border-white/10">
          <div className="space-y-3 max-w-2xl">
            <span className="font-mono text-xs uppercase tracking-[0.22em] text-slate-700 dark:text-[#00FFDF] font-semibold">
              // Digital Asset Marketplace
            </span>
            <h1 className="font-dot-matrix text-4xl sm:text-5xl uppercase tracking-tight text-slate-900 dark:text-white dark:glow-text-primary">
              Studio Store
            </h1>
            <p className="text-base text-slate-600 dark:text-slate-400 leading-relaxed">
              Production-ready templates, animated broadcast graphics, 3D models, and 1-of-1 exclusive brand identities with instant commercial licensing.
            </p>
          </div>

          {hasAdminPrivileges && (
            <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
              <button
                onClick={() => setDiscountModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0A0C11] hover:border-[#00FFDF]/50 text-xs font-mono uppercase tracking-wider font-bold transition-all cursor-pointer"
              >
                <Tag size={14} className="text-[#00FFDF]" />
                <span>Manage Discounts</span>
              </button>
              <button
                onClick={() => {
                  setEditingProduct(null);
                  setEditorOpen(true);
                }}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] text-black font-bold font-mono uppercase tracking-wider text-xs shadow-sm transition-all cursor-pointer"
              >
                <Plus size={15} />
                <span>Add Product</span>
              </button>
            </div>
          )}
        </section>

        {/* Category Filters */}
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

        {/* Catalog Grid */}
        {loading ? (
          <div className="mx-auto max-w-7xl grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[...Array(4)].map((_, i) => (
              <div
                key={i}
                className="h-80 rounded-2xl bg-slate-200/50 dark:bg-slate-900/60 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <section className="mx-auto max-w-7xl relative z-10 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-6">
            {filteredProducts.map((prod) => {
              const isSold = Boolean(prod.is_sold || isProductSoldOut(prod.id));
              const { effectivePrice, compareAtPrice, discountPercent } = getProductPricing(prod);
              const coverMedia =
                prod.animated_graphic_url ||
                (prod.showcase_images && prod.showcase_images[0]) ||
                prod.image_url;
              const hasMotion =
                isAnimatedMediaUrl(coverMedia) ||
                (prod.showcase_images || []).some((u) => isAnimatedMediaUrl(u));

              return (
                <div
                  key={prod.id}
                  className="group studio-card rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:border-[#00FFDF]/40 flex flex-col justify-between"
                >
                  <div>
                    {/* Visual Cover */}
                    <div className="relative aspect-[16/10] w-full bg-black overflow-hidden">
                      <Link href={`/store/${encodeURIComponent(prod.id)}`} className="block w-full h-full">
                        {coverMedia ? (
                          <MediaRenderer
                            src={coverMedia}
                            alt={prod.name}
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                        ) : (
                          <img
                            src="/eternals-logo.jpg"
                            alt={prod.name}
                            className="w-full h-full object-cover opacity-85 group-hover:scale-105 transition-transform duration-500"
                          />
                        )}
                      </Link>

                      {/* Top-left Status / Exclusive / Sale Badges */}
                      <div className="absolute top-3 left-3 flex flex-wrap gap-1.5 pointer-events-none">
                        {prod.is_exclusive && (
                          <span
                            className={`inline-flex items-center gap-1 text-[9px] font-black uppercase tracking-wider px-2 py-0.5 rounded-md shadow-sm ${
                              isSold
                                ? 'bg-rose-500 text-white'
                                : 'bg-amber-400 text-slate-950'
                            }`}
                          >
                            <Sparkles size={9} />
                            <span>{isSold ? 'SOLD OUT' : '1-OF-1'}</span>
                          </span>
                        )}

                        {discountPercent && !isSold && (
                          <span className="text-[9px] font-mono font-black uppercase tracking-wider px-2 py-0.5 rounded bg-[#00FFDF] text-black shadow-sm">
                            -{discountPercent}% OFF
                          </span>
                        )}

                        {hasMotion && (
                          <span className="inline-flex items-center gap-1 text-[9px] font-mono font-bold uppercase tracking-wider px-2 py-0.5 rounded bg-black/85 text-[#00FFDF] border border-[#00FFDF]/30">
                            <Film size={9} />
                            <span>Animated</span>
                          </span>
                        )}
                      </div>

                      {/* Category pill */}
                      <span className="absolute bottom-2.5 left-3 font-mono text-[9px] font-semibold uppercase tracking-wider bg-black/80 backdrop-blur-md text-slate-200 px-2 py-0.5 rounded border border-white/15 pointer-events-none">
                        {prod.category}
                      </span>

                      {/* Admin Quick Edit / Delete */}
                      {hasAdminPrivileges && (
                        <div className="absolute top-3 right-3 z-20 flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingProduct(prod);
                              setEditorOpen(true);
                            }}
                            className="flex h-7 px-2 items-center gap-1 rounded-lg bg-black/90 hover:bg-[#00FFDF] hover:text-black text-white text-[10px] font-mono font-bold border border-white/15 shadow cursor-pointer"
                            title="Edit product media, price, discount & 1-of-1 status"
                          >
                            <Edit3 size={11} />
                            <span>Edit</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProduct(prod)}
                            className="flex h-7 w-7 items-center justify-center rounded-lg bg-black/90 hover:bg-red-500 text-slate-200 hover:text-white border border-white/15 shadow cursor-pointer"
                            title="Delete product"
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Product Copy */}
                    <div className="p-5 flex flex-col gap-2">
                      <Link href={`/store/${encodeURIComponent(prod.id)}`}>
                        <h3 className="font-bold text-base text-slate-900 dark:text-slate-100 group-hover:text-[#00FFDF] transition-colors line-clamp-1">
                          {prod.name}
                        </h3>
                      </Link>
                      <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400 line-clamp-2 min-h-[34px]">
                        {prod.description}
                      </p>
                      <Link
                        href={`/store/${encodeURIComponent(prod.id)}`}
                        className="text-[11px] font-mono uppercase tracking-wider font-semibold text-slate-700 dark:text-[#00FFDF] hover:underline w-fit pt-1"
                      >
                        Inspect Specs &amp; Preview &rarr;
                      </Link>
                    </div>
                  </div>

                  {/* Price & Cart Footer */}
                  <div className="px-5 pb-5">
                    <div className="flex items-center justify-between border-t border-slate-200/60 dark:border-white/10 pt-3.5">
                      <div className="flex flex-col">
                        <span className="text-[10px] font-mono text-slate-400 uppercase">Price</span>
                        <div className="flex items-baseline gap-1.5">
                          <span className="font-bold font-mono text-base text-slate-900 dark:text-white">
                            ${effectivePrice.toFixed(2)}
                          </span>
                          {compareAtPrice && (
                            <span className="text-xs font-mono text-slate-400 line-through">
                              ${compareAtPrice.toFixed(2)}
                            </span>
                          )}
                        </div>
                      </div>

                      {isSold ? (
                        <span className="bg-slate-200 dark:bg-white/5 text-slate-500 dark:text-slate-400 text-xs font-mono uppercase font-bold px-3 py-2 rounded-lg cursor-not-allowed">
                          Claimed
                        </span>
                      ) : (
                        <button
                          onClick={() => addToCart(prod)}
                          className="inline-flex items-center gap-1.5 bg-slate-900 dark:bg-[#00FFDF] hover:bg-slate-800 dark:hover:bg-[#00E6C8] active:scale-95 text-white dark:text-black text-[11px] font-mono uppercase tracking-wider font-bold px-3.5 py-2 rounded-lg transition-all cursor-pointer"
                        >
                          <ShoppingCart size={13} />
                          <span>Add</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </section>
        )}
      </main>

      <ProductEditorModal
        isOpen={editorOpen}
        product={editingProduct}
        onClose={() => setEditorOpen(false)}
        onSaved={() => {
          loadProducts();
          triggerCatalogRefresh();
        }}
      />

      <DiscountManagerModal
        isOpen={discountModalOpen}
        onClose={() => setDiscountModalOpen(false)}
      />

      <Footer />
    </>
  );
}
