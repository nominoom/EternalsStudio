import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
import { logEvent } from '@/lib/logger';
import { updateStudioStore } from '@/lib/studioStore';

export async function DELETE(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const { searchParams } = new URL(req.url);
    const requestId = searchParams.get('id');
    const purge = searchParams.get('purge') === 'true';

    if (!requestId) {
      return NextResponse.json({ error: 'Missing required query parameter: id' }, { status: 400 });
    }

    const nowIso = new Date().toISOString();

    try {
      if (purge) {
        await supabaseAdmin.from('project_requests').delete().eq('id', requestId);
      } else {
        await supabaseAdmin
          .from('project_requests')
          .update({ deleted_at: nowIso })
          .eq('id', requestId);
      }
    } catch {
      // Handled in fallbackRequests below
    }

    await updateStudioStore((curr) => ({
      ...curr,
      fallbackRequests: purge
        ? curr.fallbackRequests.filter((r) => r.id !== requestId)
        : curr.fallbackRequests.map((r) =>
            r.id === requestId ? { ...r, deleted_at: nowIso } : r
          ),
    }));

    const adminEmail = user.emailAddresses?.[0]?.emailAddress || 'admin@eternals.studio';
    await logEvent(
      purge ? 'evt_request_purged' : 'evt_request_soft_deleted',
      'database',
      'warning',
      `Administrator ${purge ? 'permanently purged' : 'soft deleted'} project request ID: ${requestId}.`,
      { actor: adminEmail, request_id: requestId }
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[Admin Request DELETE] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

// PATCH: Restore a soft-deleted project request OR update status / payout_cut_percentage / assignee / download_url
export async function PATCH(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const body = await req.json();
    const { requestId, status, payout_cut_percentage, assigned_to_name, download_url } = body;

    if (!requestId) {
      return NextResponse.json({ error: 'Missing required field: requestId' }, { status: 400 });
    }

    const patchPayload: Record<string, any> = {};
    if (
      status === undefined &&
      payout_cut_percentage === undefined &&
      assigned_to_name === undefined &&
      download_url === undefined
    ) {
      // Default behavior: restore from Recycle Bin
      patchPayload.deleted_at = null;
    } else {
      if (status !== undefined) patchPayload.status = status;
      if (payout_cut_percentage !== undefined) {
        patchPayload.payout_cut_percentage = Number(payout_cut_percentage);
      }
      if (assigned_to_name !== undefined) patchPayload.assigned_to_name = assigned_to_name;
      if (download_url !== undefined) patchPayload.download_url = download_url;
    }

    try {
      await supabaseAdmin.from('project_requests').update(patchPayload).eq('id', requestId);
    } catch {
      // Handled in fallbackRequests
    }

    await updateStudioStore((curr) => ({
      ...curr,
      fallbackRequests: curr.fallbackRequests.map((r) =>
        r.id === requestId ? { ...r, ...patchPayload } : r
      ),
    }));

    const adminEmail = user.emailAddresses?.[0]?.emailAddress || 'admin@eternals.studio';
    await logEvent(
      'evt_request_updated',
      'database',
      'success',
      `Administrator updated project request ${requestId}.`,
      { actor: adminEmail, request_id: requestId, updates: patchPayload }
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('[Admin Request PATCH] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
