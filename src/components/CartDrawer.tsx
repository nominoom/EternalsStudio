'use client';

import React, { useEffect, useState } from 'react';
import { useCart } from '../context/CartContext';
import { getProductPricing } from '../lib/catalog';
import MediaRenderer from './MediaRenderer';
import {
  X,
  ShoppingCart,
  Trash2,
  ShieldCheck,
  ArrowRight,
  Loader2,
  Tag,
  Check,
  Building2,
  User,
} from 'lucide-react';

export default function CartDrawer() {
  const {
    cart,
    isCartOpen,
    setIsCartOpen,
    checkoutLoading,
    appliedDiscount,
    setAppliedDiscount,
    removeFromCart,
    handleCheckout,
    cartSubtotal,
    discountAmount,
    cartTotal,
  } = useCart();

  const [mounted, setMounted] = useState(false);
  const [scopeType, setScopeType] = useState<'personal' | 'organization'>('personal');
  const [organizationName, setOrganizationName] = useState('');
  const [promoInput, setPromoInput] = useState('');
  const [promoLoading, setPromoLoading] = useState(false);
  const [promoError, setPromoError] = useState<string | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (isCartOpen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, [isCartOpen]);

  if (!mounted) return null;

  const handleApplyPromo = async () => {
    const code = promoInput.trim().toUpperCase();
    if (!code) return;
    setPromoLoading(true);
    setPromoError(null);
    try {
      const res = await fetch(`/api/discounts?code=${encodeURIComponent(code)}`);
      const data = await res.json();
      if (res.ok && data.valid && data.discount) {
        setAppliedDiscount(data.discount);
        setPromoInput('');
      } else {
        setPromoError(data.error || 'Invalid discount code');
      }
    } catch {
      setPromoError('Could not verify discount code');
    } finally {
      setPromoLoading(false);
    }
  };

  return (
    <>
      <div
        className={`fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs transition-opacity duration-300 ${
          isCartOpen ? 'opacity-100' : 'opacity-0 pointer-events-none'
        }`}
        onClick={() => setIsCartOpen(false)}
      />

      <aside
        className={`fixed inset-y-0 right-0 z-50 flex w-full max-w-md flex-col border-l border-slate-200/60 bg-white shadow-2xl transition-transform duration-300 dark:border-white/10 dark:bg-[#07090D] ${
          isCartOpen ? 'translate-x-0' : 'translate-x-full'
        }`}
      >
        {/* Header */}
        <div className="flex h-18 items-center justify-between border-b border-slate-200/50 px-6 dark:border-white/10">
          <div className="flex items-center gap-2">
            <ShoppingCart size={18} className="text-[#00FFDF]" />
            <h2 className="text-base font-bold text-slate-900 dark:text-white">Your Cart</h2>
            {cart.length > 0 && (
              <span className="rounded bg-[#00FFDF]/15 px-2 py-0.5 font-mono text-xs font-bold text-slate-800 dark:text-[#00FFDF]">
                {cart.length}
              </span>
            )}
          </div>
          <button
            onClick={() => setIsCartOpen(false)}
            className="flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200/70 text-slate-500 hover:bg-slate-100 dark:border-white/10 dark:text-slate-400 dark:hover:bg-white/10 transition-colors cursor-pointer"
            aria-label="Close cart"
          >
            <X size={17} />
          </button>
        </div>

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto p-6">
          {cart.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center gap-4 py-12">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-slate-100 text-slate-400 dark:bg-slate-800">
                <ShoppingCart size={24} />
              </div>
              <div>
                <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200">
                  Your cart is empty
                </h3>
                <p className="mt-1 text-xs text-slate-500 max-w-[230px]">
                  Browse our digital templates, motion packs, and 1-of-1 brand assets.
                </p>
              </div>
              <button
                onClick={() => setIsCartOpen(false)}
                className="mt-1 rounded-lg bg-[#00FFDF] px-5 py-2.5 font-mono uppercase tracking-wider text-xs font-bold text-black hover:bg-[#00E6C8] transition-all cursor-pointer"
              >
                Continue Browsing
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-3.5">
              {cart.map((item) => {
                const { effectivePrice, compareAtPrice } = getProductPricing(item);
                const previewMedia = item.animated_graphic_url || item.image_url;
                return (
                  <div
                    key={item.id}
                    className="flex items-center gap-3.5 rounded-2xl border border-slate-200/60 bg-slate-50/50 p-3.5 dark:border-slate-800 dark:bg-slate-950/40"
                  >
                    <div className="h-14 w-16 shrink-0 rounded-xl overflow-hidden bg-slate-900 border border-slate-200/50 dark:border-slate-800">
                      {previewMedia ? (
                        <MediaRenderer src={previewMedia} alt={item.name} className="w-full h-full object-cover" />
                      ) : (
                        <img src="/eternals-logo.jpg" alt={item.name} className="w-full h-full object-cover" />
                      )}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-400">
                          {item.category}
                        </span>
                        {item.is_exclusive && (
                          <span className="text-[9px] font-bold uppercase px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-500">
                            1-of-1
                          </span>
                        )}
                      </div>
                      <h4 className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                        {item.name}
                      </h4>
                      <div className="flex items-center gap-2 mt-0.5">
                        <span className="text-xs font-bold text-slate-900 dark:text-slate-200">
                          ${effectivePrice.toFixed(2)}
                        </span>
                        {compareAtPrice && (
                          <span className="text-[11px] text-slate-400 line-through">
                            ${compareAtPrice.toFixed(2)}
                          </span>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => removeFromCart(item.id)}
                      className="flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-500/10 hover:text-red-500 transition-colors cursor-pointer"
                      title="Remove item"
                    >
                      <Trash2 size={15} />
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer Checkout */}
        {cart.length > 0 && (
          <div className="border-t border-slate-200/60 bg-slate-50/70 p-5 dark:border-white/10 dark:bg-black/70 space-y-4">
            {/* Promo / Discount Code Box */}
            <div className="space-y-1.5">
              {appliedDiscount ? (
                <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#00FFDF]/10 border border-[#00FFDF]/30 text-xs">
                  <div className="flex items-center gap-2 text-slate-800 dark:text-[#00FFDF] font-bold">
                    <Check size={14} />
                    <span className="font-mono">{appliedDiscount.code}</span>
                    <span className="font-normal text-slate-500">
                      ({appliedDiscount.type === 'percentage'
                        ? `${appliedDiscount.value}% off`
                        : `$${appliedDiscount.value} off`})
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setAppliedDiscount(null)}
                    className="text-slate-400 hover:text-red-400 cursor-pointer"
                  >
                    <X size={14} />
                  </button>
                </div>
              ) : (
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') {
                          e.preventDefault();
                          handleApplyPromo();
                        }
                      }}
                      placeholder="Promo code (e.g. ETERNAL25)"
                      className="w-full pl-8 pr-3 py-2 rounded-lg border border-slate-200 dark:border-white/15 bg-white dark:bg-[#0A0C11] text-xs font-mono uppercase focus:outline-none focus:border-[#00FFDF]"
                    />
                  </div>
                  <button
                    type="button"
                    disabled={promoLoading || !promoInput.trim()}
                    onClick={handleApplyPromo}
                    className="px-3.5 py-2 rounded-lg bg-slate-900 dark:bg-white/10 hover:bg-slate-800 dark:hover:bg-white/15 text-white text-xs font-mono uppercase font-semibold cursor-pointer disabled:opacity-50"
                  >
                    {promoLoading ? '...' : 'Apply'}
                  </button>
                </div>
              )}
              {promoError && (
                <p className="text-[11px] text-red-500 font-medium">{promoError}</p>
              )}
            </div>

            {/* Totals Breakdown */}
            <div className="space-y-1 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span className="font-mono">${cartSubtotal.toFixed(2)}</span>
              </div>
              {discountAmount > 0 && (
                <div className="flex justify-between text-slate-800 dark:text-[#00FFDF] font-semibold">
                  <span>Discount ({appliedDiscount?.code})</span>
                  <span className="font-mono">-${discountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-sm pt-1.5 border-t border-slate-200/60 dark:border-white/10">
                <span className="font-bold text-slate-700 dark:text-slate-300">Total</span>
                <span className="text-lg font-mono font-bold text-slate-900 dark:text-[#00FFDF]">
                  ${cartTotal.toFixed(2)}
                </span>
              </div>
            </div>

            {/* Account Scope */}
            <div className="flex flex-col gap-2 bg-white dark:bg-[#0A0C11] border border-slate-200/70 dark:border-white/10 rounded-xl p-3">
              <span className="text-[10px] font-mono font-semibold uppercase tracking-wider text-slate-400">
                License Scope
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setScopeType('personal')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-mono uppercase font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    scopeType === 'personal'
                      ? 'bg-[#00FFDF] text-black font-bold'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <User size={12} />
                  <span>Personal</span>
                </button>
                <button
                  type="button"
                  onClick={() => setScopeType('organization')}
                  className={`py-1.5 px-3 rounded-lg text-xs font-mono uppercase font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    scopeType === 'organization'
                      ? 'bg-[#00FFDF] text-black font-bold'
                      : 'bg-slate-100 dark:bg-white/5 text-slate-600 dark:text-slate-400'
                  }`}
                >
                  <Building2 size={12} />
                  <span>Organization</span>
                </button>
              </div>

              {scopeType === 'organization' && (
                <input
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="Organization / Team Name..."
                  className="mt-1 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-white/15 bg-slate-50 dark:bg-black text-xs focus:outline-none focus:border-[#00FFDF]"
                />
              )}
            </div>

            <div className="flex items-center gap-2 text-[11px] text-slate-500">
              <ShieldCheck size={15} className="text-[#00FFDF] shrink-0" />
              <span>Encrypted checkout via Stripe. Instant delivery in your Client Portal.</span>
            </div>

            <button
              onClick={() =>
                handleCheckout({
                  scopeType,
                  organizationName,
                  discountCode: appliedDiscount?.code || '',
                })
              }
              disabled={checkoutLoading}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] py-3 font-mono uppercase tracking-[0.08em] font-bold text-xs text-black shadow-[0_0_24px_rgba(0,255,223,0.18)] transition-all active:scale-[0.98] disabled:opacity-50 cursor-pointer"
            >
              {checkoutLoading ? (
                <>
                  <Loader2 size={16} className="animate-spin" />
                  <span>Redirecting to Stripe...</span>
                </>
              ) : (
                <>
                  <span>Checkout &bull; ${cartTotal.toFixed(2)}</span>
                  <ArrowRight size={15} />
                </>
              )}
            </button>
          </div>
        )}
      </aside>
    </>
  );
}
