import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
import { getStudioStore, updateStudioStore, ProjectNote } from '@/lib/studioStore';
import { getMergedCatalogProducts } from '@/lib/catalogServer';
import { logEvent } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  try {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const emails = (user.emailAddresses || [])
      .map((e) => e.emailAddress.toLowerCase())
      .filter(Boolean);
    const primaryEmail = emails[0] || '';

    const store = await getStudioStore();
    const catalog = await getMergedCatalogProducts();

    // 1. Project Requests (case-insensitive match via supabaseAdmin)
    let dbRequests: any[] = [];
    if (primaryEmail) {
      try {
        const { data, error } = await supabaseAdmin
          .from('project_requests')
          .select('*')
          .ilike('client_email', primaryEmail)
          .is('deleted_at', null)
          .order('created_at', { ascending: false });

        if (!error && data) {
          dbRequests = data;
        }
      } catch {
        // Fallback below
      }
    }

    const fallbackReqs = store.fallbackRequests.filter(
      (r) =>
        !r.deleted_at &&
        emails.includes(String(r.client_email || '').toLowerCase())
    );

    const reqMap = new Map<string, any>();
    for (const r of [...dbRequests, ...fallbackReqs]) {
      if (!reqMap.has(r.id)) {
        const notes = store.requestNotes.filter((n) => n.request_id === r.id);
        reqMap.set(r.id, { ...r, notes });
      }
    }

    // 2. Store Orders (bypassing broken auth.uid() RLS via supabaseAdmin + matching Clerk user_id OR email)
    let dbOrders: any[] = [];
    try {
      const { data: byEmail } = primaryEmail
        ? await supabaseAdmin
            .from('orders')
            .select('*, order_items(*)')
            .ilike('user_email', primaryEmail)
            .order('created_at', { ascending: false })
        : { data: [] };

      const { data: byUserId } = await supabaseAdmin
        .from('orders')
        .select('*, order_items(*)')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });

      const combined = [...(byEmail || []), ...(byUserId || [])];
      const seenOrders = new Set<string>();
      for (const ord of combined) {
        if (seenOrders.has(ord.id)) continue;
        seenOrders.add(ord.id);

        const enrichedItems = (ord.order_items || []).map((oi: any) => {
          const matchedProd = catalog.find(
            (p) => p.name.toLowerCase() === String(oi.product_name || '').toLowerCase()
          );
          return {
            ...oi,
            download_file_url: matchedProd?.download_file_url || undefined,
            category: matchedProd?.category || 'digital',
          };
        });

        dbOrders.push({
          ...ord,
          items: enrichedItems,
        });
      }
    } catch {
      dbOrders = [];
    }

    // 3. Client's General Inquiries
    let dbInquiries: any[] = [];
    if (primaryEmail) {
      try {
        const { data } = await supabaseAdmin
          .from('contact_messages')
          .select('*')
          .ilike('email', primaryEmail)
          .order('created_at', { ascending: false });

        if (data) dbInquiries = data;
      } catch {
        // Fallback below
      }
    }
    const fallbackInq = store.fallbackMessages.filter((m) =>
      emails.includes(String(m.email || '').toLowerCase())
    );
    const inqMap = new Map<string, any>();
    for (const m of [...dbInquiries, ...fallbackInq]) {
      if (!inqMap.has(m.id)) inqMap.set(m.id, m);
    }

    return NextResponse.json({
      requests: Array.from(reqMap.values()),
      orders: dbOrders,
      inquiries: Array.from(inqMap.values()),
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST: Client/Team/Admin posts a message/revision note onto a project request thread
export async function POST(req: Request): Promise<Response> {
  try {
    const auth = await requireUser();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const { requestId, message } = await req.json();
    if (!requestId || !message || !String(message).trim()) {
      return NextResponse.json(
        { error: 'requestId and non-empty message are required' },
        { status: 400 }
      );
    }

    const email = user.emailAddresses?.[0]?.emailAddress || '';
    const name = user.firstName
      ? `${user.firstName} ${user.lastName || ''}`.trim()
      : email.split('@')[0] || 'Client';
    const roleMeta = user.publicMetadata?.role;
    const authorRole: 'client' | 'team' | 'admin' =
      roleMeta === 'admin' ? 'admin' : roleMeta === 'team' ? 'team' : 'client';

    const note: ProjectNote = {
      id: `note-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      request_id: String(requestId),
      author_name: name,
      author_email: email,
      author_role: authorRole,
      message: String(message).trim(),
      created_at: new Date().toISOString(),
    };

    await updateStudioStore((curr) => ({
      ...curr,
      requestNotes: [...curr.requestNotes, note],
    }));

    await logEvent(
      'evt_project_note_added',
      'contact',
      'info',
      `${name} (${authorRole}) posted an update on project ${requestId}.`,
      { request_id: requestId, author: email, role: authorRole }
    );

    return NextResponse.json({ success: true, note });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
