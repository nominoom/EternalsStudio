'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import MediaRenderer from '../../components/MediaRenderer';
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
import { useSiteContent } from '../../context/SiteContentContext';
import { CheckCircle2, Trash2, Edit3, Plus, Tag, ShoppingBag } from 'lucide-react';

export default function Store() {
  return (
    <React.Suspense
      fallback={
        <>
          <Navbar />
          <div className="min-h-[60vh] flex items-center justify-center bg-[#FAFAFB] dark:bg-[#08090A]">
            <p className="text-[14px] text-[#52555E] dark:text-[#A1A1A6]">Loading store…</p>
          </div>
          <Footer />
        </>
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
  const { siteContent } = useSiteContent();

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
    { value: 'all', label: 'All' },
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

      <main className="flex-1 bg-[#FAFAFB] dark:bg-[#08090A] text-[#111214] dark:text-[#F5F5F7]">
        {/* Store-only promotional notice (kept off the studio homepage) */}
        {siteContent.branding.showAnnouncementBar && siteContent.branding.announcementBarText && (
          <div className="border-b border-black/[0.08] dark:border-white/[0.08] bg-[#F2F3F5] dark:bg-[#111214] py-2.5 px-6 text-center text-[13px] text-[#52555E] dark:text-[#A1A1A6]">
            <span>{siteContent.branding.announcementBarText}</span>
            {siteContent.branding.announcementBarLink && (
              <Link
                href={siteContent.branding.announcementBarLink}
                className="ml-2 font-medium text-[#00B89C] dark:text-[#00E5C3] hover:underline"
              >
                Learn more
              </Link>
            )}
          </div>
        )}

        <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-12 py-16 md:py-24">
          {showSuccess && (
            <div className="mb-10 p-5 rounded-[12px] border border-[#00E5C3]/30 bg-[#00E5C3]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-3.5">
                <CheckCircle2 size={22} className="text-[#00B89C] dark:text-[#00E5C3] shrink-0" />
                <div>
                  <h3 className="font-medium text-[15px] text-[#111214] dark:text-[#F5F5F7]">
                    Order confirmed
                  </h3>
                  <p className="text-[13px] text-[#52555E] dark:text-[#A1A1A6]">
                    Your digital assets are unlocked in your Client Portal and a receipt has been emailed.
                  </p>
                </div>
              </div>
              <Link
                href="/client"
                className="px-4 py-2 rounded-lg bg-[#00E5C3] text-[#08090A] font-medium text-[13px] shrink-0 self-start sm:self-auto"
              >
                Open Client Portal
              </Link>
            </div>
          )}

          {/* Header */}
          <header className="flex flex-col md:flex-row md:items-end justify-between gap-8 pb-12 border-b border-black/[0.08] dark:border-white/[0.08]">
            <div className="max-w-2xl space-y-4">
              <h1 className="text-section text-[#111214] dark:text-[#F5F5F7]">Store</h1>
              <p className="text-[17px] text-[#52555E] dark:text-[#A1A1A6] leading-relaxed">
                Production-ready templates, motion packages, 3D assets, and exclusive 1-of-1 identities with instant commercial licensing.
              </p>
            </div>

            {hasAdminPrivileges && (
              <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
                <button
                  type="button"
                  onClick={() => setDiscountModalOpen(true)}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg border border-black/[0.12] dark:border-white/[0.14] text-[13px] font-medium hover:border-black/[0.25] dark:hover:border-white/[0.3] transition-colors cursor-pointer"
                >
                  <Tag size={14} />
                  <span>Discounts</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setEditingProduct(null);
                    setEditorOpen(true);
                  }}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#00E5C3] hover:bg-[#19EFD0] text-[#08090A] font-medium text-[13px] transition-colors cursor-pointer"
                >
                  <Plus size={15} />
                  <span>Add product</span>
                </button>
              </div>
            )}
          </header>

          {/* Category Filter Bar */}
          <nav
            aria-label="Filter products"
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

          {/* Product Grid */}
          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-10 pt-4">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="aspect-[16/10] rounded-[12px] bg-black/[0.04] dark:bg-white/[0.04] animate-pulse"
                />
              ))}
            </div>
          ) : (
            <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-14 pt-4">
              {filteredProducts.map((prod) => {
                const isSold = Boolean(prod.is_sold || isProductSoldOut(prod.id));
                const { effectivePrice, compareAtPrice, discountPercent } = getProductPricing(prod);
                const coverMedia =
                  prod.animated_graphic_url ||
                  (prod.showcase_images && prod.showcase_images[0]) ||
                  prod.image_url;

                return (
                  <article key={prod.id} className="group flex flex-col justify-between gap-5">
                    <div>
                      <div className="relative aspect-[16/10] w-full rounded-[12px] bg-[#111214] overflow-hidden">
                        <Link
                          href={`/store/${encodeURIComponent(prod.id)}`}
                          className="block w-full h-full"
                        >
                          {coverMedia ? (
                            <MediaRenderer
                              src={coverMedia}
                              alt={prod.name}
                              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                            />
                          ) : (
                            <img
                              src="/eternals-logo.jpg"
                              alt={prod.name}
                              className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                            />
                          )}
                        </Link>

                        {/* Minimal status indicator only when exclusive or discounted */}
                        {(prod.is_exclusive || (discountPercent && !isSold)) && (
                          <div className="absolute top-3 left-3 flex items-center gap-1.5 pointer-events-none">
                            {prod.is_exclusive && (
                              <span
                                className={`text-[11px] font-medium px-2.5 py-1 rounded-md ${
                                  isSold
                                    ? 'bg-[#08090A]/85 text-[#A1A1A6]'
                                    : 'bg-[#08090A]/85 text-[#F5F5F7]'
                                }`}
                              >
                                {isSold ? 'Sold out' : '1 of 1'}
                              </span>
                            )}
                            {discountPercent && !isSold && (
                              <span className="text-[11px] font-medium px-2.5 py-1 rounded-md bg-[#00E5C3] text-[#08090A]">
                                −{discountPercent}%
                              </span>
                            )}
                          </div>
                        )}

                        {hasAdminPrivileges && (
                          <div className="absolute top-3 right-3 z-20 flex items-center gap-1">
                            <button
                              type="button"
                              onClick={() => {
                                setEditingProduct(prod);
                                setEditorOpen(true);
                              }}
                              className="flex h-8 px-2.5 items-center gap-1 rounded-lg bg-[#08090A]/85 hover:bg-[#00E5C3] hover:text-[#08090A] text-white text-[12px] font-medium border border-white/15 transition-colors cursor-pointer"
                              title="Edit product"
                            >
                              <Edit3 size={12} />
                              <span>Edit</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(prod)}
                              className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#08090A]/85 hover:bg-red-500 text-white border border-white/15 transition-colors cursor-pointer"
                              title="Delete product"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 space-y-1.5">
                        <div className="flex items-baseline justify-between gap-4">
                          <Link href={`/store/${encodeURIComponent(prod.id)}`}>
                            <h2 className="text-[18px] font-display font-medium text-[#111214] dark:text-[#F5F5F7] group-hover:text-[#00B89C] dark:group-hover:text-[#00E5C3] transition-colors">
                              {prod.name}
                            </h2>
                          </Link>
                          <div className="flex items-baseline gap-2 shrink-0">
                            <span className="font-mono text-[15px] font-medium text-[#111214] dark:text-[#F5F5F7]">
                              ${effectivePrice.toFixed(2)}
                            </span>
                            {compareAtPrice && (
                              <span className="font-mono text-[13px] text-[#52555E] dark:text-[#A1A1A6] line-through">
                                ${compareAtPrice.toFixed(2)}
                              </span>
                            )}
                          </div>
                        </div>
                        <p className="text-[14px] leading-relaxed text-[#52555E] dark:text-[#A1A1A6] line-clamp-2">
                          {prod.description}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-3 border-t border-black/[0.08] dark:border-white/[0.08]">
                      <Link
                        href={`/store/${encodeURIComponent(prod.id)}`}
                        className="text-[14px] font-medium text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors"
                      >
                        Details
                      </Link>

                      {isSold ? (
                        <span className="text-[13px] font-medium text-[#52555E] dark:text-[#A1A1A6]">
                          Claimed
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => addToCart(prod)}
                          className="inline-flex items-center gap-2 rounded-lg bg-[#00E5C3] hover:bg-[#19EFD0] text-[#08090A] font-medium text-[13px] px-4 py-2 transition-colors cursor-pointer"
                        >
                          <ShoppingBag size={14} />
                          <span>Add to cart</span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </section>
          )}
        </div>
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
