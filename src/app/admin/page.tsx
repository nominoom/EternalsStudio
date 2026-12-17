'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useUser } from '@clerk/nextjs';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import SiteBuilderTab from '../../components/SiteBuilderTab';
import ProductEditorModal from '../../components/ProductEditorModal';
import DiscountManagerModal from '../../components/DiscountManagerModal';
import PortfolioEditorModal from '../../components/PortfolioEditorModal';
import MediaRenderer from '../../components/MediaRenderer';
import { Product, getProductPricing } from '../../lib/catalog';
import { PortfolioProject } from '../../lib/portfolioCatalog';
import {
  ShieldAlert,
  DollarSign,
  ListOrdered,
  Mail,
  Activity,
  Terminal as TerminalIcon,
  Play,
  Loader2,
  Search,
  ChevronRight,
  ChevronDown,
  Check,
  Copy,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Info,
  Briefcase,
  Trash2,
  RotateCcw,
  Sparkles,
  ShoppingBag,
  Layers,
  Tag,
  Edit3,
  Plus,
  Star,
  Clock,
  Radio,
  Download,
  Calculator,
  ExternalLink,
  Award,
  Link2,
  Menu,
  X,
  RefreshCw,
  ArrowUpRight,
} from 'lucide-react';

interface Order {
  id: string;
  user_email: string;
  total_amount: number;
  status: string;
  created_at: string;
}

interface Message {
  id: string;
  name: string;
  email: string;
  subject: string;
  message: string;
  status: string;
  created_at: string;
}

interface SystemEvent {
  id: string;
  event_key: string;
  category: 'deployment' | 'stripe' | 'quickbooks' | 'database' | 'auth' | 'contact';
  status: 'info' | 'success' | 'warning' | 'error';
  message: string;
  metadata?: Record<string, unknown> | null;
  created_at: string;
}

type AdminTab =
  | 'requests'
  | 'products'
  | 'portfolio'
  | 'accounting'
  | 'timesheets'
  | 'messages'
  | 'reviews'
  | 'orders'
  | 'logs'
  | 'site-builder';

function formatHours(seconds: number): string {
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  return `${h}h ${m}m`;
}

function downloadCsv(filename: string, headers: string[], rows: (string | number)[][]) {
  const escape = (val: string | number) => {
    const str = String(val ?? '');
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };
  const csv = [headers.map(escape).join(','), ...rows.map((r) => r.map(escape).join(','))].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export default function AdminDashboard() {
  const { user, isLoaded } = useUser();
  const [activeTab, setActiveTab] = useState<AdminTab>('requests');

  // Core Admin Datasets
  const [orders, setOrders] = useState<Order[]>([]);
  const [messages, setMessages] = useState<Message[]>([]);
  const [events, setEvents] = useState<SystemEvent[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [deletedRequests, setDeletedRequests] = useState<any[]>([]);
  const [partnerApps, setPartnerApps] = useState<any[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [portfolioItems, setPortfolioItems] = useState<PortfolioProject[]>([]);
  const [reviews, setReviews] = useState<any[]>([]);
  const [accounting, setAccounting] = useState<any>(null);
  const [onlineSessions, setOnlineSessions] = useState<any[]>([]);
  const [timesheetLogs, setTimesheetLogs] = useState<any[]>([]);

  const [loading, setLoading] = useState<boolean>(true);
  const [sidebarOpen, setSidebarOpen] = useState<boolean>(false);
  const [refreshing, setRefreshing] = useState<boolean>(false);
  const [requestsView, setRequestsView] = useState<'active' | 'deleted'>('active');
  const [quoteAmounts, setQuoteAmounts] = useState<Record<string, string>>({});

  // Modals for Products, Discounts, Portfolio
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [discountModalOpen, setDiscountModalOpen] = useState(false);
  const [portfolioModalOpen, setPortfolioModalOpen] = useState(false);
  const [editingPortfolio, setEditingPortfolio] = useState<PortfolioProject | null>(null);

  // Accounting Entry Form
  const [accForm, setAccForm] = useState({
    type: 'expense' as 'income' | 'expense' | 'payout',
    category: 'Software & Hosting',
    description: '',
    amount: '',
    counterparty: '',
    date: new Date().toISOString().slice(0, 10),
  });
  const [savingAcc, setSavingAcc] = useState(false);

  // Search & Filter State
  const [catalogSearch, setCatalogSearch] = useState('');
  const [portfolioSearch, setPortfolioSearch] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [expandedEventId, setExpandedEventId] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Message Reply & Filter State
  const [messageFilter, setMessageFilter] = useState<'all' | 'unread' | 'read' | 'replied'>('all');
  const [replyingMessage, setReplyingMessage] = useState<Message | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Deploy Simulation State
  const [isDeploying, setIsDeploying] = useState(false);
  const [deployProgress, setDeployProgress] = useState(0);
  const [deployLogs, setDeployLogs] = useState<string[]>([]);
  const terminalEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (terminalEndRef.current) {
      terminalEndRef.current.scrollIntoView({ behavior: 'smooth' });
    }
  }, [deployLogs]);

  const fetchAllAdminData = useCallback(async () => {
    try {
      const [coreRes, prodRes, portRes, revRes, accRes, tsRes] = await Promise.all([
        fetch('/api/admin/data', { cache: 'no-store' }),
        fetch('/api/products', { cache: 'no-store' }),
        fetch('/api/portfolio', { cache: 'no-store' }),
        fetch('/api/reviews', { cache: 'no-store' }),
        fetch('/api/admin/accounting', { cache: 'no-store' }),
        fetch('/api/team/timesheet', { cache: 'no-store' }),
      ]);

      if (coreRes.ok) {
        const core = await coreRes.json();
        setOrders(core.orders || []);
        setMessages(core.messages || []);
        setEvents(core.events || []);
        setRequests(core.requests || []);
        setDeletedRequests(core.deletedRequests || []);
        setPartnerApps(core.partnerApplications || []);
      }
      if (prodRes.ok) {
        const pd = await prodRes.json();
        setProducts(pd.products || []);
      }
      if (portRes.ok) {
        const pt = await portRes.json();
        setPortfolioItems(pt.projects || []);
      }
      if (revRes.ok) {
        const rv = await revRes.json();
        setReviews(rv.reviews || []);
      }
      if (accRes.ok) {
        const ac = await accRes.json();
        setAccounting(ac);
      }
      if (tsRes.ok) {
        const ts = await tsRes.json();
        setOnlineSessions(ts.onlineSessions || []);
        setTimesheetLogs(ts.logs || []);
      }
    } catch (err) {
      console.error('Admin fetch error:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!isLoaded || !user) return;
    if (user.publicMetadata?.role !== 'admin') {
      setLoading(false);
      return;
    }
    fetchAllAdminData();
  }, [user, isLoaded, fetchAllAdminData]);

  if (!isLoaded || loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-[70vh] flex items-center justify-center">
          <p className="text-sm font-medium text-slate-500 animate-pulse">
            Loading Admin Command Center...
          </p>
        </div>
        <Footer />
      </>
    );
  }

  const isAdmin = user?.publicMetadata?.role === 'admin';
  if (!isAdmin) {
    return (
      <>
        <Navbar />
        <div className="min-h-[75vh] flex flex-col items-center justify-center py-12 px-6 text-center">
          <ShieldAlert size={56} className="text-red-500 mb-4" />
          <h1 className="text-2xl font-bold">Access Denied</h1>
          <p className="text-sm text-slate-500 mt-2 max-w-sm">
            Administrator privileges are required to access this workspace.
          </p>
          <Link
            href="/"
            className="mt-6 px-5 py-2.5 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs"
          >
            Return Home
          </Link>
        </div>
        <Footer />
      </>
    );
  }

  const totalRevenue =
    accounting?.summary?.grossIncome ??
    orders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
  const unreadMessages = messages.filter((m) => m.status === 'unread').length;

  const handleSoftDeleteRequest = async (id: string) => {
    if (!confirm('Move this project request to Recycle Bin?')) return;
    await fetch(`/api/admin/requests?id=${encodeURIComponent(id)}`, { method: 'DELETE' });
    fetchAllAdminData();
  };

  const handleRestoreRequest = async (id: string) => {
    await fetch('/api/admin/requests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId: id }),
    });
    fetchAllAdminData();
  };

  const handlePurgeRequest = async (id: string) => {
    if (!confirm('Permanently delete this request? This cannot be undone.')) return;
    await fetch(`/api/admin/requests?id=${encodeURIComponent(id)}&purge=true`, { method: 'DELETE' });
    fetchAllAdminData();
  };

  const handleUpdateRequestStatus = async (requestId: string, status: string) => {
    await fetch('/api/admin/requests', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ requestId, status }),
    });
    fetchAllAdminData();
  };

  const handleUpdateMessageStatus = async (msgId: string, newStatus: string) => {
    setMessages((prev) => prev.map((m) => (m.id === msgId ? { ...m, status: newStatus } : m)));
    await fetch('/api/admin/messages', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: msgId, status: newStatus }),
    }).catch(() => {});
  };

  const handleSendReply = async () => {
    if (!replyingMessage || !replyText.trim()) return;
    setSendingReply(true);
    try {
      const res = await fetch('/api/admin/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: replyingMessage.id,
          toEmail: replyingMessage.email,
          toName: replyingMessage.name,
          subject: replyingMessage.subject,
          replyMessage: replyText,
        }),
      });
      if (res.ok) {
        handleUpdateMessageStatus(replyingMessage.id, 'replied');
        setReplyingMessage(null);
        setReplyText('');
      }
    } finally {
      setSendingReply(false);
    }
  };

  const handleAddAccountingEntry = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!accForm.description.trim() || !accForm.amount) return;
    setSavingAcc(true);
    try {
      const res = await fetch('/api/admin/accounting', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...accForm,
          amount: Number(accForm.amount),
        }),
      });
      if (res.ok) {
        setAccForm((prev) => ({ ...prev, description: '', amount: '', counterparty: '' }));
        await fetchAllAdminData();
      }
    } finally {
      setSavingAcc(false);
    }
  };

  const handleSimulatedDeploy = async () => {
    if (isDeploying) return;
    setIsDeploying(true);
    setDeployProgress(10);
    setDeployLogs([`[${new Date().toLocaleTimeString()}] [INFO] Starting production build pipeline...`]);

    await fetch('/api/admin/deploy', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ step: 'initiated' }),
    }).catch(() => {});

    setTimeout(async () => {
      setDeployProgress(55);
      setDeployLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] [INFO] Compiling Next.js routes...`]);
      await fetch('/api/admin/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: 'building' }),
      }).catch(() => {});
    }, 1200);

    setTimeout(async () => {
      setDeployProgress(100);
      setDeployLogs((prev) => [...prev, `[${new Date().toLocaleTimeString()}] [SUCCESS] Build live on CDN.`]);
      await fetch('/api/admin/deploy', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ step: 'success' }),
      }).catch(() => {});
      setIsDeploying(false);
      fetchAllAdminData();
    }, 3000);
  };

  const filteredEvents = events.filter((ev) => {
    const matchesSearch =
      ev.message.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ev.event_key.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCat = categoryFilter === 'all' || ev.category === categoryFilter;
    const matchesStat = statusFilter === 'all' || ev.status === statusFilter;
    return matchesSearch && matchesCat && matchesStat;
  });

  const sidebarGroups: Array<{
    label: string;
    items: Array<{
      id: AdminTab;
      label: string;
      description: string;
      icon: React.ComponentType<{ size?: number; className?: string }>;
      badge?: number;
      live?: boolean;
    }>;
  }> = [
    {
      label: 'Operations',
      items: [
        {
          id: 'requests',
          label: 'Project Requests',
          description: 'Review incoming briefs, send Stripe quotes, and manage statuses.',
          icon: Briefcase,
          badge: requests.filter((r) => r.status === 'pending').length,
        },
        {
          id: 'messages',
          label: 'Inquiries & Partners',
          description: 'Respond to client messages and review partnership applications.',
          icon: Mail,
          badge: unreadMessages + partnerApps.filter((a) => a.status === 'pending').length,
        },
        {
          id: 'orders',
          label: 'Orders',
          description: 'Track completed digital store purchases and fulfillment.',
          icon: ListOrdered,
          badge: orders.length,
        },
      ],
    },
    {
      label: 'Catalog & Content',
      items: [
        {
          id: 'products',
          label: 'Store & Discounts',
          description: 'Manage store products, 1-of-1 drops, and promotional codes.',
          icon: ShoppingBag,
          badge: products.length,
        },
        {
          id: 'portfolio',
          label: 'Portfolio',
          description: 'Curate case studies, project media, and showcase order.',
          icon: Layers,
          badge: portfolioItems.length,
        },
        {
          id: 'reviews',
          label: 'Reviews',
          description: 'Moderate client testimonials displayed on the studio site.',
          icon: Star,
          badge: reviews.length,
        },
        {
          id: 'site-builder',
          label: 'Visual Builder',
          description: 'Edit homepage sections, team roster, and site copy.',
          icon: Sparkles,
        },
      ],
    },
    {
      label: 'Finance & Team',
      items: [
        {
          id: 'accounting',
          label: 'Accounting',
          description: 'Track revenue, expenses, payouts, and QuickBooks sync.',
          icon: Calculator,
        },
        {
          id: 'timesheets',
          label: 'Team Timesheets',
          description: 'Monitor active studio sessions and logged team hours.',
          icon: Clock,
          badge: onlineSessions.length,
          live: onlineSessions.length > 0,
        },
      ],
    },
    {
      label: 'System',
      items: [
        {
          id: 'logs',
          label: 'Logs & Deploy',
          description: 'Inspect webhook events, audit logs, and deployment status.',
          icon: Activity,
        },
      ],
    },
  ];

  const activeNavMeta =
    sidebarGroups.flatMap((g) => g.items).find((item) => item.id === activeTab) ||
    sidebarGroups[0].items[0];

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await fetchAllAdminData();
    setRefreshing(false);
  };

  // Aggregate weekly hours by team member for Timesheets tab
  const memberHoursMap = new Map<string, { name: string; email: string; seconds: number; sessions: number }>();
  for (const log of timesheetLogs) {
    const prev = memberHoursMap.get(log.user_id) || {
      name: log.user_name,
      email: log.user_email,
      seconds: 0,
      sessions: 0,
    };
    prev.seconds += Number(log.duration_seconds || 0);
    prev.sessions += 1;
    memberHoursMap.set(log.user_id, prev);
  }

  return (
    <>
      <Navbar />

      <div className="flex-1 flex min-h-[calc(100vh-4rem)] bg-[#FAFAFB] dark:bg-[#08090A] text-[#111214] dark:text-[#F5F5F7]">
        {/* Mobile Sidebar Backdrop */}
        {sidebarOpen && (
          <div
            onClick={() => setSidebarOpen(false)}
            className="fixed inset-0 z-40 bg-black/60 backdrop-blur-xs lg:hidden"
            aria-hidden="true"
          />
        )}

        {/* Discord-style Left Sidebar Rail */}
        <aside
          className={`fixed lg:sticky top-16 left-0 z-40 h-[calc(100vh-4rem)] w-64 shrink-0 flex flex-col border-r border-black/[0.08] dark:border-white/[0.08] bg-[#F2F3F5] dark:bg-[#0E0F11] transition-transform duration-200 ${
            sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
          }`}
        >
          {/* Workspace Identity Header */}
          <div className="px-4 py-4 border-b border-black/[0.07] dark:border-white/[0.07] flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="h-8 w-8 rounded-lg overflow-hidden border border-black/[0.08] dark:border-white/[0.1] shrink-0">
                <img
                  src="/eternals-logo.jpg"
                  alt="Eternals Studio"
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="min-w-0">
                <div className="font-display font-semibold text-[14px] leading-tight truncate">
                  Eternals Studio
                </div>
                <div className="text-[11px] text-[#52555E] dark:text-[#A1A1A6] truncate">
                  Admin Console
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-md text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-white cursor-pointer"
              aria-label="Close sidebar"
            >
              <X size={16} />
            </button>
          </div>

          {/* Scrollable Categorized Navigation */}
          <nav aria-label="Admin sections" className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
            {sidebarGroups.map((group) => (
              <div key={group.label} className="space-y-1">
                <div className="px-2.5 pb-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#52555E] dark:text-[#7E8087]">
                  {group.label}
                </div>
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const isActive = activeTab === item.id;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        setActiveTab(item.id);
                        setSidebarOpen(false);
                      }}
                      className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-lg text-[13px] font-medium transition-colors duration-150 cursor-pointer ${
                        isActive
                          ? 'bg-black/[0.07] dark:bg-white/[0.09] text-[#111214] dark:text-[#F5F5F7]'
                          : 'text-[#52555E] dark:text-[#A1A1A6] hover:bg-black/[0.04] dark:hover:bg-white/[0.04] hover:text-[#111214] dark:hover:text-[#F5F5F7]'
                      }`}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <Icon
                          size={15}
                          className={
                            isActive
                              ? 'text-[#00B89C] dark:text-[#00E5C3] shrink-0'
                              : 'text-[#52555E] dark:text-[#7E8087] shrink-0'
                          }
                        />
                        <span className="truncate">{item.label}</span>
                      </span>

                      {item.badge !== undefined && item.badge > 0 && (
                        <span
                          className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md text-[11px] font-mono shrink-0 ${
                            item.live
                              ? 'bg-[#00E5C3]/15 text-[#00B89C] dark:text-[#00E5C3]'
                              : isActive
                                ? 'bg-black/[0.08] dark:bg-white/[0.12] text-[#111214] dark:text-[#F5F5F7]'
                                : 'bg-black/[0.05] dark:bg-white/[0.06] text-[#52555E] dark:text-[#A1A1A6]'
                          }`}
                        >
                          {item.live && <span className="h-1.5 w-1.5 rounded-full bg-[#00E5C3]" />}
                          {item.badge}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            ))}
          </nav>

          {/* Bottom Shortcuts & Signed-in User Bar */}
          <div className="border-t border-black/[0.07] dark:border-white/[0.07] p-3 space-y-2 bg-[#EAECEF]/60 dark:bg-[#0B0C0E]">
            <div className="grid grid-cols-2 gap-1.5">
              <Link
                href="/admin/editor"
                className="flex items-center justify-center gap-1.5 px-2.5 py-1.5 rounded-md bg-[#00E5C3] hover:bg-[#19EFD0] text-[#08090A] font-medium text-[12px] transition-colors"
              >
                <Sparkles size={12} />
                <span>Page Editor</span>
              </Link>
              <Link
                href="/team"
                className="flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-md border border-black/[0.09] dark:border-white/[0.1] hover:bg-black/[0.04] dark:hover:bg-white/[0.05] text-[12px] font-medium transition-colors"
              >
                <span>Team Portal</span>
                <ArrowUpRight size={12} />
              </Link>
            </div>

            <div className="flex items-center gap-2.5 px-1.5 pt-1">
              <div className="h-7 w-7 rounded-full overflow-hidden bg-[#171819] border border-black/[0.08] dark:border-white/[0.12] flex items-center justify-center text-[11px] font-semibold text-[#F5F5F7] shrink-0">
                {user?.imageUrl ? (
                  <img
                    src={user.imageUrl}
                    alt={user.fullName || 'Admin'}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  (user?.firstName || 'A').charAt(0).toUpperCase()
                )}
              </div>
              <div className="min-w-0 flex-1">
                <div className="text-[12px] font-medium leading-tight truncate">
                  {user?.fullName || user?.username || 'Administrator'}
                </div>
                <div className="text-[11px] text-[#52555E] dark:text-[#7E8087] truncate">
                  Administrator
                </div>
              </div>
            </div>
          </div>
        </aside>

        {/* Right Workspace Content Area */}
        <main className="flex-1 min-w-0">
          {/* Top Section Header Bar */}
          <div className="sticky top-16 z-30 border-b border-black/[0.08] dark:border-white/[0.08] bg-[#FAFAFB]/90 dark:bg-[#08090A]/90 backdrop-blur-md px-6 sm:px-8 lg:px-10 py-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setSidebarOpen(true)}
                className="lg:hidden flex h-9 w-9 items-center justify-center rounded-lg border border-black/[0.1] dark:border-white/[0.1] text-[#111214] dark:text-[#F5F5F7] cursor-pointer shrink-0"
                aria-label="Open admin navigation"
              >
                <Menu size={17} />
              </button>
              <div className="min-w-0">
                <h1 className="font-display text-[20px] sm:text-[22px] font-semibold tracking-[-0.02em] truncate">
                  {activeNavMeta.label}
                </h1>
                <p className="text-[13px] text-[#52555E] dark:text-[#A1A1A6] truncate">
                  {activeNavMeta.description}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={handleManualRefresh}
                disabled={refreshing}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-black/[0.1] dark:border-white/[0.1] hover:border-black/[0.22] dark:hover:border-white/[0.22] text-[13px] font-medium text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7] transition-colors cursor-pointer disabled:opacity-50"
                title="Refresh admin data"
              >
                <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
                <span className="hidden sm:inline">Refresh</span>
              </button>
            </div>
          </div>

          <div className="px-6 sm:px-8 lg:px-10 py-7 max-w-[1280px] space-y-7">
            {/* Compact Executive KPI Row */}
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
              <div className="rounded-[10px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#111214] px-4 py-3.5">
                <span className="text-[12px] text-[#52555E] dark:text-[#A1A1A6] block">
                  Gross Revenue
                </span>
                <span className="mt-1 block font-mono text-[19px] font-semibold text-[#111214] dark:text-[#F5F5F7]">
                  ${Number(totalRevenue).toFixed(2)}
                </span>
              </div>

              <div className="rounded-[10px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#111214] px-4 py-3.5">
                <span className="text-[12px] text-[#52555E] dark:text-[#A1A1A6] block">
                  Active Requests
                </span>
                <span className="mt-1 block font-mono text-[19px] font-semibold text-[#111214] dark:text-[#F5F5F7]">
                  {requests.length}
                </span>
              </div>

              <div className="rounded-[10px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#111214] px-4 py-3.5">
                <span className="text-[12px] text-[#52555E] dark:text-[#A1A1A6] block">
                  Store Items
                </span>
                <span className="mt-1 block font-mono text-[19px] font-semibold text-[#111214] dark:text-[#F5F5F7]">
                  {products.length}
                </span>
              </div>

              <div className="rounded-[10px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#111214] px-4 py-3.5">
                <span className="text-[12px] text-[#52555E] dark:text-[#A1A1A6] block">
                  Unread Inbox
                </span>
                <span className="mt-1 block font-mono text-[19px] font-semibold text-[#111214] dark:text-[#F5F5F7]">
                  {unreadMessages}
                </span>
              </div>

              <div className="rounded-[10px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#111214] px-4 py-3.5 col-span-2 sm:col-span-1">
                <span className="text-[12px] text-[#52555E] dark:text-[#A1A1A6] flex items-center gap-1.5">
                  <span
                    className={`h-1.5 w-1.5 rounded-full ${
                      onlineSessions.length > 0 ? 'bg-[#00E5C3]' : 'bg-[#7E8087]'
                    }`}
                  />
                  Team Online
                </span>
                <span className="mt-1 block font-mono text-[19px] font-semibold text-[#111214] dark:text-[#F5F5F7]">
                  {onlineSessions.length}
                </span>
              </div>
            </div>

            {/* Active Section Panel */}
            <div className="rounded-[12px] border border-black/[0.08] dark:border-white/[0.08] bg-white dark:bg-[#111214] p-6 sm:p-8 min-h-[460px]">
            {/* TAB 1: PROJECT REQUESTS */}
            {activeTab === 'requests' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800 pb-4">
                  <div>
                    <h2 className="font-bold text-lg">Client Project Requests</h2>
                    <p className="text-xs text-slate-500">
                      Prepare Stripe quotes, delegate directly to Team Portal, or manage request statuses.
                    </p>
                  </div>
                  <div className="flex bg-slate-100 dark:bg-slate-950 p-1 rounded-xl self-start">
                    <button
                      onClick={() => setRequestsView('active')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        requestsView === 'active'
                          ? 'bg-white dark:bg-slate-900 text-teal-500 shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      Active ({requests.length})
                    </button>
                    <button
                      onClick={() => setRequestsView('deleted')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        requestsView === 'deleted'
                          ? 'bg-white dark:bg-slate-900 text-rose-500 shadow-xs'
                          : 'text-slate-500'
                      }`}
                    >
                      Recycle Bin ({deletedRequests.length})
                    </button>
                  </div>
                </div>

                {requestsView === 'active' ? (
                  requests.length === 0 ? (
                    <p className="text-center text-xs text-slate-500 py-14">No active project requests.</p>
                  ) : (
                    <div className="space-y-4">
                      {requests.map((req) => (
                        <div
                          key={req.id}
                          className="p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                        >
                          <div className="space-y-2 max-w-2xl flex-1">
                            <div className="flex items-center gap-2.5 flex-wrap">
                              <span className="font-bold text-sm">{req.subject}</span>
                              <select
                                value={req.status}
                                onChange={(e) => handleUpdateRequestStatus(req.id, e.target.value)}
                                className="text-[11px] font-bold uppercase px-2 py-0.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-teal-600 dark:text-teal-400"
                              >
                                <option value="pending">pending</option>
                                <option value="awaiting_payment">awaiting_payment</option>
                                <option value="approved">approved</option>
                                <option value="claimed">claimed</option>
                                <option value="completed">completed</option>
                                <option value="cancelled">cancelled</option>
                              </select>
                              <button
                                onClick={() => handleSoftDeleteRequest(req.id)}
                                className="ml-auto p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                                title="Move to Recycle Bin"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-400 whitespace-pre-wrap">
                              {req.description}
                            </p>
                            <div className="text-xs text-slate-500 flex flex-wrap gap-x-5 gap-y-1 pt-1">
                              <span>
                                Client: <strong>{req.client_name}</strong> ({req.client_email})
                              </span>
                              {req.client_phone && <span>Contact: {req.client_phone}</span>}
                              {req.invoice_amount && (
                                <span className="font-mono text-teal-500 font-bold">
                                  Quote: ${Number(req.invoice_amount).toFixed(2)}
                                </span>
                              )}
                              {req.file_url && (
                                <a
                                  href={req.file_url}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-teal-500 hover:underline inline-flex items-center gap-1"
                                >
                                  <span>Brief Link</span>
                                  <ExternalLink size={11} />
                                </a>
                              )}
                            </div>
                          </div>

                          {req.status === 'pending' && (
                            <div className="p-4 rounded-xl bg-white dark:bg-slate-900 border border-slate-200/70 dark:border-slate-800 min-w-[250px] space-y-2.5">
                              <input
                                type="number"
                                step="0.01"
                                placeholder="Quote Amount ($ USD)"
                                value={quoteAmounts[req.id] || ''}
                                onChange={(e) =>
                                  setQuoteAmounts((prev) => ({ ...prev, [req.id]: e.target.value }))
                                }
                                className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs font-bold"
                              />
                              <button
                                onClick={async () => {
                                  const price = parseFloat(quoteAmounts[req.id] || '');
                                  if (isNaN(price) || price <= 0) return alert('Enter a valid quote amount.');
                                  const res = await fetch('/api/admin/requests/invoice', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ requestId: req.id, amount: price }),
                                  });
                                  if (res.ok) fetchAllAdminData();
                                }}
                                className="w-full py-2 rounded-lg bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs cursor-pointer"
                              >
                                Send Stripe Invoice Quote
                              </button>
                              <button
                                onClick={async () => {
                                  const res = await fetch('/api/team/tasks/approve', {
                                    method: 'POST',
                                    headers: { 'Content-Type': 'application/json' },
                                    body: JSON.stringify({ requestId: req.id }),
                                  });
                                  if (res.ok) fetchAllAdminData();
                                }}
                                className="w-full py-2 rounded-lg border border-slate-200 dark:border-slate-800 text-slate-500 hover:text-slate-900 dark:hover:text-white font-semibold text-xs cursor-pointer"
                              >
                                Delegate to Team (Free)
                              </button>
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )
                ) : (
                  <div className="space-y-3">
                    {deletedRequests.length === 0 ? (
                      <p className="text-center text-xs text-slate-500 py-12">Recycle Bin is empty.</p>
                    ) : (
                      deletedRequests.map((req) => (
                        <div
                          key={req.id}
                          className="p-4 rounded-2xl border border-red-500/20 bg-red-500/5 flex items-center justify-between gap-4"
                        >
                          <div>
                            <span className="font-bold text-sm block">{req.subject}</span>
                            <span className="text-xs text-slate-500">
                              {req.client_name} ({req.client_email})
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => handleRestoreRequest(req.id)}
                              className="px-3 py-1.5 rounded-lg bg-teal-500 text-slate-950 font-bold text-xs flex items-center gap-1 cursor-pointer"
                            >
                              <RotateCcw size={12} />
                              <span>Restore</span>
                            </button>
                            <button
                              onClick={() => handlePurgeRequest(req.id)}
                              className="px-3 py-1.5 rounded-lg border border-red-500/30 text-red-500 font-bold text-xs cursor-pointer"
                            >
                              Purge
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TAB 2: STORE PRODUCTS & DISCOUNTS MANAGER */}
            {activeTab === 'products' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800 pb-4">
                  <div>
                    <h2 className="font-bold text-lg">Store Catalog, Discounts &amp; 1-of-1s</h2>
                    <p className="text-xs text-slate-500">
                      Edit product prices, upload pictures &amp; animated graphics, configure 1-of-1 exclusive items, and create promo codes.
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      onClick={() => setDiscountModalOpen(true)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 hover:border-teal-500/40 text-xs font-bold cursor-pointer"
                    >
                      <Tag size={13} className="text-teal-500" />
                      <span>Promo Codes</span>
                    </button>
                    <button
                      onClick={() => {
                        setEditingProduct(null);
                        setProductModalOpen(true);
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      <Plus size={14} />
                      <span>Add Product</span>
                    </button>
                  </div>
                </div>

                <div className="relative max-w-md">
                  <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={catalogSearch}
                    onChange={(e) => setCatalogSearch(e.target.value)}
                    placeholder="Search store products..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {products
                    .filter((p) => p.name.toLowerCase().includes(catalogSearch.toLowerCase()))
                    .map((prod) => {
                      const { effectivePrice, compareAtPrice, discountPercent } = getProductPricing(prod);
                      const cover = prod.animated_graphic_url || prod.image_url;
                      return (
                        <div
                          key={prod.id}
                          className="p-4 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 flex flex-col justify-between gap-3"
                        >
                          <div className="flex gap-3">
                            <div className="h-16 w-20 rounded-xl overflow-hidden bg-slate-900 shrink-0">
                              {cover ? (
                                <MediaRenderer src={cover} alt={prod.name} className="w-full h-full object-cover" />
                              ) : (
                                <img src="/eternals-logo.jpg" alt={prod.name} className="w-full h-full object-cover" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span className="font-mono text-[10px] uppercase text-teal-500">
                                  {prod.category}
                                </span>
                                {prod.is_exclusive && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-amber-400 text-slate-950">
                                    {prod.is_sold ? '1-OF-1 SOLD' : '1-OF-1'}
                                  </span>
                                )}
                                {discountPercent && (
                                  <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-400">
                                    -{discountPercent}%
                                  </span>
                                )}
                              </div>
                              <h3 className="font-bold text-sm truncate mt-0.5">{prod.name}</h3>
                              <div className="flex items-baseline gap-1.5 mt-0.5 font-mono text-xs">
                                <span className="font-bold">${effectivePrice.toFixed(2)}</span>
                                {compareAtPrice && (
                                  <span className="line-through text-slate-400">
                                    ${compareAtPrice.toFixed(2)}
                                  </span>
                                )}
                              </div>
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/50 dark:border-slate-800">
                            <Link
                              href={`/store/${encodeURIComponent(prod.id)}`}
                              className="text-xs text-slate-500 hover:text-teal-500 font-semibold mr-auto"
                            >
                              View Page
                            </Link>
                            <button
                              onClick={() => {
                                setEditingProduct(prod);
                                setProductModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-600 dark:text-teal-400 text-xs font-bold cursor-pointer"
                            >
                              <Edit3 size={12} />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={async () => {
                                if (!confirm(`Delete "${prod.name}"?`)) return;
                                await fetch(`/api/admin/products?id=${encodeURIComponent(prod.id)}`, {
                                  method: 'DELETE',
                                });
                                fetchAllAdminData();
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* TAB 3: PORTFOLIO MANAGER */}
            {activeTab === 'portfolio' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800 pb-4">
                  <div>
                    <h2 className="font-bold text-lg">Portfolio Case Studies Manager</h2>
                    <p className="text-xs text-slate-500">
                      Add or edit pictures, animated graphics, titles, subtitles, tags, and full-page case studies.
                    </p>
                  </div>
                  <button
                    onClick={() => {
                      setEditingPortfolio(null);
                      setPortfolioModalOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs cursor-pointer self-start"
                  >
                    <Plus size={14} />
                    <span>Add Case Study</span>
                  </button>
                </div>

                <div className="relative max-w-md">
                  <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input
                    type="text"
                    value={portfolioSearch}
                    onChange={(e) => setPortfolioSearch(e.target.value)}
                    placeholder="Search portfolio by title or tag..."
                    className="w-full pl-9 pr-4 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs"
                  />
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {portfolioItems
                    .filter(
                      (p) =>
                        p.title.toLowerCase().includes(portfolioSearch.toLowerCase()) ||
                        (p.tags || []).some((t) =>
                          t.toLowerCase().includes(portfolioSearch.toLowerCase())
                        )
                    )
                    .map((proj) => {
                      const cover =
                        proj.animated_graphic_url ||
                        (proj.gallery_urls && proj.gallery_urls[0]) ||
                        proj.image_url;
                      return (
                        <div
                          key={proj.id}
                          className="p-4 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 flex flex-col justify-between gap-3"
                        >
                          <div className="space-y-2">
                            <div className="aspect-[16/9] rounded-xl overflow-hidden bg-slate-950">
                              {cover ? (
                                <MediaRenderer src={cover} alt={proj.title} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full flex items-center justify-center text-xs text-slate-500 font-mono">
                                  Vector Cover ({proj.svg_key || 'default'})
                                </div>
                              )}
                            </div>
                            <div>
                              <span className="font-mono text-[10px] uppercase text-teal-500">
                                {proj.category} &bull; {proj.subtitle}
                              </span>
                              <h3 className="font-bold text-sm mt-0.5">{proj.title}</h3>
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {(proj.tags || []).slice(0, 4).map((t, idx) => (
                                <span
                                  key={idx}
                                  className="text-[10px] px-2 py-0.5 rounded bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-400"
                                >
                                  {t}
                                </span>
                              ))}
                            </div>
                          </div>

                          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-200/50 dark:border-slate-800">
                            <Link
                              href={`/portfolio/${encodeURIComponent(proj.id)}`}
                              className="text-xs text-slate-500 hover:text-teal-500 font-semibold mr-auto"
                            >
                              Full Page &rarr;
                            </Link>
                            <button
                              onClick={() => {
                                setEditingPortfolio(proj);
                                setPortfolioModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal-500/15 hover:bg-teal-500/25 text-teal-600 dark:text-teal-400 text-xs font-bold cursor-pointer"
                            >
                              <Edit3 size={12} />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={async () => {
                                if (!confirm(`Delete "${proj.title}" from portfolio?`)) return;
                                await fetch(`/api/admin/portfolio?id=${encodeURIComponent(proj.id)}`, {
                                  method: 'DELETE',
                                });
                                fetchAllAdminData();
                              }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                </div>
              </div>
            )}

            {/* TAB 4: QUICKBOOKS + BUILT-IN FREE ACCOUNTING HUB */}
            {activeTab === 'accounting' && (
              <div className="space-y-6">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800 pb-4">
                  <div>
                    <h2 className="font-bold text-lg">Studio Accounting &amp; QuickBooks Integration</h2>
                    <p className="text-xs text-slate-500">
                      Free built-in P&amp;L bookkeeping ledger with QuickBooks Online OAuth sync and 1-click QuickBooks/Excel CSV export.
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2.5">
                    <a
                      href="/api/auth/quickbooks"
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold border transition-all ${
                        accounting?.quickbooks?.connected
                          ? 'bg-emerald-500/10 text-emerald-500 border-emerald-500/30'
                          : 'bg-slate-900 dark:bg-slate-800 text-white border-slate-700 hover:border-teal-500'
                      }`}
                    >
                      <Link2 size={13} />
                      <span>
                        {accounting?.quickbooks?.connected
                          ? `QuickBooks Connected (${accounting.quickbooks.realmId})`
                          : 'Connect QuickBooks Online'}
                      </span>
                    </a>

                    <button
                      type="button"
                      onClick={() => {
                        const rows = (accounting?.entries || []).map((e: any) => [
                          e.date,
                          e.type.toUpperCase(),
                          e.category,
                          e.description,
                          e.counterparty || '',
                          e.type === 'income' ? e.amount : -Math.abs(e.amount),
                          e.reference || '',
                        ]);
                        downloadCsv(
                          `eternals-studio-accounting-${new Date().toISOString().slice(0, 10)}.csv`,
                          ['Date', 'Type', 'Category', 'Description', 'Payee/Customer', 'Amount (USD)', 'Reference'],
                          rows
                        );
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs cursor-pointer"
                    >
                      <Download size={13} />
                      <span>Export QuickBooks CSV</span>
                    </button>
                  </div>
                </div>

                {/* P&L Summary Cards */}
                <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
                  <div className="p-4 rounded-2xl bg-emerald-500/10 border border-emerald-500/20">
                    <span className="font-mono text-[10px] uppercase text-emerald-500 block">Gross Income</span>
                    <span className="text-xl font-bold font-mono text-emerald-400">
                      ${Number(accounting?.summary?.grossIncome || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-rose-500/10 border border-rose-500/20">
                    <span className="font-mono text-[10px] uppercase text-rose-400 block">Operating Expenses</span>
                    <span className="text-xl font-bold font-mono text-rose-400">
                      ${Number(accounting?.summary?.totalExpenses || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20">
                    <span className="font-mono text-[10px] uppercase text-amber-400 block">Team Payouts</span>
                    <span className="text-xl font-bold font-mono text-amber-400">
                      ${Number(accounting?.summary?.totalPayouts || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-teal-500/10 border border-teal-500/25">
                    <span className="font-mono text-[10px] uppercase text-teal-400 block">Net Profit</span>
                    <span className="text-xl font-bold font-mono text-teal-400">
                      ${Number(accounting?.summary?.netProfit || 0).toFixed(2)}
                    </span>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 col-span-2 lg:col-span-1">
                    <span className="font-mono text-[10px] uppercase text-slate-400 block">Est. Tax Reserve (20%)</span>
                    <span className="text-xl font-bold font-mono">
                      ${Number(accounting?.summary?.estimatedTaxReserve || 0).toFixed(2)}
                    </span>
                  </div>
                </div>

                {/* Log Expense / Income / Payout Form */}
                <form
                  onSubmit={handleAddAccountingEntry}
                  className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-950/70 border border-slate-200/70 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-6 gap-3 items-end"
                >
                  <div>
                    <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Type</label>
                    <select
                      value={accForm.type}
                      onChange={(e) => setAccForm({ ...accForm, type: e.target.value as any })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-bold"
                    >
                      <option value="expense">Expense</option>
                      <option value="income">Income</option>
                      <option value="payout">Team Payout</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Category</label>
                    <input
                      type="text"
                      value={accForm.category}
                      onChange={(e) => setAccForm({ ...accForm, category: e.target.value })}
                      placeholder="Hosting / Adobe / Payout"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Description *</label>
                    <input
                      type="text"
                      required
                      value={accForm.description}
                      onChange={(e) => setAccForm({ ...accForm, description: e.target.value })}
                      placeholder="e.g. Monthly Vercel + Supabase Hosting"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs"
                    />
                  </div>
                  <div>
                    <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">Amount ($) *</label>
                    <input
                      type="number"
                      step="0.01"
                      min="0.01"
                      required
                      value={accForm.amount}
                      onChange={(e) => setAccForm({ ...accForm, amount: e.target.value })}
                      placeholder="49.00"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs font-mono font-bold"
                    />
                  </div>
                  <button
                    type="submit"
                    disabled={savingAcc}
                    className="py-2 px-4 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs cursor-pointer"
                  >
                    {savingAcc ? 'Saving...' : 'Log Entry'}
                  </button>
                </form>

                {/* Unified Ledger Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200/70 dark:border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                        <th className="pb-3">Date</th>
                        <th className="pb-3">Type</th>
                        <th className="pb-3">Category</th>
                        <th className="pb-3">Description</th>
                        <th className="pb-3">Counterparty</th>
                        <th className="pb-3 text-right">Amount</th>
                        <th className="pb-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {(accounting?.entries || []).length === 0 ? (
                        <tr>
                          <td colSpan={7} className="py-10 text-center text-slate-500">
                            No ledger transactions recorded yet. Log an entry above or complete a store/invoice payment.
                          </td>
                        </tr>
                      ) : (
                        (accounting?.entries || []).map((entry: any) => (
                          <tr
                            key={entry.id}
                            className="border-b border-slate-200/40 dark:border-slate-800/50 last:border-0"
                          >
                            <td className="py-3 font-mono text-slate-400">{entry.date}</td>
                            <td className="py-3">
                              <span
                                className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                                  entry.type === 'income'
                                    ? 'bg-emerald-500/15 text-emerald-500'
                                    : entry.type === 'payout'
                                      ? 'bg-amber-500/15 text-amber-500'
                                      : 'bg-rose-500/15 text-rose-500'
                                }`}
                              >
                                {entry.type}
                              </span>
                            </td>
                            <td className="py-3 text-slate-500">{entry.category}</td>
                            <td className="py-3 font-semibold">{entry.description}</td>
                            <td className="py-3 text-slate-500">{entry.counterparty || '—'}</td>
                            <td
                              className={`py-3 text-right font-mono font-bold ${
                                entry.type === 'income' ? 'text-emerald-500' : 'text-rose-400'
                              }`}
                            >
                              {entry.type === 'income' ? '+' : '-'}${Number(entry.amount).toFixed(2)}
                            </td>
                            <td className="py-3 text-right">
                              {String(entry.id).startsWith('acc-') && (
                                <button
                                  onClick={async () => {
                                    await fetch(
                                      `/api/admin/accounting?id=${encodeURIComponent(entry.id)}`,
                                      { method: 'DELETE' }
                                    );
                                    fetchAllAdminData();
                                  }}
                                  className="text-slate-400 hover:text-red-500 cursor-pointer"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 5: TEAM ONLINE PRESENCE & TIMESHEETS */}
            {activeTab === 'timesheets' && (
              <div className="space-y-6">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800 pb-4">
                  <div>
                    <h2 className="font-bold text-lg">Live Team Online Presence &amp; Timesheets</h2>
                    <p className="text-xs text-slate-500">
                      Monitor active online studio sessions and export team work-hour logs.
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const rows = timesheetLogs.map((l) => [
                        l.user_name,
                        l.user_email,
                        l.task_title,
                        l.note || '',
                        new Date(l.started_at).toLocaleString(),
                        new Date(l.ended_at).toLocaleString(),
                        (Number(l.duration_seconds || 0) / 3600).toFixed(2),
                      ]);
                      downloadCsv(
                        `eternals-timesheets-${new Date().toISOString().slice(0, 10)}.csv`,
                        ['Member', 'Email', 'Task', 'Note', 'Started', 'Ended', 'Hours'],
                        rows
                      );
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs cursor-pointer self-start"
                  >
                    <Download size={13} />
                    <span>Export Timesheets CSV</span>
                  </button>
                </div>

                {/* Currently Online Roster */}
                <div className="space-y-2.5">
                  <h3 className="font-mono text-xs uppercase tracking-wider text-teal-500 font-semibold">
                    Currently Online &amp; Clocked In ({onlineSessions.length})
                  </h3>
                  {onlineSessions.length === 0 ? (
                    <p className="text-xs text-slate-500">No team members are currently clocked in.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {onlineSessions.map((s) => (
                        <div
                          key={s.user_id}
                          className="p-4 rounded-2xl border border-emerald-500/25 bg-emerald-500/5 flex items-center justify-between gap-3"
                        >
                          <div>
                            <div className="flex items-center gap-2">
                              <span
                                className={`h-2 w-2 rounded-full ${
                                  s.status === 'active' ? 'bg-emerald-400 animate-pulse' : 'bg-amber-400'
                                }`}
                              />
                              <span className="font-bold text-sm">{s.user_name}</span>
                            </div>
                            <span className="text-xs text-slate-500 block mt-0.5">{s.task_title}</span>
                          </div>
                          <span className="font-mono text-xs font-bold text-teal-500">
                            {formatHours(s.live_seconds || 0)}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Per-Member Summary */}
                {memberHoursMap.size > 0 && (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    {Array.from(memberHoursMap.values()).map((m) => (
                      <div
                        key={m.email}
                        className="p-4 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 flex items-center justify-between"
                      >
                        <div>
                          <span className="font-bold text-sm block">{m.name}</span>
                          <span className="text-[11px] text-slate-500">{m.sessions} logged sessions</span>
                        </div>
                        <span className="font-mono text-base font-bold text-teal-500">
                          {(m.seconds / 3600).toFixed(2)}h
                        </span>
                      </div>
                    ))}
                  </div>
                )}

                {/* Full Timesheet Logs */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-slate-200/70 dark:border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                        <th className="pb-3">Member</th>
                        <th className="pb-3">Task</th>
                        <th className="pb-3">Note</th>
                        <th className="pb-3">Started</th>
                        <th className="pb-3 text-right">Duration</th>
                      </tr>
                    </thead>
                    <tbody>
                      {timesheetLogs.length === 0 ? (
                        <tr>
                          <td colSpan={5} className="py-10 text-center text-slate-500">
                            No completed timesheet sessions logged yet.
                          </td>
                        </tr>
                      ) : (
                        timesheetLogs.map((log) => (
                          <tr
                            key={log.id}
                            className="border-b border-slate-200/40 dark:border-slate-800/50 last:border-0"
                          >
                            <td className="py-3 font-semibold">{log.user_name}</td>
                            <td className="py-3 text-teal-500">{log.task_title}</td>
                            <td className="py-3 text-slate-500">{log.note || '—'}</td>
                            <td className="py-3 text-slate-400">
                              {new Date(log.started_at).toLocaleString()}
                            </td>
                            <td className="py-3 text-right font-mono font-bold">
                              {formatHours(log.duration_seconds)}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB 6: INQUIRIES & PARTNER APPLICATIONS */}
            {activeTab === 'messages' && (
              <div className="space-y-8">
                {/* Support & Business Inquiries */}
                <div className="space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/60 dark:border-slate-800 pb-4">
                    <div>
                      <h2 className="font-bold text-lg">Inquiries Inbox</h2>
                      <p className="text-xs text-slate-500">
                        Customer support and business inquiries submitted via the Contact page.
                      </p>
                    </div>
                    <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl">
                      {(['all', 'unread', 'read', 'replied'] as const).map((f) => (
                        <button
                          key={f}
                          onClick={() => setMessageFilter(f)}
                          className={`px-3 py-1 rounded-lg text-xs font-bold capitalize cursor-pointer ${
                            messageFilter === f
                              ? 'bg-white dark:bg-slate-900 text-teal-500 shadow-xs'
                              : 'text-slate-500'
                          }`}
                        >
                          {f}
                        </button>
                      ))}
                    </div>
                  </div>

                  {messages.filter((m) => (messageFilter === 'all' ? true : m.status === messageFilter))
                    .length === 0 ? (
                    <p className="text-center text-xs text-slate-500 py-8">No inquiries in this view.</p>
                  ) : (
                    <div className="space-y-3">
                      {messages
                        .filter((m) => (messageFilter === 'all' ? true : m.status === messageFilter))
                        .map((msg) => (
                          <div
                            key={msg.id}
                            className="p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 space-y-3"
                          >
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <h3 className="font-bold text-sm">{msg.subject}</h3>
                                <span className="text-xs text-slate-500">
                                  {msg.name} &bull; {msg.email}
                                </span>
                              </div>
                              <div className="flex items-center gap-2">
                                <span className="text-[10px] font-bold uppercase px-2.5 py-0.5 rounded-full bg-teal-500/10 text-teal-500">
                                  {msg.status || 'unread'}
                                </span>
                                <span className="text-xs text-slate-400">
                                  {new Date(msg.created_at).toLocaleDateString()}
                                </span>
                              </div>
                            </div>
                            <p className="text-xs text-slate-600 dark:text-slate-300 whitespace-pre-wrap bg-white dark:bg-slate-900 p-3.5 rounded-xl border border-slate-200/50 dark:border-slate-800">
                              {msg.message}
                            </p>
                            <div className="flex items-center justify-between gap-2">
                              <button
                                onClick={() => setReplyingMessage(msg)}
                                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-teal-500 text-slate-950 font-bold text-xs cursor-pointer"
                              >
                                <Mail size={12} />
                                <span>Reply via Email</span>
                              </button>
                              <button
                                onClick={() =>
                                  handleUpdateMessageStatus(
                                    msg.id,
                                    msg.status === 'read' ? 'unread' : 'read'
                                  )
                                }
                                className="text-xs font-semibold text-slate-500 hover:text-teal-500 cursor-pointer"
                              >
                                {msg.status === 'read' ? 'Mark Unread' : 'Mark Read'}
                              </button>
                            </div>
                          </div>
                        ))}
                    </div>
                  )}
                </div>

                {/* Partner & Loyalty Applications */}
                <div className="space-y-4 pt-6 border-t border-slate-200/60 dark:border-slate-800">
                  <h2 className="font-bold text-lg flex items-center gap-2">
                    <Award size={18} className="text-teal-500" />
                    <span>Loyalty &amp; Partner Program Applications ({partnerApps.length})</span>
                  </h2>
                  {partnerApps.length === 0 ? (
                    <p className="text-xs text-slate-500">No partner applications received yet.</p>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {partnerApps.map((app) => (
                        <div
                          key={app.id}
                          className="p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 space-y-2.5"
                        >
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="font-bold text-sm block">{app.name}</span>
                              <span className="text-xs text-slate-500">
                                {app.email} &bull; Discord: {app.discord}
                              </span>
                            </div>
                            <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase bg-indigo-500/15 text-indigo-400">
                              {app.tier}
                            </span>
                          </div>
                          {app.notes && <p className="text-xs text-slate-500">{app.notes}</p>}
                          <div className="flex items-center justify-between pt-2 border-t border-slate-200/50 dark:border-slate-800">
                            <span className="text-[11px] font-mono uppercase text-teal-500">
                              Status: {app.status}
                            </span>
                            <div className="flex gap-1.5">
                              {(['approved', 'contacted', 'declined'] as const).map((st) => (
                                <button
                                  key={st}
                                  onClick={async () => {
                                    await fetch('/api/partners', {
                                      method: 'PATCH',
                                      headers: { 'Content-Type': 'application/json' },
                                      body: JSON.stringify({ id: app.id, status: st }),
                                    });
                                    fetchAllAdminData();
                                  }}
                                  className="px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 hover:border-teal-500 text-[10px] font-bold capitalize cursor-pointer"
                                >
                                  {st}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 7: CLIENT REVIEWS MODERATION */}
            {activeTab === 'reviews' && (
              <div className="space-y-5">
                <div className="border-b border-slate-200/60 dark:border-slate-800 pb-4">
                  <h2 className="font-bold text-lg">Client Reviews Manager</h2>
                  <p className="text-xs text-slate-500">
                    Public and verified client reviews published on the website.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {reviews.map((rev) => (
                    <div
                      key={rev.id}
                      className="p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40 flex flex-col justify-between gap-3"
                    >
                      <div className="space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-0.5 text-amber-400">
                            {[...Array(rev.rating || 5)].map((_, i) => (
                              <Star key={i} size={13} className="fill-amber-400" />
                            ))}
                          </div>
                          <button
                            onClick={async () => {
                              if (!confirm(`Delete review by "${rev.author}"?`)) return;
                              await fetch(`/api/reviews?id=${encodeURIComponent(rev.id)}`, {
                                method: 'DELETE',
                              });
                              fetchAllAdminData();
                            }}
                            className="p-1.5 rounded-lg text-slate-400 hover:text-red-500 hover:bg-red-500/10 cursor-pointer"
                          >
                            <Trash2 size={13} />
                          </button>
                        </div>
                        <p className="text-xs text-slate-600 dark:text-slate-300 italic">
                          &ldquo;{rev.content}&rdquo;
                        </p>
                      </div>
                      <div className="text-xs text-slate-500 pt-2 border-t border-slate-200/50 dark:border-slate-800">
                        <strong className="text-slate-900 dark:text-white">{rev.author}</strong> — {rev.role} ({rev.company})
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 8: ORDERS */}
            {activeTab === 'orders' && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-200/70 dark:border-slate-800 font-mono text-[10px] uppercase text-slate-400">
                      <th className="pb-3">Order ID</th>
                      <th className="pb-3">Customer Email</th>
                      <th className="pb-3">Total</th>
                      <th className="pb-3">Status</th>
                      <th className="pb-3">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {orders.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-10 text-center text-slate-500">
                          No orders recorded yet.
                        </td>
                      </tr>
                    ) : (
                      orders.map((ord) => (
                        <tr
                          key={ord.id}
                          className="border-b border-slate-200/40 dark:border-slate-800/50 last:border-0"
                        >
                          <td className="py-3 font-mono">{ord.id.slice(0, 14)}</td>
                          <td className="py-3 font-semibold">{ord.user_email}</td>
                          <td className="py-3 font-mono font-bold">${Number(ord.total_amount).toFixed(2)}</td>
                          <td className="py-3">
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-500">
                              {ord.status}
                            </span>
                          </td>
                          <td className="py-3 text-slate-400">
                            {new Date(ord.created_at).toLocaleDateString()}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            )}

            {/* TAB 9: SYSTEM LOGS & DEPLOYMENTS */}
            {activeTab === 'logs' && (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                <div className="lg:col-span-5 space-y-4">
                  <div className="p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/60 space-y-4">
                    <div className="flex items-center gap-2.5">
                      <TerminalIcon size={18} className="text-teal-500" />
                      <div>
                        <h3 className="text-sm font-bold">Deploy Control</h3>
                        <p className="text-[11px] text-slate-500">Trigger production build pipeline</p>
                      </div>
                    </div>
                    <button
                      onClick={handleSimulatedDeploy}
                      disabled={isDeploying}
                      className="w-full py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                    >
                      {isDeploying ? (
                        <>
                          <Loader2 size={14} className="animate-spin" />
                          <span>Building ({deployProgress}%)</span>
                        </>
                      ) : (
                        <>
                          <Play size={13} className="fill-current" />
                          <span>Trigger Production Build</span>
                        </>
                      )}
                    </button>
                  </div>
                  <div className="rounded-2xl bg-slate-950 border border-slate-800 p-4 font-mono text-[11px] text-teal-400 h-44 overflow-y-auto space-y-1">
                    {deployLogs.length === 0 ? (
                      <p className="text-slate-600 italic">No active build logs.</p>
                    ) : (
                      deployLogs.map((l, idx) => <div key={idx}>{l}</div>)
                    )}
                    <div ref={terminalEndRef} />
                  </div>
                </div>

                <div className="lg:col-span-7 space-y-3">
                  <div className="flex flex-wrap gap-2">
                    <input
                      type="text"
                      placeholder="Filter events..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="flex-1 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs"
                    />
                    <select
                      value={categoryFilter}
                      onChange={(e) => setCategoryFilter(e.target.value)}
                      className="px-3 py-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs"
                    >
                      <option value="all">All Categories</option>
                      <option value="deployment">Deployment</option>
                      <option value="stripe">Stripe</option>
                      <option value="quickbooks">Accounting</option>
                      <option value="database">Database</option>
                      <option value="auth">Auth</option>
                      <option value="contact">Contact</option>
                    </select>
                  </div>

                  <div className="space-y-2 max-h-[380px] overflow-y-auto">
                    {filteredEvents.map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-xl border border-slate-200/60 dark:border-slate-800 bg-slate-50/40 dark:bg-slate-950/40"
                      >
                        <div
                          onClick={() => setExpandedEventId(expandedEventId === ev.id ? null : ev.id)}
                          className="p-3.5 flex items-center justify-between gap-3 cursor-pointer"
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            {ev.status === 'success' ? (
                              <CheckCircle2 size={14} className="text-emerald-500 shrink-0" />
                            ) : ev.status === 'error' ? (
                              <XCircle size={14} className="text-rose-500 shrink-0" />
                            ) : ev.status === 'warning' ? (
                              <AlertTriangle size={14} className="text-amber-500 shrink-0" />
                            ) : (
                              <Info size={14} className="text-blue-400 shrink-0" />
                            )}
                            <div className="min-w-0">
                              <span className="font-mono text-[10px] font-bold text-slate-400 block">
                                {ev.event_key}
                              </span>
                              <p className="text-xs truncate">{ev.message}</p>
                            </div>
                          </div>
                          {expandedEventId === ev.id ? <ChevronDown size={14} /> : <ChevronRight size={14} />}
                        </div>
                        {expandedEventId === ev.id && (
                          <div className="p-3.5 border-t border-slate-200/50 dark:border-slate-800 space-y-2">
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(JSON.stringify(ev.metadata || {}, null, 2));
                                setCopiedId(ev.id);
                                setTimeout(() => setCopiedId(null), 1500);
                              }}
                              className="text-[10px] font-bold text-teal-500 inline-flex items-center gap-1 cursor-pointer"
                            >
                              {copiedId === ev.id ? <Check size={11} /> : <Copy size={11} />}
                              <span>{copiedId === ev.id ? 'Copied' : 'Copy JSON'}</span>
                            </button>
                            <pre className="text-[10px] font-mono p-3 rounded-lg bg-slate-950 text-teal-400 overflow-x-auto">
                              {JSON.stringify(ev.metadata || {}, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}

            {/* TAB 10: VISUAL PAGE BUILDER */}
            {activeTab === 'site-builder' && <SiteBuilderTab />}
            </div>
          </div>
        </main>
      </div>

      {/* Reply Email Modal */}
      {replyingMessage && (
        <div
          className="fixed inset-0 z-[120] bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setReplyingMessage(null)}
        >
          <div
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200/60 dark:border-slate-800 pb-3">
              <div>
                <h3 className="font-bold text-base">Reply to {replyingMessage.name}</h3>
                <span className="text-xs text-slate-500">{replyingMessage.email}</span>
              </div>
              <button onClick={() => setReplyingMessage(null)} className="text-slate-400 cursor-pointer">
                <XCircle size={18} />
              </button>
            </div>
            <textarea
              rows={5}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Write your reply..."
              className="w-full p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950 text-xs resize-none"
            />
            <div className="flex justify-end gap-2">
              <button
                onClick={() => setReplyingMessage(null)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-500 cursor-pointer"
              >
                Cancel
              </button>
              <button
                disabled={sendingReply || !replyText.trim()}
                onClick={handleSendReply}
                className="px-5 py-2 rounded-xl bg-teal-500 text-slate-950 font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {sendingReply ? 'Sending...' : 'Send Reply'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reusable Product, Discount & Portfolio Modals */}
      <ProductEditorModal
        isOpen={productModalOpen}
        product={editingProduct}
        onClose={() => setProductModalOpen(false)}
        onSaved={fetchAllAdminData}
      />
      <DiscountManagerModal
        isOpen={discountModalOpen}
        onClose={() => setDiscountModalOpen(false)}
      />
      <PortfolioEditorModal
        isOpen={portfolioModalOpen}
        project={editingPortfolio}
        onClose={() => setPortfolioModalOpen(false)}
        onSaved={fetchAllAdminData}
      />
    </>
  );
}
