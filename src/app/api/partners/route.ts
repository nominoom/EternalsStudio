import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { getStudioStore, updateStudioStore, PartnerApplication } from '@/lib/studioStore';
import { logEvent } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;

    const store = await getStudioStore();
    return NextResponse.json({ applications: store.partnerApplications });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const body = await req.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').trim();
    const discord = String(body.discord || '').trim();
    const organization = String(body.organization || '').trim();
    const tierRaw = String(body.tier || 'silver').toLowerCase();
    const tier: 'bronze' | 'silver' | 'gold' =
      tierRaw === 'bronze' || tierRaw === 'gold' ? tierRaw : 'silver';
    const platformUrl = String(body.platformUrl || '').trim();
    const notes = String(body.notes || '').trim();

    if (!name || !email || !discord) {
      return NextResponse.json(
        { error: 'Name, email, and Discord handle are required.' },
        { status: 400 }
      );
    }

    const application: PartnerApplication = {
      id: `part-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name,
      email,
      discord,
      organization,
      tier,
      platformUrl,
      notes,
      status: 'pending',
      created_at: new Date().toISOString(),
    };

    await updateStudioStore((curr) => ({
      ...curr,
      partnerApplications: [application, ...curr.partnerApplications],
    }));

    await logEvent(
      'evt_partner_application',
      'contact',
      'success',
      `New ${tier.toUpperCase()} Partner Program application from ${name} (${email}).`,
      { name, email, discord, organization, tier }
    );

    return NextResponse.json({ success: true, application });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;

    const { id, status } = await req.json();
    if (!id || !status) {
      return NextResponse.json({ error: 'Missing id or status' }, { status: 400 });
    }

    await updateStudioStore((curr) => ({
      ...curr,
      partnerApplications: curr.partnerApplications.map((a) =>
        a.id === id ? { ...a, status } : a
      ),
    }));

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
