'use client';

import React, { useState, useEffect } from 'react';
import { useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { useUser } from '@clerk/nextjs';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import { useSiteContent } from '../../context/SiteContentContext';
import {
  Phone,
  Share2,
  Shield,
  Send,
  CheckCircle2,
  FileText,
  Briefcase,
  LifeBuoy,
  Upload,
  X,
  Paperclip,
  Loader2,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';

interface PendingAttachment {
  id: string;
  name: string;
  url: string;
  size: number;
  type: string;
  uploaded_at: string;
}

export default function ContactPage() {
  return (
    <React.Suspense
      fallback={
        <>
          <Navbar />
          <div className="min-h-[60vh] flex items-center justify-center bg-[#FAFAFB] dark:bg-[#08090A]">
            <p className="text-[14px] text-[#52555E] dark:text-[#A1A1A6]">Loading…</p>
          </div>
          <Footer />
        </>
      }
    >
      <ContactContent />
    </React.Suspense>
  );
}

function ContactContent() {
  const searchParams = useSearchParams();
  const paramTab = searchParams.get('tab') === 'request' ? 'request' : 'inquiry';
  const { user, isSignedIn } = useUser();
  const { siteContent } = useSiteContent();

  const [manualTab, setManualTab] = useState<'inquiry' | 'request' | null>(null);
  const formType: 'inquiry' | 'request' = manualTab ?? paramTab;
  const setFormType = (next: 'inquiry' | 'request') => setManualTab(next);
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    company: '',
    inquiryCategory: 'support',
    serviceCategory: 'Branding & Visual Identity',
    budget: '$250 – $500',
    timeline: '1–2 Weeks',
    subject: '',
    message: '',
    phone: '',
    fileUrl: '',
  });

  const [attachments, setAttachments] = useState<PendingAttachment[]>([]);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [showSuccess, setShowSuccess] = useState<boolean>(false);
  const [submittedType, setSubmittedType] = useState<'inquiry' | 'request'>('inquiry');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isOrganization, setIsOrganization] = useState<boolean>(false);

  // Auto-prefill signed-in user info so Project Requests match Client Portal email cleanly
  useEffect(() => {
    if (isSignedIn && user) {
      setFormData((prev) => ({
        ...prev,
        firstName: prev.firstName || user.firstName || '',
        lastName: prev.lastName || user.lastName || '',
        email: prev.email || user.emailAddresses?.[0]?.emailAddress || '',
      }));
    }
  }, [isSignedIn, user]);

  const handleFileAttach = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 10 * 1024 * 1024) {
      setErrorMessage('Reference attachment must be under 10MB (or paste a Google Drive / Figma link).');
      return;
    }
    setErrorMessage(null);
    const reader = new FileReader();
    reader.onload = () => {
      const att: PendingAttachment = {
        id: `att-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: file.name,
        url: reader.result as string,
        size: file.size,
        type: file.type || 'application/octet-stream',
        uploaded_at: new Date().toISOString(),
      };
      setAttachments((prev) => [att, ...prev]);
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setErrorMessage(null);

    try {
      const isRequest = formType === 'request';
      const endpoint = isRequest ? '/api/requests' : '/api/contact';

      const payload = isRequest
        ? {
            clientName: `${formData.firstName} ${formData.lastName}`.trim(),
            clientEmail: formData.email.trim(),
            clientPhone: formData.phone.trim(),
            subject:
              isOrganization && formData.company.trim()
                ? `[${formData.company.trim()}] ${formData.subject.trim()}`
                : formData.subject.trim(),
            description: formData.message.trim(),
            serviceCategory: formData.serviceCategory,
            budget: formData.budget,
            timeline: formData.timeline,
            fileUrl: formData.fileUrl.trim(),
            scopeType: isOrganization ? 'organization' : 'personal',
            organizationName: isOrganization ? formData.company.trim() : '',
            attachments,
          }
        : {
            firstName: formData.firstName.trim(),
            lastName: formData.lastName.trim(),
            email: formData.email.trim(),
            company: formData.company.trim(),
            inquiryCategory: formData.inquiryCategory,
            subject: formData.subject.trim(),
            message: formData.message.trim(),
          };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'Submission failed. Please verify your details.');
      }

      if (isRequest && data.request) {
        try {
          const localRequests = JSON.parse(localStorage.getItem('localCustomRequests') || '[]');
          localStorage.setItem(
            'localCustomRequests',
            JSON.stringify([data.request, ...localRequests])
          );
        } catch {}
      }

      setSubmittedType(formType);
      setShowSuccess(true);
      setAttachments([]);
      setFormData((prev) => ({
        ...prev,
        company: '',
        subject: '',
        message: '',
        phone: '',
        fileUrl: '',
      }));
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to submit right now. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>
  ) => {
    setFormData((prev) => ({
      ...prev,
      [e.target.id]: e.target.value,
    }));
  };

  const supportEmail = siteContent.contactPage.supportEmail || 'Support@eternals.studio';
  const businessEmail =
    siteContent.contactPage.businessEmail ||
    siteContent.contactPage.email ||
    'Eternalsanctuarygg@gmail.com';

  return (
    <>
      <Navbar />

      <main className="flex-1 bg-[#FAFAFB] dark:bg-[#08090A] text-[#111214] dark:text-[#F5F5F7] py-16 md:py-24 px-6 sm:px-10 lg:px-12">
        {/* Header */}
        <section className="mx-auto max-w-[1440px] pb-12 mb-12 border-b border-black/[0.08] dark:border-white/[0.08] space-y-4">
          <h1 className="text-section text-[#111214] dark:text-[#F5F5F7]">
            {formType === 'request' ? 'Start a project' : 'Contact'}
          </h1>
          <p className="text-[17px] text-[#52555E] dark:text-[#A1A1A6] max-w-2xl leading-relaxed">
            {formType === 'request'
              ? 'Share your scope, timeline, and references. We will follow up with a quote and track deliverables in your Client Portal.'
              : 'Reach our support desk for existing orders, or switch to Project Request to start a new commission.'}
          </p>
        </section>

        {/* 2-Column Layout */}
        <section className="mx-auto max-w-[1440px] grid grid-cols-1 lg:grid-cols-12 gap-10 items-start mb-16">
          {/* Left Form Card (7 cols) */}
          <div className="lg:col-span-7 studio-card rounded-[12px] p-7 sm:p-9">
            {!showSuccess && (
              <div className="grid grid-cols-2 gap-1.5 mb-8 bg-[#F2F3F5] dark:bg-[#08090A] p-1 rounded-[10px] border border-black/[0.08] dark:border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setFormType('request');
                    setErrorMessage(null);
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                    formType === 'request'
                      ? 'bg-[#00E5C3] text-[#08090A]'
                      : 'text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  <Briefcase size={14} />
                  <span>Project request</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setFormType('inquiry');
                    setErrorMessage(null);
                  }}
                  className={`flex items-center justify-center gap-2 py-2.5 rounded-lg text-[13px] font-medium transition-colors cursor-pointer ${
                    formType === 'inquiry'
                      ? 'bg-[#00E5C3] text-[#08090A]'
                      : 'text-[#52555E] dark:text-[#A1A1A6] hover:text-[#111214] dark:hover:text-[#F5F5F7]'
                  }`}
                >
                  <FileText size={14} />
                  <span>General inquiry</span>
                </button>
              </div>
            )}

            {showSuccess ? (
              <div className="flex flex-col items-center text-center gap-4 py-14">
                <CheckCircle2 size={52} className="text-[#00FFDF]" />
                <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                  {submittedType === 'request'
                    ? 'Project Request Logged'
                    : 'Inquiry Received'}
                </h3>
                <p className="text-sm text-slate-500 dark:text-slate-400 max-w-md leading-relaxed">
                  {submittedType === 'request'
                    ? 'Your brief is now in our review queue. You can track quote preparation, invoices, and deliverables directly inside your Client Portal.'
                    : 'Thank you for reaching out. A member of our team will respond within 24 to 48 hours.'}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-3 mt-3">
                  <Link
                    href="/client"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] text-black font-mono uppercase tracking-wider font-bold text-xs transition-all"
                  >
                    <span>Open Client Portal</span>
                    <ArrowRight size={14} />
                  </Link>
                  <button
                    type="button"
                    onClick={() => setShowSuccess(false)}
                    className="px-5 py-2.5 rounded-lg border border-slate-200 dark:border-white/15 hover:bg-slate-100 dark:hover:bg-white/10 font-mono uppercase tracking-wider text-xs font-semibold transition-colors cursor-pointer"
                  >
                    Send Another Submission
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                {errorMessage && (
                  <div className="p-3.5 rounded-xl bg-red-500/10 border border-red-500/25 text-xs font-semibold text-red-500 flex items-center gap-2">
                    <AlertCircle size={15} className="shrink-0" />
                    <span>{errorMessage}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="firstName" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      First Name *
                    </label>
                    <input
                      type="text"
                      id="firstName"
                      value={formData.firstName}
                      onChange={handleChange}
                      placeholder="First Name"
                      className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:border-teal-500"
                      required
                    />
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="lastName" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Last Name
                    </label>
                    <input
                      type="text"
                      id="lastName"
                      value={formData.lastName}
                      onChange={handleChange}
                      placeholder="Last Name"
                      className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:border-teal-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="email" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Email Address *
                    </label>
                    <input
                      type="email"
                      id="email"
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="you@domain.com"
                      className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:border-teal-500"
                      required
                    />
                  </div>

                  {formType === 'inquiry' ? (
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="inquiryCategory" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        Inquiry Department
                      </label>
                      <select
                        id="inquiryCategory"
                        value={formData.inquiryCategory}
                        onChange={handleChange}
                        className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:border-teal-500"
                      >
                        <option value="support">Customer Support (Orders / Portal)</option>
                        <option value="business">Business Inquiries &amp; Quotes</option>
                        <option value="partnerships">Loyalty &amp; Partnership Programs</option>
                        <option value="general">General Question</option>
                      </select>
                    </div>
                  ) : (
                    <div className="flex flex-col gap-1.5">
                      <label htmlFor="phone" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                        Phone or Discord Handle
                      </label>
                      <input
                        type="text"
                        id="phone"
                        value={formData.phone}
                        onChange={handleChange}
                        placeholder="(555) 000-0000 or @discord"
                        className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:border-teal-500"
                      />
                    </div>
                  )}
                </div>

                {formType === 'request' && (
                  <>
                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="serviceCategory" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Discipline
                        </label>
                        <select
                          id="serviceCategory"
                          value={formData.serviceCategory}
                          onChange={handleChange}
                          className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-xs focus:outline-none focus:border-teal-500"
                        >
                          <option>Branding &amp; Visual Identity</option>
                          <option>Web App &amp; Storefront</option>
                          <option>Motion &amp; Broadcast Pack</option>
                          <option>3D Modeling &amp; Renders</option>
                          <option>Custom Full Package</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="budget" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Target Budget
                        </label>
                        <select
                          id="budget"
                          value={formData.budget}
                          onChange={handleChange}
                          className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-xs focus:outline-none focus:border-teal-500"
                        >
                          <option>Under $250</option>
                          <option>$250 – $500</option>
                          <option>$500 – $1,500</option>
                          <option>$1,500 – $5,000</option>
                          <option>$5,000+ Enterprise</option>
                        </select>
                      </div>

                      <div className="flex flex-col gap-1.5">
                        <label htmlFor="timeline" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                          Timeline
                        </label>
                        <select
                          id="timeline"
                          value={formData.timeline}
                          onChange={handleChange}
                          className="px-3.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-xs focus:outline-none focus:border-teal-500"
                        >
                          <option>Rush (48–72 Hours)</option>
                          <option>1–2 Weeks</option>
                          <option>2–4 Weeks</option>
                          <option>Flexible</option>
                        </select>
                      </div>
                    </div>

                    <div className="flex flex-col gap-2.5 p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/60 border border-slate-200/70 dark:border-slate-800">
                      <label className="flex items-center gap-2 cursor-pointer select-none text-xs font-semibold text-slate-700 dark:text-slate-300">
                        <input
                          type="checkbox"
                          checked={isOrganization}
                          onChange={(e) => setIsOrganization(e.target.checked)}
                          className="rounded accent-teal-500 h-4 w-4"
                        />
                        <span>Submitting on behalf of an Organization / Team / Company</span>
                      </label>

                      {isOrganization && (
                        <input
                          type="text"
                          id="company"
                          value={formData.company}
                          onChange={handleChange}
                          placeholder="Organization or Team Name *"
                          className="px-3.5 py-2 rounded-lg border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs focus:outline-none focus:border-teal-500"
                          required={isOrganization}
                        />
                      )}
                    </div>
                  </>
                )}

                {formType === 'inquiry' && (
                  <div className="flex flex-col gap-1.5">
                    <label htmlFor="company" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                      Organization / Brand (Optional)
                    </label>
                    <input
                      type="text"
                      id="company"
                      value={formData.company}
                      onChange={handleChange}
                      placeholder="Your Brand or Team"
                      className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:border-teal-500"
                    />
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="subject" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {formType === 'request' ? 'Project Title *' : 'Subject *'}
                  </label>
                  <input
                    type="text"
                    id="subject"
                    value={formData.subject}
                    onChange={handleChange}
                    placeholder={
                      formType === 'request'
                        ? 'e.g. Esports Team Rebrand & Animated Stream Suite'
                        : 'How can we help?'
                    }
                    className="px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:border-teal-500"
                    required
                  />
                </div>

                {formType === 'request' && (
                  <div className="space-y-2.5">
                    <label className="text-xs font-semibold text-slate-600 dark:text-slate-400 block">
                      Reference Files or Brief Link (Optional)
                    </label>
                    <div className="flex flex-col sm:flex-row gap-2">
                      <input
                        type="text"
                        id="fileUrl"
                        value={formData.fileUrl}
                        onChange={handleChange}
                        placeholder="Paste Google Drive, Figma, or Dropbox URL..."
                        className="flex-1 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-xs focus:outline-none focus:border-teal-500"
                      />
                      <label className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-800 hover:border-teal-500 text-xs font-bold cursor-pointer shrink-0">
                        <Upload size={13} className="text-teal-500" />
                        <span>Attach File</span>
                        <input type="file" onChange={handleFileAttach} className="hidden" />
                      </label>
                    </div>
                    {attachments.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {attachments.map((att) => (
                          <span
                            key={att.id}
                            className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-500/10 border border-teal-500/25 text-xs text-teal-600 dark:text-teal-400 font-medium"
                          >
                            <Paperclip size={11} />
                            <span className="truncate max-w-[180px]">{att.name}</span>
                            <button
                              type="button"
                              onClick={() =>
                                setAttachments((prev) => prev.filter((a) => a.id !== att.id))
                              }
                              className="hover:text-red-400 cursor-pointer"
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex flex-col gap-1.5">
                  <label htmlFor="message" className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    {formType === 'request' ? 'Project Scope & Requirements *' : 'Message *'}
                  </label>
                  <textarea
                    id="message"
                    rows={5}
                    value={formData.message}
                    onChange={handleChange}
                    placeholder={
                      formType === 'request'
                        ? 'Outline deliverables, visual direction, dimensions/formats, or links to inspiration...'
                        : 'Describe your question or how our team can assist...'
                    }
                    className="px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/70 text-sm focus:outline-none focus:border-teal-500 resize-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="flex items-center justify-center gap-2 rounded-lg bg-[#00FFDF] hover:bg-[#00E6C8] text-black font-mono uppercase tracking-[0.08em] font-bold text-xs py-3.5 mt-1 shadow-[0_0_24px_rgba(0,255,223,0.18)] disabled:opacity-50 transition-all cursor-pointer"
                >
                  {submitting ? (
                    <Loader2 size={16} className="animate-spin" />
                  ) : (
                    <Send size={15} />
                  )}
                  <span>
                    {submitting
                      ? 'Submitting...'
                      : formType === 'request'
                        ? 'Submit Project Request'
                        : 'Send Inquiry'}
                  </span>
                </button>
              </form>
            )}
          </div>

          {/* Right Info Stack (5 cols) — Distinct Support Email vs Business Email */}
          <div className="lg:col-span-5 flex flex-col gap-5 w-full">
            {/* Support Email Card */}
            <div className="studio-card rounded-2xl p-6 flex items-start gap-4 border-l-4 border-l-[#00FFDF]">
              <div className="h-11 w-11 rounded-lg bg-[#00FFDF]/10 text-slate-900 dark:text-[#00FFDF] flex items-center justify-center shrink-0">
                <LifeBuoy size={20} />
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[11px] font-semibold text-slate-800 dark:text-[#00FFDF] uppercase tracking-wider">
                  Customer Support Email
                </span>
                <a
                  href={`mailto:${supportEmail}`}
                  className="font-bold text-base text-slate-900 dark:text-white hover:text-[#00FFDF] transition-colors"
                >
                  {supportEmail}
                </a>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  For order downloads, Client Portal assistance, billing help, and technical support.
                </p>
              </div>
            </div>

            {/* Business Email Card */}
            <div className="studio-card rounded-2xl p-6 flex items-start gap-4 border-l-4 border-l-[#7F27FF]">
              <div className="h-11 w-11 rounded-lg bg-[#7F27FF]/15 text-[#C499FF] flex items-center justify-center shrink-0">
                <Briefcase size={20} />
              </div>
              <div className="flex flex-col gap-1">
                <span className="font-mono text-[11px] font-semibold text-[#C499FF] uppercase tracking-wider">
                  Business Inquiries Only
                </span>
                <a
                  href={`mailto:${businessEmail}`}
                  className="font-bold text-base text-slate-900 dark:text-white hover:text-[#C499FF] transition-colors break-all"
                >
                  {businessEmail}
                </a>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Dedicated exclusively to business deals — custom project quotes, loyalty &amp; partnership programs, and commercial inquiries.
                </p>
              </div>
            </div>

            {/* Direct Phone */}
            <div className="studio-card rounded-2xl p-5 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-black border border-slate-200/70 dark:border-white/10 text-slate-800 dark:text-[#00FFDF] flex items-center justify-center shrink-0">
                <Phone size={17} />
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Direct Studio Line
                </span>
                <a
                  href={`tel:${siteContent.contactPage.phone}`}
                  className="font-bold text-sm hover:text-[#00FFDF] transition-colors"
                >
                  {siteContent.contactPage.phone}
                </a>
              </div>
            </div>

            {/* Discord & Response SLA */}
            <div className="studio-card rounded-2xl p-5 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-black border border-slate-200/70 dark:border-white/10 text-slate-800 dark:text-[#00FFDF] flex items-center justify-center shrink-0">
                <Share2 size={17} />
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Studio Discord
                </span>
                <a
                  href={siteContent.contactPage.discordUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="font-bold text-sm text-slate-800 dark:text-[#00FFDF] hover:underline"
                >
                  Join Community Server &rarr;
                </a>
              </div>
            </div>

            <div className="studio-card rounded-2xl p-5 flex items-center gap-4">
              <div className="h-10 w-10 rounded-lg bg-slate-100 dark:bg-black border border-slate-200/70 dark:border-white/10 text-[#C499FF] flex items-center justify-center shrink-0">
                <Shield size={17} />
              </div>
              <div className="flex flex-col">
                <span className="font-mono text-[10px] font-semibold text-slate-400 uppercase tracking-wider">
                  Response SLA
                </span>
                <span className="font-bold text-sm">
                  {siteContent.contactPage.responseTimeText || '24 ~ 48 Hours Guaranteed'}
                </span>
              </div>
            </div>
          </div>
        </section>
      </main>

      <Footer />
    </>
  );
}
