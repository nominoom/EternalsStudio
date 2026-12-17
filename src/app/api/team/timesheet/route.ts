import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth';
import {
  getStudioStore,
  updateStudioStore,
  ActiveWorkSession,
  TimesheetLog,
} from '@/lib/studioStore';
import { logEvent } from '@/lib/logger';

export const dynamic = 'force-dynamic';

const STALE_SESSION_MS = 1000 * 60 * 60 * 8; // 8 hours without heartbeat auto-closes
const IDLE_THRESHOLD_MS = 1000 * 60 * 15; // 15 minutes without activity marks idle

function computeLiveElapsedSeconds(session: ActiveWorkSession, nowMs: number): number {
  if (session.status !== 'active' || !session.resumed_at) {
    return session.accumulated_seconds;
  }
  const resumedMs = new Date(session.resumed_at).getTime();
  const delta = Math.max(0, Math.floor((nowMs - resumedMs) / 1000));
  return session.accumulated_seconds + delta;
}

export async function GET(): Promise<Response> {
  try {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const role = user.publicMetadata?.role;
    if (role !== 'admin' && role !== 'team') {
      return NextResponse.json({ error: 'Team or Admin role required' }, { status: 403 });
    }

    const nowMs = Date.now();
    const store = await getStudioStore();

    const activeList: Array<ActiveWorkSession & { live_seconds: number }> = [];
    for (const sess of Object.values(store.activeWorkSessions)) {
      const lastBeatMs = new Date(sess.last_heartbeat_at).getTime();
      if (nowMs - lastBeatMs > STALE_SESSION_MS) continue;

      const isIdle =
        sess.status === 'active' && nowMs - lastBeatMs > IDLE_THRESHOLD_MS;

      activeList.push({
        ...sess,
        status: isIdle ? 'idle' : sess.status,
        live_seconds: computeLiveElapsedSeconds(sess, isIdle ? lastBeatMs : nowMs),
      });
    }

    return NextResponse.json({
      onlineSessions: activeList,
      mySession: activeList.find((s) => s.user_id === user.id) || null,
      logs: store.timesheetLogs,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const role = String(user.publicMetadata?.role || '');
    if (role !== 'admin' && role !== 'team') {
      return NextResponse.json({ error: 'Team or Admin role required' }, { status: 403 });
    }

    const body = await req.json();
    const action = String(body.action || '');
    const nowIso = new Date().toISOString();
    const nowMs = Date.now();

    const userEmail = user.emailAddresses?.[0]?.emailAddress || '';
    const userName = user.firstName
      ? `${user.firstName} ${user.lastName || ''}`.trim()
      : userEmail.split('@')[0] || 'Team Member';

    let createdLog: TimesheetLog | null = null;

    const updated = await updateStudioStore((curr) => {
      const sessions = { ...curr.activeWorkSessions };
      const existing = sessions[user.id];

      if (action === 'clock_in') {
        sessions[user.id] = {
          user_id: user.id,
          user_name: userName,
          user_email: userEmail,
          user_role: role,
          task_id: body.taskId || undefined,
          task_title: body.taskTitle || 'General Studio Production',
          note: body.note || '',
          status: 'active',
          started_at: nowIso,
          last_heartbeat_at: nowIso,
          accumulated_seconds: 0,
          resumed_at: nowIso,
        };
        return { ...curr, activeWorkSessions: sessions };
      }

      if (!existing) {
        return curr;
      }

      if (action === 'heartbeat') {
        const isUserIdle = Boolean(body.idle);
        if (isUserIdle && existing.status === 'active') {
          // Freeze accumulated time when browser reports user idle
          const totalSoFar = computeLiveElapsedSeconds(existing, nowMs);
          sessions[user.id] = {
            ...existing,
            status: 'idle',
            accumulated_seconds: totalSoFar,
            resumed_at: null,
            last_heartbeat_at: nowIso,
          };
        } else if (!isUserIdle && existing.status === 'idle') {
          sessions[user.id] = {
            ...existing,
            status: 'active',
            resumed_at: nowIso,
            last_heartbeat_at: nowIso,
          };
        } else {
          sessions[user.id] = {
            ...existing,
            ...(body.note !== undefined ? { note: String(body.note) } : {}),
            ...(body.taskTitle !== undefined ? { task_title: String(body.taskTitle) } : {}),
            last_heartbeat_at: nowIso,
          };
        }
        return { ...curr, activeWorkSessions: sessions };
      }

      if (action === 'pause') {
        const totalSoFar = computeLiveElapsedSeconds(existing, nowMs);
        sessions[user.id] = {
          ...existing,
          status: 'paused',
          accumulated_seconds: totalSoFar,
          resumed_at: null,
          last_heartbeat_at: nowIso,
        };
        return { ...curr, activeWorkSessions: sessions };
      }

      if (action === 'resume') {
        sessions[user.id] = {
          ...existing,
          status: 'active',
          resumed_at: nowIso,
          last_heartbeat_at: nowIso,
        };
        return { ...curr, activeWorkSessions: sessions };
      }

      if (action === 'clock_out') {
        const finalSeconds = Math.max(1, computeLiveElapsedSeconds(existing, nowMs));
        delete sessions[user.id];

        createdLog = {
          id: `ts-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          user_id: existing.user_id,
          user_name: existing.user_name,
          user_email: existing.user_email,
          task_id: existing.task_id,
          task_title: existing.task_title,
          note: body.note !== undefined ? String(body.note) : existing.note,
          started_at: existing.started_at,
          ended_at: nowIso,
          duration_seconds: finalSeconds,
        };

        return {
          ...curr,
          activeWorkSessions: sessions,
          timesheetLogs: [createdLog, ...curr.timesheetLogs].slice(0, 500),
        };
      }

      return curr;
    });

    if (action === 'clock_in') {
      await logEvent(
        'evt_timesheet_clock_in',
        'auth',
        'info',
        `${userName} clocked in on "${body.taskTitle || 'General Studio Production'}".`,
        { user_id: user.id, task: body.taskTitle }
      );
    } else if (action === 'clock_out' && createdLog) {
      const mins = Math.round((createdLog as TimesheetLog).duration_seconds / 60);
      await logEvent(
        'evt_timesheet_clock_out',
        'auth',
        'success',
        `${userName} clocked out (${mins} min logged on "${(createdLog as TimesheetLog).task_title}").`,
        { user_id: user.id, duration_seconds: (createdLog as TimesheetLog).duration_seconds }
      );
    }

    const mySess = updated.activeWorkSessions[user.id] || null;
    return NextResponse.json({
      success: true,
      mySession: mySess
        ? { ...mySess, live_seconds: computeLiveElapsedSeconds(mySess, nowMs) }
        : null,
      log: createdLog,
      logs: updated.timesheetLogs,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request): Promise<Response> {
  try {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;
    const user = auth.user;
    const isAdmin = user.publicMetadata?.role === 'admin';

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Missing timesheet log id' }, { status: 400 });
    }

    await updateStudioStore((curr) => ({
      ...curr,
      timesheetLogs: curr.timesheetLogs.filter(
        (log) => log.id !== id || (!isAdmin && log.user_id !== user.id)
      ),
    }));

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
