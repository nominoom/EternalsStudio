'use client';

import React, { useState, useEffect } from 'react';
import { DiscountCode } from '../lib/catalog';
import { X, Tag, Plus, Trash2, Loader2, Check } from 'lucide-react';

interface DiscountManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function DiscountManagerModal({ isOpen, onClose }: DiscountManagerModalProps) {
  const [discounts, setDiscounts] = useState<DiscountCode[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [code, setCode] = useState('');
  const [type, setType] = useState<'percentage' | 'fixed'>('percentage');
  const [value, setValue] = useState('20');
  const [description, setDescription] = useState('');
  const [categoryScope, setCategoryScope] = useState('all');
  const [error, setError] = useState<string | null>(null);

  const loadDiscounts = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/discounts', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok && Array.isArray(data.discounts)) {
        setDiscounts(data.discounts);
      }
    } catch {}
    setLoading(false);
  };

  useEffect(() => {
    if (isOpen) {
      loadDiscounts();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !value || Number(value) <= 0) {
      setError('Enter a promo code and positive discount value.');
      return;
    }

    setSaving(true);
    setError(null);
    try {
      const res = await fetch('/api/discounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          type,
          value: Number(value),
          description: description.trim(),
          applies_to_category: categoryScope,
          active: true,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save discount');
      setDiscounts(data.discounts || []);
      setCode('');
      setDescription('');
    } catch (err: any) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (disc: DiscountCode) => {
    try {
      const res = await fetch('/api/discounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...disc, active: !disc.active }),
      });
      const data = await res.json();
      if (res.ok && data.discounts) setDiscounts(data.discounts);
    } catch {}
  };

  const handleDelete = async (id: string) => {
    try {
      const res = await fetch(`/api/discounts?id=${encodeURIComponent(id)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (res.ok && data.discounts) setDiscounts(data.discounts);
    } catch {}
  };

  return (
    <div
      className="fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/70 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-teal-500/10 text-teal-500">
              <Tag size={17} />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900 dark:text-slate-100">
                Store Promo &amp; Discount Codes
              </h3>
              <p className="text-xs text-slate-500">
                Create coupon codes redeemable in the cart and Stripe checkout.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
          <form onSubmit={handleCreate} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950 border border-slate-200/80 dark:border-slate-800 space-y-3">
            {error && (
              <p className="text-xs font-semibold text-red-500">{error}</p>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Promo Code *
                </label>
                <input
                  type="text"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                  placeholder="SUMMER25"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-mono font-bold uppercase focus:outline-none focus:border-teal-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Discount Type
                </label>
                <select
                  value={type}
                  onChange={(e) => setType(e.target.value as 'percentage' | 'fixed')}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-teal-500"
                >
                  <option value="percentage">Percentage (%)</option>
                  <option value="fixed">Fixed Dollar ($)</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-500 mb-1">
                  Amount ({type === 'percentage' ? '%' : '$'}) *
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="1"
                  required
                  value={value}
                  onChange={(e) => setValue(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="sm:col-span-2">
                <input
                  type="text"
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Optional label (e.g. Launch Week 20% Off)"
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-teal-500"
                />
              </div>
              <select
                value={categoryScope}
                onChange={(e) => setCategoryScope(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-teal-500"
              >
                <option value="all">All Categories</option>
                <option value="templates">Templates Only</option>
                <option value="graphics">Graphics Only</option>
                <option value="assets">3D Assets Only</option>
                <option value="presets">Presets Only</option>
              </select>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Plus size={14} />}
              <span>Save Promo Code</span>
            </button>
          </form>

          {/* Active Codes List */}
          <div className="space-y-2.5">
            <span className="text-xs font-semibold text-slate-500 block">
              Configured Promo Codes ({discounts.length})
            </span>

            {loading ? (
              <p className="text-xs text-slate-400 py-4 text-center">Loading codes...</p>
            ) : discounts.length === 0 ? (
              <p className="text-xs text-slate-400 py-4 text-center">No promo codes created yet.</p>
            ) : (
              discounts.map((d) => (
                <div
                  key={d.id}
                  className="flex items-center justify-between p-3.5 rounded-2xl border border-slate-200/80 dark:border-slate-800 bg-white dark:bg-slate-900/60"
                >
                  <div className="space-y-0.5">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-sm text-slate-900 dark:text-white">
                        {d.code}
                      </span>
                      <span className="px-2 py-0.5 rounded-md bg-teal-500/10 text-teal-600 dark:text-teal-400 text-[10px] font-bold">
                        {d.type === 'percentage' ? `${d.value}% OFF` : `$${d.value.toFixed(2)} OFF`}
                      </span>
                      {d.applies_to_category && d.applies_to_category !== 'all' && (
                        <span className="text-[10px] uppercase font-mono text-slate-400">
                          ({d.applies_to_category})
                        </span>
                      )}
                    </div>
                    {d.description && (
                      <p className="text-xs text-slate-500">{d.description}</p>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleActive(d)}
                      className={`px-2.5 py-1 rounded-lg text-[10px] font-bold border cursor-pointer ${
                        d.active
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
                          : 'bg-slate-100 dark:bg-slate-800 text-slate-400 border-slate-700'
                      }`}
                    >
                      {d.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(d.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
