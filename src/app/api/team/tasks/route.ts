import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
import { getStudioStore } from '@/lib/studioStore';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  try {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const role = user.publicMetadata?.role;
    const hasAccess = role === 'admin' || role === 'team';
    if (!hasAccess) {
      return NextResponse.json(
        { error: 'Access denied: Administrative or Team role required' },
        { status: 403 }
      );
    }

    const store = await getStudioStore();
    let requestsData: any[] = [];
    let collaboratorsData: any[] = [];

    try {
      const { data: reqs, error: reqError } = await supabaseAdmin
        .from('project_requests')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (reqError) throw reqError;
      requestsData = reqs || [];

      const { data: cols } = await supabaseAdmin.from('request_collaborators').select('*');
      collaboratorsData = cols || [];
    } catch {
      requestsData = [];
    }

    const mergedMap = new Map<string, any>();
    for (const r of [
      ...requestsData,
      ...store.fallbackRequests.filter((fr) => !fr.deleted_at),
    ]) {
      if (!mergedMap.has(r.id)) mergedMap.set(r.id, r);
    }

    const tasksWithCollaborators = Array.from(mergedMap.values()).map((task) => {
      const taskCols = collaboratorsData
        .filter((c) => c.request_id === task.id)
        .map((c) => ({
          user_id: c.user_id,
          user_name: c.user_name,
        }));

      const notes = store.requestNotes.filter((n) => n.request_id === task.id);

      return {
        ...task,
        collaborators: taskCols,
        notes,
      };
    });

    return NextResponse.json({ success: true, tasks: tasksWithCollaborators });
  } catch (error: any) {
    console.error('Fetch Team Tasks API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
