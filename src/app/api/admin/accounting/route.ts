import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { requireAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
import { getStudioStore, updateStudioStore, AccountingEntry } from '@/lib/studioStore';
import { logEvent } from '@/lib/logger';

export const dynamic = 'force-dynamic';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder_key', {
  apiVersion: '2026-06-24.dahlia',
});

export async function GET(): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;

    const store = await getStudioStore();

    // 1. Check QuickBooks OAuth connection status
    const qbConfigured = Boolean(
      process.env.QUICKBOOKS_CLIENT_ID && process.env.QUICKBOOKS_REDIRECT_URI
    );
    let qbConnected = false;
    let qbRealmId: string | null = null;
    let qbUpdatedAt: string | null = null;

    try {
      const { data: qbRow } = await supabaseAdmin
        .from('quickbooks_tokens')
        .select('realm_id, expires_at, updated_at')
        .eq('id', 1)
        .maybeSingle();

      if (qbRow?.realm_id) {
        qbConnected = true;
        qbRealmId = qbRow.realm_id;
        qbUpdatedAt = qbRow.updated_at;
      }
    } catch {
      qbConnected = false;
    }

    // 2. Gather automated income from Store Orders (Stripe or Supabase orders) & Paid/Completed Project Invoices
    const autoLedger: AccountingEntry[] = [];

    try {
      const charges = await stripe.charges.list({ limit: 50 });
      for (const ch of charges.data) {
        if (ch.status === 'succeeded') {
          autoLedger.push({
            id: `stripe-${ch.id}`,
            type: 'income',
            category: 'Stripe Checkout',
            description: ch.description || `Store / Invoice Charge (${ch.id.slice(0, 10)})`,
            amount: Number((ch.amount / 100).toFixed(2)),
            reference: ch.id,
            counterparty: ch.billing_details?.email || ch.receipt_email || 'Stripe Customer',
            date: new Date(ch.created * 1000).toISOString().slice(0, 10),
            synced_to_qb: qbConnected,
            created_at: new Date(ch.created * 1000).toISOString(),
          });
        }
      }
    } catch {
      // Fallback to Supabase orders table if Stripe live key isn't active
      try {
        const { data: dbOrders } = await supabaseAdmin
          .from('orders')
          .select('*')
          .eq('status', 'completed')
          .order('created_at', { ascending: false });

        if (dbOrders) {
          for (const ord of dbOrders) {
            autoLedger.push({
              id: `ord-${ord.id}`,
              type: 'income',
              category: 'Store Order',
              description: `Digital Asset Order #${String(ord.id).slice(0, 8)}`,
              amount: Number(ord.total_amount || 0),
              reference: ord.id,
              counterparty: ord.user_email,
              date: new Date(ord.created_at).toISOString().slice(0, 10),
              synced_to_qb: qbConnected,
              created_at: ord.created_at,
            });
          }
        }
      } catch {
        // Ignore
      }
    }

    // Include paid/completed custom project requests + estimated team payout liabilities
    try {
      const { data: paidReqs } = await supabaseAdmin
        .from('project_requests')
        .select('*')
        .in('status', ['approved', 'claimed', 'completed'])
        .is('deleted_at', null);

      const allPaid = [
        ...(paidReqs || []),
        ...store.fallbackRequests.filter((r) =>
          ['approved', 'claimed', 'completed'].includes(r.status)
        ),
      ];

      for (const req of allPaid) {
        const quote = Number(req.invoice_amount || 0);
        if (quote > 0) {
          autoLedger.push({
            id: `proj-inc-${req.id}`,
            type: 'income',
            category: 'Custom Project Invoice',
            description: `Project: ${req.subject}`,
            amount: quote,
            reference: req.id,
            counterparty: req.client_email,
            date: new Date(req.created_at).toISOString().slice(0, 10),
            synced_to_qb: qbConnected,
            created_at: req.created_at,
          });

          if (req.status === 'completed') {
            const cutPct = Number(req.payout_cut_percentage || 70);
            const payoutPool = Number(((quote * cutPct) / 100).toFixed(2));
            autoLedger.push({
              id: `proj-pay-${req.id}`,
              type: 'payout',
              category: 'Weekly Team Cut',
              description: `${cutPct}% Team Split — ${req.subject}`,
              amount: payoutPool,
              reference: req.id,
              counterparty: req.assigned_to_name || 'Assigned Team',
              date: new Date(req.created_at).toISOString().slice(0, 10),
              synced_to_qb: qbConnected,
              created_at: req.created_at,
            });
          }
        }
      }
    } catch {
      // Ignore
    }

    const combinedEntries = [...store.accountingEntries, ...autoLedger].sort(
      (a, b) => new Date(b.date).getTime() - new Date(a.date).getTime()
    );

    const grossIncome = combinedEntries
      .filter((e) => e.type === 'income')
      .reduce((s, e) => s + Number(e.amount), 0);
    const totalExpenses = combinedEntries
      .filter((e) => e.type === 'expense')
      .reduce((s, e) => s + Number(e.amount), 0);
    const totalPayouts = combinedEntries
      .filter((e) => e.type === 'payout')
      .reduce((s, e) => s + Number(e.amount), 0);
    const netProfit = grossIncome - totalExpenses - totalPayouts;

    return NextResponse.json({
      quickbooks: {
        configured: qbConfigured,
        connected: qbConnected,
        realmId: qbRealmId,
        updatedAt: qbUpdatedAt,
        environment: process.env.QUICKBOOKS_ENVIRONMENT || 'sandbox',
      },
      summary: {
        grossIncome: Number(grossIncome.toFixed(2)),
        totalExpenses: Number(totalExpenses.toFixed(2)),
        totalPayouts: Number(totalPayouts.toFixed(2)),
        netProfit: Number(netProfit.toFixed(2)),
        estimatedTaxReserve: Number(Math.max(0, netProfit * 0.2).toFixed(2)),
      },
      entries: combinedEntries,
      manualEntries: store.accountingEntries,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const body = await req.json();
    const type: 'income' | 'expense' | 'payout' =
      body.type === 'income' || body.type === 'payout' ? body.type : 'expense';
    const amount = Number(body.amount);
    const description = String(body.description || '').trim();
    const category = String(body.category || 'Operations').trim();

    if (!description || isNaN(amount) || amount <= 0) {
      return NextResponse.json(
        { error: 'Description and a positive amount are required.' },
        { status: 400 }
      );
    }

    const entry: AccountingEntry = {
      id: `acc-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      type,
      category,
      description,
      amount: Number(amount.toFixed(2)),
      reference: body.reference ? String(body.reference).trim() : '',
      counterparty: body.counterparty ? String(body.counterparty).trim() : '',
      date: body.date || new Date().toISOString().slice(0, 10),
      created_at: new Date().toISOString(),
    };

    await updateStudioStore((curr) => ({
      ...curr,
      accountingEntries: [entry, ...curr.accountingEntries],
    }));

    const adminEmail = user.emailAddresses?.[0]?.emailAddress || 'admin@eternals.studio';
    await logEvent(
      'evt_accounting_entry_logged',
      'quickbooks',
      'success',
      `Administrator logged ${type} entry "${description}" ($${entry.amount.toFixed(2)}).`,
      { actor: adminEmail, entry_id: entry.id, type, amount: entry.amount }
    );

    return NextResponse.json({ success: true, entry });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Missing entry id' }, { status: 400 });
    }

    await updateStudioStore((curr) => ({
      ...curr,
      accountingEntries: curr.accountingEntries.filter((e) => e.id !== id),
    }));

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
