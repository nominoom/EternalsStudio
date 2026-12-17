import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { requireAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
import { logEvent } from '@/lib/logger';
import { getStudioStore } from '@/lib/studioStore';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder_key', {
  apiVersion: '2026-08-26.dahlia',
});

export const dynamic = 'force-dynamic';
export const revalidate = 0;

const noStoreHeaders = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  'CDN-Cache-Control': 'no-store',
};

export async function GET(): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const adminEmail = user.emailAddresses?.[0]?.emailAddress || 'admin@eternals.studio';
    await logEvent(
      'evt_admin_login',
      'auth',
      'info',
      'Administrator session authorized for dashboard data view.',
      { actor: adminEmail, userId: user.id }
    );

    const store = await getStudioStore();

    // 1. Orders (Stripe + Supabase orders table)
    let ordersList: any[] = [];
    try {
      const charges = await stripe.charges.list({ limit: 100 });
      ordersList = charges.data.map((charge) => ({
        id: charge.id,
        user_email: charge.billing_details?.email || charge.receipt_email || 'customer@example.com',
        total_amount: charge.amount / 100,
        status: charge.status === 'succeeded' ? 'completed' : charge.status,
        created_at: new Date(charge.created * 1000).toISOString(),
      }));
    } catch {
      ordersList = [];
    }

    try {
      const { data: dbOrders } = await supabaseAdmin
        .from('orders')
        .select('*')
        .order('created_at', { ascending: false });

      if (dbOrders) {
        for (const o of dbOrders) {
          if (!ordersList.some((existing) => existing.id === o.id)) {
            ordersList.push(o);
          }
        }
      }
    } catch {
      // Ignore
    }

    // 2. Contact Messages (DB + fallbackMessages)
    let contactMessages: any[] = [];
    try {
      const { data: dbMessages, error: dbError } = await supabaseAdmin
        .from('contact_messages')
        .select('*')
        .order('created_at', { ascending: false });

      if (!dbError && dbMessages) {
        contactMessages = dbMessages;
      }
    } catch {
      contactMessages = [];
    }

    const msgMap = new Map<string, any>();
    for (const m of [...contactMessages, ...store.fallbackMessages]) {
      if (!msgMap.has(m.id)) msgMap.set(m.id, m);
    }

    // 3. System Events
    let systemEvents: any[] = [];
    try {
      const { data: dbEvents, error: dbError } = await supabaseAdmin
        .from('system_events')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(150);

      if (!dbError && dbEvents) {
        systemEvents = dbEvents;
      }
    } catch {
      systemEvents = [];
    }

    // 4. Project Requests (Active + Recycle Bin, merged with fallbackRequests & requestNotes)
    let projectRequests: any[] = [];
    let deletedRequests: any[] = [];
    try {
      const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString();
      await supabaseAdmin.from('project_requests').delete().lt('deleted_at', thirtyDaysAgo);

      const { data: dbRequests } = await supabaseAdmin
        .from('project_requests')
        .select('*')
        .is('deleted_at', null)
        .order('created_at', { ascending: false });

      if (dbRequests) projectRequests = dbRequests;

      const { data: dbDeleted } = await supabaseAdmin
        .from('project_requests')
        .select('*')
        .not('deleted_at', 'is', null)
        .order('deleted_at', { ascending: false });

      if (dbDeleted) deletedRequests = dbDeleted;
    } catch {
      projectRequests = [];
      deletedRequests = [];
    }

    const activeFallback = store.fallbackRequests.filter((r) => !r.deleted_at);
    const deletedFallback = store.fallbackRequests.filter((r) => Boolean(r.deleted_at));

    const activeReqMap = new Map<string, any>();
    for (const r of [...projectRequests, ...activeFallback]) {
      if (!activeReqMap.has(r.id)) {
        activeReqMap.set(r.id, {
          ...r,
          notes: store.requestNotes.filter((n) => n.request_id === r.id),
        });
      }
    }

    const delReqMap = new Map<string, any>();
    for (const r of [...deletedRequests, ...deletedFallback]) {
      if (!delReqMap.has(r.id)) delReqMap.set(r.id, r);
    }

    return NextResponse.json(
      {
        orders: ordersList,
        messages: Array.from(msgMap.values()),
        events: systemEvents,
        requests: Array.from(activeReqMap.values()),
        deletedRequests: Array.from(delReqMap.values()),
        partnerApplications: store.partnerApplications,
      },
      { headers: noStoreHeaders }
    );
  } catch (error: any) {
    console.error('Admin API error:', error);
    return NextResponse.json(
      { error: error.message },
      { status: 500, headers: noStoreHeaders }
    );
  }
}
