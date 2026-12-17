'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { useUser } from '@clerk/nextjs';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import {
  ShieldAlert,
  Briefcase,
  Users,
  CheckCircle2,
  ExternalLink,
  Loader2,
  Play,
  Pause,
  Square,
  UserPlus,
  Check,
  Clock,
  DollarSign,
  TrendingUp,
  Calendar,
  Building2,
  Percent,
  Radio,
  Trash2,
} from 'lucide-react';

interface Collaborator {
  user_id: string;
  user_name: string;
}

interface Task {
  id: string;
  client_name: string;
  client_email: string;
  client_phone?: string;
  subject: string;
  description: string;
  file_url?: string;
  status: 'pending' | 'approved' | 'claimed' | 'completed';
  assigned_to_id?: string;
  assigned_to_name?: string;
  created_at: string;
  download_url?: string;
  invoice_amount?: number;
  payout_cut_percentage?: number;
  scope_type?: 'personal' | 'organization';
  organization_name?: string;
  collaborators: Collaborator[];
}

interface OnlineSession {
  user_id: string;
  user_name: string;
  user_email: string;
  user_role: string;
  task_id?: string;
  task_title: string;
  note?: string;
  status: 'active' | 'paused' | 'idle';
  started_at: string;
  last_heartbeat_at: string;
  live_seconds: number;
}

interface TimesheetLog {
  id: string;
  user_id: string;
  user_name: string;
  user_email: string;
  task_id?: string;
  task_title: string;
  note?: string;
  started_at: string;
  ended_at: string;
  duration_seconds: number;
}

function formatDuration(totalSec: number): string {
  const safe = Math.max(0, Math.floor(totalSec));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  return `${String(hrs).padStart(2, '0')}:${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export default function TeamPortal() {
  const { user, isLoaded, isSignedIn } = useUser();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'open' | 'active' | 'completed' | 'payouts' | 'timesheet'>('open');

  // Online Presence & Active Work Timesheet State
  const [onlineSessions, setOnlineSessions] = useState<OnlineSession[]>([]);
  const [mySession, setMySession] = useState<OnlineSession | null>(null);
  const [timesheetLogs, setTimesheetLogs] = useState<TimesheetLog[]>([]);
  const [liveSeconds, setLiveSeconds] = useState<number>(0);
  const [selectedTaskTitle, setSelectedTaskTitle] = useState<string>('General Studio Production');
  const [workNote, setWorkNote] = useState<string>('');
  const [clockBusy, setClockBusy] = useState<boolean>(false);

  const lastActivityRef = useRef<number>(Date.now());

  const fetchTasks = useCallback(async () => {
    try {
      const response = await fetch('/api/team/tasks', { cache: 'no-store' });
      const data = await response.json();
      if (response.ok) {
        setTasks(data.tasks || []);
      }
    } catch (e) {
      console.error('Error fetching team tasks:', e);
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchTimesheet = useCallback(async () => {
    try {
      const res = await fetch('/api/team/timesheet', { cache: 'no-store' });
      const data = await res.json();
      if (res.ok) {
        setOnlineSessions(data.onlineSessions || []);
        setMySession(data.mySession || null);
        setLiveSeconds(data.mySession?.live_seconds || 0);
        setTimesheetLogs(data.logs || []);

        if (typeof window !== 'undefined') {
          if (data.mySession) {
            localStorage.setItem('eternals_active_timesheet', JSON.stringify(data.mySession));
          } else {
            localStorage.removeItem('eternals_active_timesheet');
          }
          window.dispatchEvent(new Event('eternals-timesheet-change'));
        }
      }
    } catch {}
  }, []);

  useEffect(() => {
    if (!isLoaded) return;

    if (!isSignedIn) {
      window.location.href = `/sign-in?redirect_url=${encodeURIComponent(window.location.href)}`;
      return;
    }

    const role = user?.publicMetadata?.role;
    const hasAccess = role === 'admin' || role === 'team';
    if (!hasAccess) {
      setLoading(false);
      return;
    }

    fetchTasks();
    fetchTimesheet();
  }, [user, isLoaded, isSignedIn, fetchTasks, fetchTimesheet]);

  // Track user mouse/keyboard activity for honest idle detection
  useEffect(() => {
    const markActive = () => {
      lastActivityRef.current = Date.now();
    };
    window.addEventListener('mousemove', markActive);
    window.addEventListener('keydown', markActive);
    window.addEventListener('click', markActive);
    return () => {
      window.removeEventListener('mousemove', markActive);
      window.removeEventListener('keydown', markActive);
      window.removeEventListener('click', markActive);
    };
  }, []);

  // Tick local timer every second when actively working
  useEffect(() => {
    if (!mySession || mySession.status !== 'active') return;
    const timer = setInterval(() => {
      setLiveSeconds((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [mySession]);

  // Send heartbeat every 45 seconds when clocked in to keep online presence & idle detection live
  useEffect(() => {
    if (!mySession) return;
    const beat = setInterval(async () => {
      const idleMs = Date.now() - lastActivityRef.current;
      const isIdle = idleMs > 15 * 60 * 1000;
      await fetch('/api/team/timesheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'heartbeat', idle: isIdle }),
      }).catch(() => {});
      fetchTimesheet();
    }, 45000);
    return () => clearInterval(beat);
  }, [mySession, fetchTimesheet]);

  const handleClockAction = async (action: 'clock_in' | 'pause' | 'resume' | 'clock_out') => {
    setClockBusy(true);
    try {
      const matchedTask = tasks.find((t) => t.subject === selectedTaskTitle);
      const res = await fetch('/api/team/timesheet', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action,
          taskId: matchedTask?.id,
          taskTitle: selectedTaskTitle,
          note: workNote,
        }),
      });
      if (res.ok) {
        if (action === 'clock_out') setWorkNote('');
        await fetchTimesheet();
      }
    } finally {
      setClockBusy(false);
    }
  };

  if (!isLoaded || loading) {
    return (
      <>
        <Navbar />
        <div className="min-h-[70vh] flex items-center justify-center">
          <p className="text-sm font-medium text-slate-500 animate-pulse">
            Verifying Team Authorization...
          </p>
        </div>
        <Footer />
      </>
    );
  }

  const role = user?.publicMetadata?.role;
  const hasAccess = role === 'admin' || role === 'team';

  if (!hasAccess) {
    return (
      <>
        <Navbar />
        <div className="min-h-[75vh] flex flex-col items-center justify-center py-12 px-6 text-center">
          <ShieldAlert size={56} className="text-red-500 mb-4" />
          <h1 className="text-2xl font-bold text-slate-900 dark:text-white">Access Denied</h1>
          <p className="text-sm text-slate-500 mt-2 max-w-sm">
            Team or Administrative role required. Contact studio leadership to authorize your account.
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

  const handleClaimTask = async (taskId: string) => {
    if (!confirm('Claim this project task?')) return;
    setActionLoadingId(taskId);
    try {
      const response = await fetch('/api/team/tasks/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: taskId }),
      });
      if (response.ok) {
        await fetchTasks();
        setActiveTab('active');
      }
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleJoinCollaboration = async (taskId: string) => {
    setActionLoadingId(taskId);
    try {
      const response = await fetch('/api/team/tasks/collaborate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: taskId }),
      });
      if (response.ok) await fetchTasks();
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleCompleteTask = async (taskId: string) => {
    const downloadUrl =
      prompt('Enter the final deliverables download URL for the client (optional):') || '';
    if (!confirm('Mark this task complete and deliver to Client Portal?')) return;
    setActionLoadingId(taskId);
    try {
      const response = await fetch('/api/team/tasks/complete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ requestId: taskId, downloadUrl }),
      });
      if (response.ok) await fetchTasks();
    } finally {
      setActionLoadingId(null);
    }
  };

  const calculateTaskCut = (t: Task) => {
    const quote = Number(t.invoice_amount || 0);
    const cutPct = Number(t.payout_cut_percentage || 70);
    const totalCutPool = (quote * cutPct) / 100;
    const teamCount = Math.max(1, (t.assigned_to_id ? 1 : 0) + (t.collaborators?.length || 0));
    const memberShare = totalCutPool / teamCount;
    return { quote, cutPct, totalCutPool, teamCount, memberShare };
  };

  const openTasks = tasks.filter((t) => t.status === 'approved');
  const activeTasks = tasks.filter((t) => t.status === 'claimed');
  const completedTasks = tasks.filter((t) => t.status === 'completed');

  const completedMemberCutTotal = completedTasks
    .filter((t) => t.assigned_to_id === user?.id || t.collaborators?.some((c) => c.user_id === user?.id))
    .reduce((sum, t) => sum + calculateTaskCut(t).memberShare, 0);

  const inProgressMemberCutTotal = activeTasks
    .filter((t) => t.assigned_to_id === user?.id || t.collaborators?.some((c) => c.user_id === user?.id))
    .reduce((sum, t) => sum + calculateTaskCut(t).memberShare, 0);

  const myLogs = timesheetLogs.filter((l) => l.user_id === user?.id);
  const weekAgoMs = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const myWeeklySeconds =
    myLogs
      .filter((l) => new Date(l.started_at).getTime() >= weekAgoMs)
      .reduce((s, l) => s + l.duration_seconds, 0) + (mySession ? liveSeconds : 0);

  return (
    <>
      <Navbar />

      <main className="flex-1 py-12 px-6 sm:px-8">
        <div className="mx-auto max-w-7xl space-y-8">
          {/* Header */}
          <section className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="h-12 w-12 rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-800 shrink-0">
                <img src="/eternals-logo.jpg" alt="Eternals Studio" className="w-full h-full object-cover" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-slate-950 dark:text-white">
                  Team Portal
                </h1>
                <p className="text-xs font-mono uppercase tracking-wider text-teal-600 dark:text-teal-400">
                  Tasks, Active Work Timesheets &amp; Weekly Payouts
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold bg-emerald-500/10 text-emerald-500 border border-emerald-500/25">
                <Radio size={13} className="animate-pulse" />
                <span>{onlineSessions.length} Online Now</span>
              </span>
              <span className="text-xs font-semibold bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-3 py-1.5 rounded-full">
                {role === 'admin' ? 'Administrator' : 'Team Member'}
              </span>
            </div>
          </section>

          {/* LIVE ONLINE PRESENCE & ACTIVE WORK TIMESHEET BAR */}
          <section className="studio-card rounded-3xl p-6 bg-slate-950 text-white border-slate-800 space-y-5">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span
                    className={`h-2.5 w-2.5 rounded-full ${
                      mySession?.status === 'active'
                        ? 'bg-emerald-400 animate-pulse'
                        : mySession?.status === 'paused'
                          ? 'bg-amber-400'
                          : 'bg-slate-600'
                    }`}
                  />
                  <span className="font-mono text-xs uppercase tracking-[0.18em] text-teal-400 font-semibold">
                    Live Active-Work Timesheet
                  </span>
                </div>
                <p className="text-xs text-slate-400">
                  Clock in when actively working so the team knows you’re online and your weekly hours stay tracked automatically.
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="text-right">
                  <span className="font-mono text-[10px] uppercase text-slate-400 block">
                    Current Session
                  </span>
                  <span className="font-mono text-2xl sm:text-3xl font-bold text-white">
                    {formatDuration(liveSeconds)}
                  </span>
                </div>

                {!mySession ? (
                  <button
                    type="button"
                    disabled={clockBusy}
                    onClick={() => handleClockAction('clock_in')}
                    className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs shadow-lg cursor-pointer disabled:opacity-50"
                  >
                    <Play size={14} className="fill-current" />
                    <span>Clock In &amp; Go Online</span>
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    {mySession.status === 'active' ? (
                      <button
                        type="button"
                        disabled={clockBusy}
                        onClick={() => handleClockAction('pause')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-amber-500/20 hover:bg-amber-500/30 border border-amber-500/40 text-amber-300 font-bold text-xs cursor-pointer"
                      >
                        <Pause size={13} />
                        <span>Pause</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={clockBusy}
                        onClick={() => handleClockAction('resume')}
                        className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/40 text-emerald-300 font-bold text-xs cursor-pointer"
                      >
                        <Play size={13} />
                        <span>Resume</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={clockBusy}
                      onClick={() => handleClockAction('clock_out')}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-rose-500 hover:bg-rose-400 text-white font-bold text-xs cursor-pointer"
                    >
                      <Square size={12} className="fill-current" />
                      <span>Clock Out</span>
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* Task Selector & Work Note */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-800/80">
              <div>
                <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                  Working On
                </label>
                <select
                  value={mySession ? mySession.task_title : selectedTaskTitle}
                  disabled={Boolean(mySession)}
                  onChange={(e) => setSelectedTaskTitle(e.target.value)}
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-100 disabled:opacity-60"
                >
                  <option value="General Studio Production">General Studio Production</option>
                  <option value="Client Support & Revisions">Client Support &amp; Revisions</option>
                  <option value="Store Asset Creation">Store Asset Creation</option>
                  {activeTasks.map((t) => (
                    <option key={t.id} value={t.subject}>
                      Task: {t.subject}
                    </option>
                  ))}
                  {openTasks.map((t) => (
                    <option key={t.id} value={t.subject}>
                      Queue: {t.subject}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="text-[10px] font-mono uppercase text-slate-400 block mb-1">
                  Session Note (Optional)
                </label>
                <input
                  type="text"
                  value={workNote}
                  onChange={(e) => setWorkNote(e.target.value)}
                  placeholder="e.g. Animating stinger transitions in After Effects..."
                  className="w-full px-3.5 py-2 rounded-xl bg-slate-900 border border-slate-800 text-xs text-slate-100 focus:outline-none focus:border-teal-500"
                />
              </div>
            </div>

            {/* Who's Online Now Strip */}
            {onlineSessions.length > 0 && (
              <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center gap-2.5">
                <span className="font-mono text-[10px] uppercase tracking-wider text-slate-400">
                  Online Roster:
                </span>
                {onlineSessions.map((sess) => (
                  <span
                    key={sess.user_id}
                    className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900 border border-slate-800 text-xs"
                  >
                    <span
                      className={`h-2 w-2 rounded-full ${
                        sess.status === 'active'
                          ? 'bg-emerald-400'
                          : sess.status === 'idle'
                            ? 'bg-amber-400'
                            : 'bg-slate-500'
                      }`}
                    />
                    <strong className="text-slate-100">{sess.user_name}</strong>
                    <span className="text-slate-400 text-[11px] truncate max-w-[160px]">
                      {sess.task_title}
                    </span>
                    <span className="font-mono text-[10px] text-teal-400">
                      {formatDuration(sess.live_seconds)}
                    </span>
                  </span>
                ))}
              </div>
            )}
          </section>

          {/* Earnings & Weekly Hours KPI Row */}
          <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="studio-card rounded-2xl p-5 flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">
                  Your Weekly Hours
                </span>
                <div className="text-2xl font-bold font-mono text-teal-600 dark:text-teal-400 mt-1">
                  {(myWeeklySeconds / 3600).toFixed(2)}h
                </div>
              </div>
              <Clock size={20} className="text-teal-500" />
            </div>

            <div className="studio-card rounded-2xl p-5 flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">
                  Est. Weekly Payout
                </span>
                <div className="text-2xl font-bold font-mono text-slate-950 dark:text-white mt-1">
                  ${(completedMemberCutTotal + inProgressMemberCutTotal).toFixed(2)}
                </div>
              </div>
              <DollarSign size={20} className="text-teal-500" />
            </div>

            <div className="studio-card rounded-2xl p-5 flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">
                  Completed Cut
                </span>
                <div className="text-2xl font-bold font-mono text-emerald-500 mt-1">
                  ${completedMemberCutTotal.toFixed(2)}
                </div>
              </div>
              <TrendingUp size={20} className="text-emerald-500" />
            </div>

            <div className="studio-card rounded-2xl p-5 flex items-center justify-between">
              <div>
                <span className="font-mono text-[10px] uppercase text-slate-400">
                  In-Progress Cut
                </span>
                <div className="text-2xl font-bold font-mono text-amber-500 mt-1">
                  ${inProgressMemberCutTotal.toFixed(2)}
                </div>
              </div>
              <Percent size={20} className="text-amber-500" />
            </div>
          </section>

          {/* Tabs */}
          <div className="flex border-b border-slate-200/70 dark:border-slate-800 gap-6 overflow-x-auto">
            {[
              { id: 'open', label: `Open Queue (${openTasks.length})`, icon: Briefcase },
              { id: 'active', label: `In Progress (${activeTasks.length})`, icon: Play },
              { id: 'completed', label: `Completed (${completedTasks.length})`, icon: CheckCircle2 },
              { id: 'timesheet', label: `Timesheet Logs (${timesheetLogs.length})`, icon: Clock },
              { id: 'payouts', label: 'Weekly Payouts', icon: DollarSign },
            ].map((t) => {
              const Icon = t.icon;
              return (
                <button
                  key={t.id}
                  onClick={() => setActiveTab(t.id as any)}
                  className={`pb-3 font-semibold text-xs border-b-2 transition-colors cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
                    activeTab === t.id
                      ? 'border-teal-500 text-teal-500'
                      : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Icon size={14} />
                  <span>{t.label}</span>
                </button>
              );
            })}
          </div>

          {/* Tab Panel Container */}
          <div className="studio-card rounded-3xl p-6 md:p-8 min-h-[360px]">
            {activeTab === 'open' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {openTasks.length === 0 ? (
                  <p className="col-span-2 text-center text-xs text-slate-500 py-14">
                    No unclaimed tasks in queue right now.
                  </p>
                ) : (
                  openTasks.map((task) => (
                    <div
                      key={task.id}
                      className="p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-2">
                        <h3 className="font-bold text-base text-slate-900 dark:text-white">
                          {task.subject}
                        </h3>
                        <p className="text-xs text-slate-500 whitespace-pre-wrap line-clamp-4">
                          {task.description}
                        </p>
                        <div className="text-xs text-slate-500 pt-2 border-t border-slate-200/50 dark:border-slate-800 space-y-1">
                          <div>
                            Client: <strong>{task.client_name}</strong> ({task.client_email})
                          </div>
                          {task.file_url && (
                            <a
                              href={task.file_url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-teal-500 hover:underline"
                            >
                              <span>Reference Link</span>
                              <ExternalLink size={11} />
                            </a>
                          )}
                        </div>
                      </div>
                      <button
                        onClick={() => handleClaimTask(task.id)}
                        disabled={actionLoadingId === task.id}
                        className="w-full py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        {actionLoadingId === task.id ? (
                          <Loader2 size={14} className="animate-spin" />
                        ) : (
                          <Play size={13} />
                        )}
                        <span>Claim Task</span>
                      </button>
                    </div>
                  ))
                )}
              </div>
            )}

            {activeTab === 'active' && (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {activeTasks.length === 0 ? (
                  <p className="col-span-2 text-center text-xs text-slate-500 py-14">
                    No tasks currently in progress.
                  </p>
                ) : (
                  activeTasks.map((task) => {
                    const isOwner = task.assigned_to_id === user?.id;
                    const isCollab = task.collaborators.some((c) => c.user_id === user?.id);
                    return (
                      <div
                        key={task.id}
                        className="p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/40 flex flex-col justify-between gap-4"
                      >
                        <div className="space-y-2">
                          <div className="flex items-start justify-between gap-2">
                            <h3 className="font-bold text-base text-slate-900 dark:text-white">
                              {task.subject}
                            </h3>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-500/15 text-teal-500">
                              Active
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 whitespace-pre-wrap line-clamp-3">
                            {task.description}
                          </p>
                          <div className="text-xs text-slate-500 pt-2 border-t border-slate-200/50 dark:border-slate-800 space-y-1">
                            <div>
                              Lead: <strong className="text-teal-500">{task.assigned_to_name}</strong>
                            </div>
                            <div>
                              Client: <strong>{task.client_name}</strong> ({task.client_email})
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center gap-2.5">
                          {(isOwner || role === 'admin') && (
                            <button
                              onClick={() => handleCompleteTask(task.id)}
                              disabled={actionLoadingId === task.id}
                              className="flex-1 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-slate-950 font-bold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <Check size={13} />
                              <span>Complete &amp; Deliver</span>
                            </button>
                          )}
                          {!isOwner && !isCollab && (
                            <button
                              onClick={() => handleJoinCollaboration(task.id)}
                              disabled={actionLoadingId === task.id}
                              className="flex-1 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
                            >
                              <UserPlus size={13} />
                              <span>Collaborate</span>
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'completed' && (
              <div className="space-y-3">
                {completedTasks.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-14">No completed tasks yet.</p>
                ) : (
                  completedTasks.map((task) => {
                    const fin = calculateTaskCut(task);
                    return (
                      <div
                        key={task.id}
                        className="p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-bold text-sm">{task.subject}</span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-500/15 text-emerald-500">
                              Completed
                            </span>
                            <span className="text-[10px] font-mono text-teal-500">
                              Cut ({fin.cutPct}%): ${fin.memberShare.toFixed(2)}
                            </span>
                          </div>
                          <span className="text-xs text-slate-500">
                            Lead: {task.assigned_to_name} &bull; Client: {task.client_name}
                          </span>
                        </div>
                        {task.download_url && (
                          <a
                            href={task.download_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-bold text-teal-500 hover:underline"
                          >
                            <span>Deliverables</span>
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            )}

            {activeTab === 'timesheet' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-base">Logged Work Sessions</h3>
                    <p className="text-xs text-slate-500">
                      Automatic timesheet records from team clock-ins and active work sessions.
                    </p>
                  </div>
                </div>

                {timesheetLogs.length === 0 ? (
                  <p className="text-center text-xs text-slate-500 py-14">
                    No completed work sessions logged yet. Click &ldquo;Clock In &amp; Go Online&rdquo; above to begin tracking.
                  </p>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-slate-200/70 dark:border-slate-800 text-slate-400 font-mono uppercase text-[10px]">
                          <th className="pb-3">Member</th>
                          <th className="pb-3">Task / Focus</th>
                          <th className="pb-3">Note</th>
                          <th className="pb-3">Started</th>
                          <th className="pb-3">Duration</th>
                          <th className="pb-3 text-right">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        {timesheetLogs.map((log) => (
                          <tr
                            key={log.id}
                            className="border-b border-slate-200/40 dark:border-slate-800/60 last:border-0"
                          >
                            <td className="py-3 font-semibold">{log.user_name}</td>
                            <td className="py-3 text-teal-600 dark:text-teal-400 font-medium">
                              {log.task_title}
                            </td>
                            <td className="py-3 text-slate-500 max-w-xs truncate">
                              {log.note || '—'}
                            </td>
                            <td className="py-3 text-slate-400">
                              {new Date(log.started_at).toLocaleString()}
                            </td>
                            <td className="py-3 font-mono font-bold">
                              {formatDuration(log.duration_seconds)}
                            </td>
                            <td className="py-3 text-right">
                              {(role === 'admin' || log.user_id === user?.id) && (
                                <button
                                  onClick={async () => {
                                    await fetch(`/api/team/timesheet?id=${encodeURIComponent(log.id)}`, {
                                      method: 'DELETE',
                                    });
                                    fetchTimesheet();
                                  }}
                                  className="text-slate-400 hover:text-red-500 cursor-pointer"
                                  title="Delete entry"
                                >
                                  <Trash2 size={13} />
                                </button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {activeTab === 'payouts' && (
              <div className="space-y-4">
                <div className="flex items-center justify-between flex-wrap gap-3 pb-3 border-b border-slate-200/70 dark:border-slate-800">
                  <div>
                    <h3 className="font-bold text-base">Weekly Payouts &amp; Revenue Cuts</h3>
                    <p className="text-xs text-slate-500">
                      Team revenue splits disbursed every Friday.
                    </p>
                  </div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-500/10 text-teal-500 border border-teal-500/25 text-xs font-bold">
                    <Calendar size={13} />
                    <span>Next Run: Friday</span>
                  </span>
                </div>

                {tasks.map((task) => {
                  const fin = calculateTaskCut(task);
                  const isOnTask =
                    task.assigned_to_id === user?.id ||
                    task.collaborators.some((c) => c.user_id === user?.id);
                  return (
                    <div
                      key={task.id}
                      className="p-5 rounded-2xl border border-slate-200/70 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-sm">{task.subject}</span>
                          {task.scope_type === 'organization' && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-500/10 text-indigo-400">
                              <Building2 size={10} />
                              {task.organization_name || 'Org'}
                            </span>
                          )}
                        </div>
                        <span className="text-xs text-slate-500">
                          Lead: {task.assigned_to_name || 'Unassigned'} &bull; Split among {fin.teamCount}
                        </span>
                      </div>
                      <div className="flex items-center gap-5 font-mono text-xs">
                        <div>
                          <span className="text-[10px] text-slate-400 block">Quote</span>
                          <span className="font-bold">${fin.quote.toFixed(2)}</span>
                        </div>
                        <div>
                          <span className="text-[10px] text-slate-400 block">Your Cut</span>
                          <span className="font-bold text-teal-500">
                            ${isOnTask ? fin.memberShare.toFixed(2) : '0.00'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </main>

      <Footer />
    </>
  );
}
