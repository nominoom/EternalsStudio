'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { useUser } from '@clerk/nextjs';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import ReviewModal from '../../components/ReviewModal';
import {
  Briefcase,
  Clock,
  CreditCard,
  CheckCircle2,
  ExternalLink,
  Play,
  FileText,
  XCircle,
  X,
  Upload,
  Building2,
  User,
  Paperclip,
  Loader2,
  Trash2,
  ShoppingBag,
  Download,
  MessageSquare,
  Send,
  Star,
  Coins,
  Plus,
  Mail,
  Printer,
} from 'lucide-react';

interface Attachment {
  id: string;
  name: string;
  url: string;
  size: number;
  type: string;
  uploaded_at: string;
}

interface ProjectNote {
  id: string;
  request_id: string;
  author_name: string;
  author_role: 'client' | 'team' | 'admin';
  message: string;
  created_at: string;
}

interface ClientOrderItem {
  id: string;
  product_name: string;
  price: number;
  download_file_url?: string;
  category?: string;
}

interface ClientOrder {
  id: string;
  user_email: string;
  total_amount: number;
  status: string;
  scope_type?: 'personal' | 'organization';
  organization_name?: string;
  attachments?: Attachment[];
  items?: ClientOrderItem[];
  created_at: string;
}

interface ProjectRequest {
  id: string;
  client_name: string;
  client_email: string;
  client_phone?: string;
  subject: string;
  description: string;
  file_url?: string;
  status: 'pending' | 'awaiting_payment' | 'approved' | 'claimed' | 'completed' | 'cancelled';
  invoice_url?: string;
  invoice_amount?: number;
  download_url?: string;
  deleted_at?: string;
  assigned_to_name?: string;
  scope_type?: 'personal' | 'organization';
  organization_name?: string;
  attachments?: Attachment[];
  notes?: ProjectNote[];
  created_at: string;
}

interface ClientInquiry {
  id: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

export default function ClientPortal() {
  const { user, isLoaded, isSignedIn } = useUser();
  const [requests, setRequests] = useState<ProjectRequest[]>([]);
  const [orders, setOrders] = useState<ClientOrder[]>([]);
  const [inquiries, setInquiries] = useState<ClientInquiry[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [verifying, setVerifying] = useState<boolean>(false);
  const [bannerNotice, setBannerNotice] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const [scopeFilter, setScopeFilter] = useState<'all' | 'personal' | 'organization'>('all');
  const [portalTab, setPortalTab] = useState<'all' | 'requests' | 'orders' | 'inquiries'>('all');
  const [uploadingId, setUploadingId] = useState<string | null>(null);

  // Per-project note composer state
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});
  const [sendingNoteId, setSendingNoteId] = useState<string | null>(null);

  // Modals
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [newReqModalOpen, setNewReqModalOpen] = useState(false);
  const [receiptOrder, setReceiptOrder] = useState<ClientOrder | null>(null);

  // In-Portal Quick Request Form State
  const [newReqForm, setNewReqForm] = useState({
    subject: '',
    serviceCategory: 'Branding & Visual Identity',
    budget: '$250 – $500',
    timeline: '1–2 Weeks',
    scopeType: 'personal' as 'personal' | 'organization',
    organizationName: '',
    fileUrl: '',
    description: '',
  });
  const [submittingNewReq, setSubmittingNewReq] = useState(false);

  const fetchPortalData = useCallback(async () => {
    try {
      const res = await fetch('/api/client/portal', { cache: 'no-store' });
      const data = await res.json();

      const localRequests: ProjectRequest[] =
        typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('localCustomRequests') || '[]')
          : [];
      const deletedIds: string[] =
        typeof window !== 'undefined'
          ? JSON.parse(localStorage.getItem('clientDeletedRequestIds') || '[]')
          : [];

      const serverReqs: ProjectRequest[] = Array.isArray(data.requests) ? data.requests : [];
      const mergedReqs = [...serverReqs];
      for (const lr of localRequests) {
        if (!mergedReqs.some((r) => r.id === lr.id) && !deletedIds.includes(lr.id)) {
          mergedReqs.push(lr);
        }
      }

      setRequests(
        mergedReqs.filter((r) => r.status !== 'cancelled' && !r.deleted_at && !deletedIds.includes(r.id))
      );
      setOrders(Array.isArray(data.orders) ? data.orders : []);
      setInquiries(Array.isArray(data.inquiries) ? data.inquiries : []);
    } catch (err) {
      console.error('Failed to fetch client portal data:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      window.location.href = `/sign-in?redirect_url=${encodeURIComponent(window.location.href)}`;
      return;
    }

    const urlParams = new URLSearchParams(window.location.search);
    const mockPayment = urlParams.get('mock_payment') === 'true';
    const requestId = urlParams.get('request_id');
    const success = urlParams.get('success') === 'true';
    const sessionId = urlParams.get('session_id');

    async function handlePaymentRedirects() {
      if (mockPayment && requestId) {
        setVerifying(true);
        try {
          const response = await fetch('/api/checkout/verify-mock', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ requestId }),
          });
          const data = await response.json();
          if (response.ok && data.success) {
            setBannerNotice({
              type: 'success',
              text: 'Invoice payment verified! Your project is now approved and assigned to the Team Portal queue.',
            });
          } else {
            setBannerNotice({ type: 'error', text: data.error || 'Mock payment verification failed.' });
          }
        } catch {
          setBannerNotice({ type: 'error', text: 'Could not verify payment.' });
        } finally {
          setVerifying(false);
          window.history.replaceState({}, document.title, window.location.pathname);
          fetchPortalData();
        }
      } else if (success && sessionId) {
        setVerifying(true);
        try {
          const response = await fetch('/api/checkout/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ sessionId }),
          });
          const data = await response.json();
          if (response.ok && data.success) {
            setBannerNotice({
              type: 'success',
              text: 'Stripe invoice payment confirmed! Your project has entered active studio production.',
            });
          } else {
            setBannerNotice({ type: 'error', text: data.error || 'Payment verification warning.' });
          }
        } catch {
          setBannerNotice({ type: 'error', text: 'Error verifying payment.' });
        } finally {
          setVerifying(false);
          window.history.replaceState({}, document.title, window.location.pathname);
          fetchPortalData();
        }
      } else {
        fetchPortalData();
      }
    }

    handlePaymentRedirects();
  }, [isLoaded, isSignedIn, fetchPortalData]);

  const handleFileUpload = async (targetId: string, file: File) => {
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setBannerNotice({ type: 'error', text: 'File exceeds the 10MB portal upload limit.' });
      return;
    }

    setUploadingId(targetId);
    try {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = async () => {
        const res = await fetch('/api/upload', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            requestId: targetId,
            fileName: file.name,
            fileData: reader.result as string,
            fileSize: file.size,
            fileType: file.type,
          }),
        });
        const data = await res.json();
        if (res.ok && data.attachment) {
          setRequests((prev) =>
            prev.map((req) =>
              req.id === targetId
                ? { ...req, attachments: [data.attachment, ...(req.attachments || [])] }
                : req
            )
          );
          setBannerNotice({ type: 'success', text: `Attached "${file.name}" to your project.` });
        } else {
          setBannerNotice({ type: 'error', text: data.error || 'Upload failed.' });
        }
        setUploadingId(null);
      };
    } catch {
      setUploadingId(null);
    }
  };

  const handleSendProjectNote = async (requestId: string) => {
    const text = (noteDrafts[requestId] || '').trim();
    if (!text) return;
    setSendingNoteId(requestId);
    try {
      const res = await fetch('/api/client/portal', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId, message: text }),
      });
      const data = await res.json();
      if (res.ok && data.note) {
        setRequests((prev) =>
          prev.map((r) =>
            r.id === requestId ? { ...r, notes: [...(r.notes || []), data.note] } : r
          )
        );
        setNoteDrafts((prev) => ({ ...prev, [requestId]: '' }));
      }
    } finally {
      setSendingNoteId(null);
    }
  };

  const handleCreateQuickRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setSubmittingNewReq(true);
    try {
      const email = user.emailAddresses?.[0]?.emailAddress || '';
      const name = [user.firstName, user.lastName].filter(Boolean).join(' ') || email.split('@')[0];

      const res = await fetch('/api/requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          clientName: name,
          clientEmail: email,
          subject:
            newReqForm.scopeType === 'organization' && newReqForm.organizationName
              ? `[${newReqForm.organizationName}] ${newReqForm.subject}`
              : newReqForm.subject,
          description: newReqForm.description,
          serviceCategory: newReqForm.serviceCategory,
          budget: newReqForm.budget,
          timeline: newReqForm.timeline,
          scopeType: newReqForm.scopeType,
          organizationName: newReqForm.scopeType === 'organization' ? newReqForm.organizationName : '',
          fileUrl: newReqForm.fileUrl,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not submit request');

      setNewReqModalOpen(false);
      setNewReqForm({
        subject: '',
        serviceCategory: 'Branding & Visual Identity',
        budget: '$250 – $500',
        timeline: '1–2 Weeks',
        scopeType: 'personal',
        organizationName: '',
        fileUrl: '',
        description: '',
      });
      setBannerNotice({ type: 'success', text: 'New project request submitted to Eternals Studio!' });
      fetchPortalData();
    } catch (err: any) {
      setBannerNotice({ type: 'error', text: err.message });
    } finally {
      setSubmittingNewReq(false);
    }
  };

  const handleDeleteRequest = async (req: ProjectRequest) => {
    if (!confirm(`Remove "${req.subject}" from your portal?`)) return;
    setRequests((prev) => prev.filter((r) => r.id !== req.id));
    try {
      const deleted = JSON.parse(localStorage.getItem('clientDeletedRequestIds') || '[]');
      if (!deleted.includes(req.id)) {
        localStorage.setItem('clientDeletedRequestIds', JSON.stringify([...deleted, req.id]));
      }
    } catch {}
    await fetch('/api/requests/delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId: req.id }),
    }).catch(() => {});
  };

  if (!isLoaded || loading || verifying) {
    return (
      <>
        <Navbar />
        <div className="min-h-[70vh] flex items-center justify-center">
          <p className="text-sm font-medium text-slate-500 animate-pulse">
            {verifying ? 'Verifying Stripe payment...' : 'Loading Client Portal...'}
          </p>
        </div>
        <Footer />
      </>
    );
  }

  const filterByScope = <T extends { scope_type?: string }>(items: T[]) =>
    items.filter((item) => {
      if (scopeFilter === 'personal') return item.scope_type !== 'organization';
      if (scopeFilter === 'organization') return item.scope_type === 'organization';
      return true;
    });

  const visibleRequests = filterByScope(requests);
  const visibleOrders = filterByScope(orders);

  const actionNeededCount = requests.filter((r) => r.status === 'awaiting_payment').length;
  const activeCount = requests.filter((r) => ['pending', 'approved', 'claimed'].includes(r.status)).length;
  const totalSpend =
    orders.reduce((s, o) => s + Number(o.total_amount || 0), 0) +
    requests
      .filter((r) => ['approved', 'claimed', 'completed'].includes(r.status))
      .reduce((s, r) => s + Number(r.invoice_amount || 0), 0);
  const loyaltyPoints = Math.floor(totalSpend);

  const renderPipeline = (currentStatus: ProjectRequest['status']) => {
    const stages: { key: ProjectRequest['status']; label: string }[] = [
      { key: 'pending', label: 'Review' },
      { key: 'awaiting_payment', label: 'Quote' },
      { key: 'approved', label: 'Paid' },
      { key: 'claimed', label: 'In Progress' },
      { key: 'completed', label: 'Delivered' },
    ];
    const currentIndex = stages.findIndex((s) => s.key === currentStatus);

    return (
      <div className="flex flex-col sm:flex-row sm:items-center gap-3 sm:gap-2 mt-4 pt-4 border-t border-slate-200/60 dark:border-slate-800">
        {stages.map((stage, idx) => {
          const isDone = idx <= currentIndex;
          const isCurrent = idx === currentIndex;
          return (
            <div key={stage.key} className="flex-1 flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <span
                  className={`h-5 w-5 rounded-full flex items-center justify-center text-[10px] font-bold border ${
                    isDone
                      ? 'bg-teal-500 border-teal-500 text-slate-950'
                      : 'border-slate-300 dark:border-slate-700 text-slate-400'
                  } ${isCurrent ? 'ring-4 ring-teal-500/20' : ''}`}
                >
                  {isDone ? '✓' : idx + 1}
                </span>
                <span
                  className={`text-[11px] font-semibold ${
                    isCurrent
                      ? 'text-teal-600 dark:text-teal-400 font-bold'
                      : isDone
                        ? 'text-slate-800 dark:text-slate-200'
                        : 'text-slate-400'
                  }`}
                >
                  {stage.label}
                </span>
              </div>
              {idx < stages.length - 1 && (
                <div
                  className={`hidden sm:block flex-1 h-0.5 ${
                    idx < currentIndex ? 'bg-teal-500' : 'bg-slate-200 dark:bg-slate-800'
                  }`}
                />
              )}
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <>
      <Navbar />

      <main className="flex-1 py-12 px-6 sm:px-8">
        <div className="mx-auto max-w-7xl space-y-8">
          {/* Header */}
          <section className="flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shrink-0">
                <img src="/eternals-logo.jpg" alt="Eternals Studio" className="w-full h-full object-cover" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                  Client Portal
                </h1>
                <p className="text-xs text-slate-500">
                  Signed in as{' '}
                  <strong className="text-slate-700 dark:text-slate-300">
                    {user?.emailAddresses?.[0]?.emailAddress}
                  </strong>
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setReviewModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-amber-500/40 text-xs font-semibold cursor-pointer"
              >
                <Star size={14} className="text-amber-400" />
                <span>Leave a Review</span>
              </button>
              <button
                type="button"
                onClick={() => setNewReqModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shadow-sm cursor-pointer"
              >
                <Plus size={14} />
                <span>New Project Request</span>
              </button>
            </div>
          </section>

          {/* Notice Banner */}
          {bannerNotice && (
            <div
              className={`p-4 rounded-2xl border flex items-center justify-between gap-4 text-xs font-semibold ${
                bannerNotice.type === 'success'
                  ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-500'
                  : 'bg-red-500/10 border-red-500/30 text-red-500'
              }`}
            >
              <span>{bannerNotice.text}</span>
              <button onClick={() => setBannerNotice(null)} className="cursor-pointer">
                <X size={15} />
              </button>
            </div>
          )}

          {/* KPI Overview Strip */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="studio-card rounded-2xl p-5 flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Active Projects
                </span>
                <div className="text-2xl font-bold text-slate-950 dark:text-white mt-1">
                  {activeCount}
                </div>
              </div>
              <div className="h-10 w-10 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center">
                <Briefcase size={18} />
              </div>
            </div>

            <div className="studio-card rounded-2xl p-5 flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Quotes Ready
                </span>
                <div className="text-2xl font-bold text-blue-500 mt-1">{actionNeededCount}</div>
              </div>
              <div className="h-10 w-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center">
                <CreditCard size={18} />
              </div>
            </div>

            <div className="studio-card rounded-2xl p-5 flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Store Purchases
                </span>
                <div className="text-2xl font-bold text-slate-950 dark:text-white mt-1">
                  {orders.length}
                </div>
              </div>
              <div className="h-10 w-10 rounded-xl bg-indigo-500/10 text-indigo-400 flex items-center justify-center">
                <ShoppingBag size={18} />
              </div>
            </div>

            <Link
              href="/partners"
              className="studio-card rounded-2xl p-5 flex items-center justify-between hover:border-teal-500/40 transition-colors"
            >
              <div>
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Loyalty Points
                </span>
                <div className="text-2xl font-bold text-teal-600 dark:text-teal-400 mt-1">
                  {loyaltyPoints} pts
                </div>
              </div>
              <div className="h-10 w-10 rounded-xl bg-amber-500/10 text-amber-400 flex items-center justify-center">
                <Coins size={18} />
              </div>
            </Link>
          </section>

          {/* Tabs + Scope Filter Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/70 dark:border-slate-800 pb-3">
            <div className="flex items-center gap-2 overflow-x-auto">
              {[
                { id: 'all', label: 'Overview' },
                { id: 'requests', label: `Custom Projects (${visibleRequests.length})` },
                { id: 'orders', label: `Store Downloads (${visibleOrders.length})` },
                { id: 'inquiries', label: `Inquiries (${inquiries.length})` },
              ].map((t) => (
                <button
                  key={t.id}
                  onClick={() => setPortalTab(t.id as any)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                    portalTab === t.id
                      ? 'bg-slate-900 text-white dark:bg-teal-500 dark:text-slate-950'
                      : 'text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-900'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200/60 dark:border-slate-800 self-start sm:self-auto">
              {(['all', 'personal', 'organization'] as const).map((sc) => (
                <button
                  key={sc}
                  onClick={() => setScopeFilter(sc)}
                  className={`px-3 py-1 rounded-lg text-xs font-semibold capitalize cursor-pointer ${
                    scopeFilter === sc
                      ? 'bg-white dark:bg-slate-900 text-teal-600 dark:text-teal-400 shadow-xs'
                      : 'text-slate-500'
                  }`}
                >
                  {sc}
                </button>
              ))}
            </div>
          </div>

          {/* SECTION 1: Custom Project Requests */}
          {(portalTab === 'all' || portalTab === 'requests') && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Briefcase size={18} className="text-teal-500" />
                <span>Custom Project Pipeline</span>
              </h2>

              {visibleRequests.length === 0 ? (
                <div className="studio-card rounded-2xl p-12 text-center space-y-3">
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    No active custom projects yet.
                  </p>
                  <p className="text-xs text-slate-500">
                    Submit a project brief to receive a quote, pay invoices, exchange notes, and download final files.
                  </p>
                  <button
                    onClick={() => setNewReqModalOpen(true)}
                    className="mt-1 px-4 py-2 rounded-xl bg-teal-500 text-slate-950 text-xs font-bold cursor-pointer"
                  >
                    Create First Project Request
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {visibleRequests.map((req) => (
                    <div key={req.id} className="studio-card rounded-2xl p-6 space-y-4">
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3 className="font-bold text-base text-slate-900 dark:text-white">
                              {req.subject}
                            </h3>
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                              {req.scope_type === 'organization' ? (
                                <>
                                  <Building2 size={10} />
                                  <span>{req.organization_name || 'Organization'}</span>
                                </>
                              ) : (
                                <>
                                  <User size={10} />
                                  <span>Personal</span>
                                </>
                              )}
                            </span>
                          </div>
                          <span className="text-[11px] text-slate-400">
                            Submitted {new Date(req.created_at).toLocaleDateString()}
                            {req.assigned_to_name ? ` • Assigned to ${req.assigned_to_name}` : ''}
                          </span>
                        </div>

                        <div className="flex items-center gap-3">
                          {req.invoice_amount && (
                            <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                              ${Number(req.invoice_amount).toFixed(2)}
                            </span>
                          )}
                          <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-teal-500/10 text-teal-600 dark:text-teal-400 border border-teal-500/20 capitalize">
                            {req.status.replace('_', ' ')}
                          </span>
                          <button
                            onClick={() => handleDeleteRequest(req)}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                            title="Remove from portal"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>

                      <p className="text-xs leading-relaxed text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                        {req.description}
                      </p>

                      {/* Action Callouts: Pay Quote or Download Deliverables */}
                      {req.status === 'awaiting_payment' && req.invoice_url && (
                        <div className="p-4 rounded-xl bg-blue-500/10 border border-blue-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <CreditCard size={20} className="text-blue-500 shrink-0" />
                            <div>
                              <span className="text-xs font-bold text-slate-900 dark:text-white block">
                                Custom Quote Ready — ${Number(req.invoice_amount || 0).toFixed(2)}
                              </span>
                              <span className="text-[11px] text-slate-500">
                                Complete Stripe checkout to kick off studio production immediately.
                              </span>
                            </div>
                          </div>
                          <a
                            href={req.invoice_url}
                            className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs text-center shrink-0"
                          >
                            Pay Invoice Now
                          </a>
                        </div>
                      )}

                      {req.status === 'completed' && (
                        <div className="p-4 rounded-xl bg-emerald-500/10 border border-emerald-500/25 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                          <div className="flex items-center gap-3">
                            <CheckCircle2 size={20} className="text-emerald-500 shrink-0" />
                            <div>
                              <span className="text-xs font-bold text-slate-900 dark:text-white block">
                                Project Completed!
                              </span>
                              <span className="text-[11px] text-slate-500">
                                Your deliverables are ready. We’d appreciate a quick review!
                              </span>
                            </div>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            {req.download_url && (
                              <a
                                href={req.download_url}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 text-slate-950 font-bold text-xs"
                              >
                                <Download size={13} />
                                <span>Download Deliverables</span>
                              </a>
                            )}
                            <button
                              type="button"
                              onClick={() => setReviewModalOpen(true)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-emerald-500/40 text-emerald-500 font-bold text-xs cursor-pointer"
                            >
                              <Star size={13} />
                              <span>Leave Review</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* Attachments & Upload */}
                      <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 space-y-2.5">
                        <div className="flex items-center justify-between flex-wrap gap-2">
                          <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                            <Paperclip size={13} className="text-teal-500" />
                            <span>Files &amp; References ({req.attachments?.length || 0})</span>
                          </span>
                          <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500/10 hover:bg-teal-500/20 text-teal-600 dark:text-teal-400 border border-teal-500/25 text-xs font-bold cursor-pointer">
                            {uploadingId === req.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Upload size={12} />
                            )}
                            <span>Upload File</span>
                            <input
                              type="file"
                              className="hidden"
                              disabled={uploadingId === req.id}
                              onChange={(e) => {
                                const f = e.target.files?.[0];
                                if (f) handleFileUpload(req.id, f);
                              }}
                            />
                          </label>
                        </div>

                        {req.file_url && (
                          <a
                            href={req.file_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-500 hover:underline"
                          >
                            <FileText size={12} />
                            <span>External Brief Link</span>
                            <ExternalLink size={11} />
                          </a>
                        )}

                        {req.attachments && req.attachments.length > 0 && (
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            {req.attachments.map((att) => (
                              <a
                                key={att.id}
                                href={att.url}
                                download={att.name}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="flex items-center justify-between px-3 py-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/70 dark:border-slate-800 text-xs hover:border-teal-500/40"
                              >
                                <span className="truncate font-medium">{att.name}</span>
                                <Download size={12} className="text-teal-500 shrink-0 ml-2" />
                              </a>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Project Messages / Revision Notes Thread */}
                      <div className="pt-3 border-t border-slate-200/60 dark:border-slate-800 space-y-2.5">
                        <span className="text-xs font-bold text-slate-700 dark:text-slate-300 flex items-center gap-1.5">
                          <MessageSquare size={13} className="text-teal-500" />
                          <span>Project Updates &amp; Revision Notes ({req.notes?.length || 0})</span>
                        </span>

                        {req.notes && req.notes.length > 0 && (
                          <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                            {req.notes.map((n) => (
                              <div
                                key={n.id}
                                className={`p-3 rounded-xl text-xs border ${
                                  n.author_role === 'client'
                                    ? 'bg-slate-50 dark:bg-slate-950 border-slate-200/70 dark:border-slate-800'
                                    : 'bg-teal-500/5 border-teal-500/20'
                                }`}
                              >
                                <div className="flex items-center justify-between gap-2 mb-1">
                                  <span className="font-bold text-slate-900 dark:text-slate-100">
                                    {n.author_name}{' '}
                                    <span className="font-mono text-[9px] uppercase text-teal-500 ml-1">
                                      {n.author_role}
                                    </span>
                                  </span>
                                  <span className="text-[10px] text-slate-400">
                                    {new Date(n.created_at).toLocaleString()}
                                  </span>
                                </div>
                                <p className="text-slate-600 dark:text-slate-300 whitespace-pre-wrap">
                                  {n.message}
                                </p>
                              </div>
                            ))}
                          </div>
                        )}

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={noteDrafts[req.id] || ''}
                            onChange={(e) =>
                              setNoteDrafts((prev) => ({ ...prev, [req.id]: e.target.value }))
                            }
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleSendProjectNote(req.id);
                              }
                            }}
                            placeholder="Post a note, question, or revision request for the studio team..."
                            className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs focus:outline-none focus:border-teal-500"
                          />
                          <button
                            type="button"
                            disabled={sendingNoteId === req.id || !(noteDrafts[req.id] || '').trim()}
                            onClick={() => handleSendProjectNote(req.id)}
                            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 dark:bg-teal-500 text-white dark:text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-50"
                          >
                            {sendingNoteId === req.id ? (
                              <Loader2 size={12} className="animate-spin" />
                            ) : (
                              <Send size={12} />
                            )}
                            <span>Send</span>
                          </button>
                        </div>
                      </div>

                      {renderPipeline(req.status)}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* SECTION 2: Store Purchases & Instant Digital Downloads */}
          {(portalTab === 'all' || portalTab === 'orders') && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <ShoppingBag size={18} className="text-teal-500" />
                <span>Store Purchases &amp; Digital Deliverables</span>
              </h2>

              {visibleOrders.length === 0 ? (
                <div className="studio-card rounded-2xl p-10 text-center space-y-3">
                  <p className="text-sm font-semibold text-slate-600 dark:text-slate-300">
                    No store purchases yet.
                  </p>
                  <Link
                    href="/store"
                    className="inline-block px-4 py-2 rounded-xl bg-teal-500 text-slate-950 text-xs font-bold"
                  >
                    Explore Digital Store
                  </Link>
                </div>
              ) : (
                <div className="space-y-4">
                  {visibleOrders.map((ord) => (
                    <div key={ord.id} className="studio-card rounded-2xl p-6 space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200/60 dark:border-slate-800 pb-3">
                        <div className="flex items-center gap-2.5 flex-wrap">
                          <span className="font-mono text-xs font-bold text-slate-800 dark:text-slate-200">
                            Order #{ord.id.slice(0, 8)}
                          </span>
                          <span className="text-[11px] text-slate-400">
                            {new Date(ord.created_at).toLocaleDateString()}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
                            {ord.status}
                          </span>
                        </div>
                        <div className="flex items-center gap-3">
                          <span className="font-mono text-sm font-bold text-slate-900 dark:text-white">
                            ${Number(ord.total_amount).toFixed(2)}
                          </span>
                          <button
                            type="button"
                            onClick={() => setReceiptOrder(ord)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 text-xs font-semibold hover:border-teal-500/40 cursor-pointer"
                          >
                            <Printer size={12} />
                            <span>Receipt</span>
                          </button>
                        </div>
                      </div>

                      {ord.items && ord.items.length > 0 && (
                        <div className="space-y-2">
                          {ord.items.map((it) => (
                            <div
                              key={it.id}
                              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200/60 dark:border-slate-800 text-xs"
                            >
                              <div>
                                <span className="font-bold text-slate-900 dark:text-white block">
                                  {it.product_name}
                                </span>
                                <span className="text-[11px] text-slate-400">
                                  ${Number(it.price).toFixed(2)}
                                </span>
                              </div>
                              {it.download_file_url ? (
                                <a
                                  href={it.download_file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-500 text-slate-950 font-bold text-xs"
                                >
                                  <Download size={12} />
                                  <span>Download</span>
                                </a>
                              ) : (
                                <span className="text-[11px] text-slate-400">Delivered via Email</span>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}

          {/* SECTION 3: Submitted Inquiries */}
          {(portalTab === 'all' || portalTab === 'inquiries') && (
            <section className="space-y-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-white flex items-center gap-2">
                <Mail size={18} className="text-teal-500" />
                <span>My Support &amp; Business Inquiries</span>
              </h2>

              {inquiries.length === 0 ? (
                <div className="studio-card rounded-2xl p-8 text-center text-xs text-slate-500">
                  No general inquiries submitted from this email address yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {inquiries.map((inq) => (
                    <div key={inq.id} className="studio-card rounded-2xl p-5 space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-bold text-sm text-slate-900 dark:text-white truncate">
                          {inq.subject}
                        </h3>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 dark:bg-slate-800 text-teal-500">
                          {inq.status || 'unread'}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 dark:text-slate-400 line-clamp-3 whitespace-pre-wrap">
                        {inq.message}
                      </p>
                      <span className="text-[10px] text-slate-400 block">
                        Sent {new Date(inq.created_at).toLocaleDateString()}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          )}
        </div>
      </main>

      {/* In-Portal Quick Project Request Modal */}
      {newReqModalOpen && (
        <div
          className="fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setNewReqModalOpen(false)}
        >
          <div
            className="w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200/70 dark:border-slate-800">
              <h3 className="font-bold text-base text-slate-900 dark:text-white">
                New Custom Project Request
              </h3>
              <button
                onClick={() => setNewReqModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>
            <form onSubmit={handleCreateQuickRequest} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Project Title *
                </label>
                <input
                  type="text"
                  required
                  value={newReqForm.subject}
                  onChange={(e) => setNewReqForm({ ...newReqForm, subject: e.target.value })}
                  placeholder="e.g. Custom Brand Identity & Animated Stream Kit"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-sm focus:outline-none focus:border-teal-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Discipline
                  </label>
                  <select
                    value={newReqForm.serviceCategory}
                    onChange={(e) =>
                      setNewReqForm({ ...newReqForm, serviceCategory: e.target.value })
                    }
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs"
                  >
                    <option>Branding &amp; Visual Identity</option>
                    <option>Web App &amp; Storefront</option>
                    <option>Motion &amp; Broadcast Pack</option>
                    <option>3D Modeling &amp; Renders</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-500 mb-1">
                    Budget Range
                  </label>
                  <select
                    value={newReqForm.budget}
                    onChange={(e) => setNewReqForm({ ...newReqForm, budget: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs"
                  >
                    <option>Under $250</option>
                    <option>$250 – $500</option>
                    <option>$500 – $1,500</option>
                    <option>$1,500+</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setNewReqForm({ ...newReqForm, scopeType: 'personal' })}
                  className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    newReqForm.scopeType === 'personal'
                      ? 'bg-teal-500 text-slate-950 border-teal-500'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  Personal
                </button>
                <button
                  type="button"
                  onClick={() => setNewReqForm({ ...newReqForm, scopeType: 'organization' })}
                  className={`py-2 rounded-xl text-xs font-bold border cursor-pointer ${
                    newReqForm.scopeType === 'organization'
                      ? 'bg-teal-500 text-slate-950 border-teal-500'
                      : 'border-slate-200 dark:border-slate-800 text-slate-500'
                  }`}
                >
                  Organization
                </button>
              </div>

              {newReqForm.scopeType === 'organization' && (
                <input
                  type="text"
                  required
                  value={newReqForm.organizationName}
                  onChange={(e) =>
                    setNewReqForm({ ...newReqForm, organizationName: e.target.value })
                  }
                  placeholder="Organization / Clan / Company Name"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs"
                />
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Reference Link (Optional)
                </label>
                <input
                  type="text"
                  value={newReqForm.fileUrl}
                  onChange={(e) => setNewReqForm({ ...newReqForm, fileUrl: e.target.value })}
                  placeholder="https://drive.google.com/... or Figma link"
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-500 mb-1">
                  Project Scope &amp; Deliverables *
                </label>
                <textarea
                  rows={4}
                  required
                  value={newReqForm.description}
                  onChange={(e) => setNewReqForm({ ...newReqForm, description: e.target.value })}
                  placeholder="Describe your vision, deliverables, formats, and goals..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingNewReq}
                className="w-full py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {submittingNewReq ? 'Submitting...' : 'Submit Project Request'}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Printable Order Receipt Modal */}
      {receiptOrder && (
        <div
          className="fixed inset-0 z-[120] bg-slate-950/75 backdrop-blur-md flex items-center justify-center p-4"
          onClick={() => setReceiptOrder(null)}
        >
          <div
            className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 space-y-5 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200/70 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-base">Eternals Studio — Receipt</h3>
                <p className="font-mono text-[11px] text-slate-400">
                  Order #{receiptOrder.id.slice(0, 12)}
                </p>
              </div>
              <button onClick={() => setReceiptOrder(null)} className="text-slate-400 cursor-pointer">
                <X size={18} />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-slate-500">Billed To:</span>
                <span className="font-semibold">{receiptOrder.user_email}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Date:</span>
                <span>{new Date(receiptOrder.created_at).toLocaleString()}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">License Scope:</span>
                <span className="capitalize">
                  {receiptOrder.scope_type || 'personal'}
                  {receiptOrder.organization_name ? ` (${receiptOrder.organization_name})` : ''}
                </span>
              </div>
            </div>
            <div className="border-t border-slate-200/70 dark:border-slate-800 pt-3 space-y-1.5 text-xs">
              {(receiptOrder.items || []).map((it) => (
                <div key={it.id} className="flex justify-between">
                  <span>{it.product_name}</span>
                  <span className="font-mono font-bold">${Number(it.price).toFixed(2)}</span>
                </div>
              ))}
              <div className="flex justify-between pt-2 border-t border-slate-200/70 dark:border-slate-800 font-bold text-sm">
                <span>Total Paid</span>
                <span className="font-mono">${Number(receiptOrder.total_amount).toFixed(2)}</span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => window.print()}
              className="w-full py-2.5 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer size={14} />
              <span>Print / Save PDF Receipt</span>
            </button>
          </div>
        </div>
      )}

      <ReviewModal isOpen={reviewModalOpen} onClose={() => setReviewModalOpen(false)} />

      <Footer />
    </>
  );
}
