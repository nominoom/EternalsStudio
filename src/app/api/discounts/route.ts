import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { DiscountCode } from '@/lib/catalog';
import { getStudioStore, updateStudioStore } from '@/lib/studioStore';
import { logEvent } from '@/lib/logger';

export const dynamic = 'force-dynamic';

// GET: Validate a specific code (?code=ETERNAL25) for public cart, or return all codes
export async function GET(req: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const codeQuery = searchParams.get('code');
    const store = await getStudioStore();

    if (codeQuery) {
      const normalized = codeQuery.trim().toUpperCase();
      const match = store.discountCodes.find(
        (d) => d.code.toUpperCase() === normalized && d.active
      );

      if (!match) {
        return NextResponse.json({ valid: false, error: 'Invalid or inactive discount code' }, { status: 404 });
      }

      return NextResponse.json({ valid: true, discount: match });
    }

    return NextResponse.json({ discounts: store.discountCodes });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// POST: Create or update a discount code (Admin only)
export async function POST(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const body = await req.json();
    const rawCode = String(body.code || '').trim().toUpperCase();
    const type: 'percentage' | 'fixed' = body.type === 'fixed' ? 'fixed' : 'percentage';
    const value = Number(body.value);

    if (!rawCode || isNaN(value) || value <= 0) {
      return NextResponse.json(
        { error: 'Valid code and positive discount value are required' },
        { status: 400 }
      );
    }

    if (type === 'percentage' && value > 100) {
      return NextResponse.json(
        { error: 'Percentage discount cannot exceed 100%' },
        { status: 400 }
      );
    }

    const newDiscount: DiscountCode = {
      id: body.id || `disc-${Date.now()}`,
      code: rawCode,
      type,
      value,
      description: body.description || '',
      active: body.active !== undefined ? Boolean(body.active) : true,
      min_order_amount: body.min_order_amount ? Number(body.min_order_amount) : 0,
      applies_to_category: body.applies_to_category || 'all',
      created_at: new Date().toISOString(),
    };

    const updated = await updateStudioStore((curr) => {
      const existsIdx = curr.discountCodes.findIndex(
        (d) => d.id === newDiscount.id || d.code.toUpperCase() === rawCode
      );
      const list = [...curr.discountCodes];
      if (existsIdx >= 0) {
        list[existsIdx] = { ...list[existsIdx], ...newDiscount, id: list[existsIdx].id };
      } else {
        list.unshift(newDiscount);
      }
      return { ...curr, discountCodes: list };
    });

    const adminEmail = user.emailAddresses?.[0]?.emailAddress || 'admin@eternals.studio';
    await logEvent(
      'evt_discount_saved',
      'database',
      'success',
      `Administrator configured discount code ${rawCode} (${type === 'percentage' ? `${value}%` : `$${value}`} off).`,
      { actor: adminEmail, code: rawCode, type, value }
    );

    return NextResponse.json({ success: true, discounts: updated.discountCodes });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

// DELETE: Remove a discount code (Admin only)
export async function DELETE(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;

    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ error: 'Missing id parameter' }, { status: 400 });
    }

    const updated = await updateStudioStore((curr) => ({
      ...curr,
      discountCodes: curr.discountCodes.filter((d) => d.id !== id && d.code !== id),
    }));

    return NextResponse.json({ success: true, discounts: updated.discountCodes });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
