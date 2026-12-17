import { NextResponse } from 'next/server';
import Stripe from 'stripe';
import { requireUser } from '@/lib/auth';
import { getProductPricing } from '@/lib/catalog';
import { getStudioStore } from '@/lib/studioStore';
import { getMergedCatalogProducts } from '@/lib/catalogServer';

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY || 'sk_test_placeholder_key', {
  apiVersion: '2026-06-24.dahlia',
});

export async function POST(req: Request) {
  try {
    const auth = await requireUser();
    if (!auth.ok) {
      return auth.response;
    }
    const user = auth.user;

    const {
      items,
      scopeType = 'personal',
      organizationName = '',
      discountCode = '',
    } = await req.json();

    if (!items || items.length === 0) {
      return NextResponse.json({ error: 'Cart is empty' }, { status: 400 });
    }

    const email = user.emailAddresses[0]?.emailAddress || '';
    const userId = user.id;

    // Cross-check live catalog for current pricing & 1-of-1 exclusive lockouts
    const catalog = await getMergedCatalogProducts();
    const studioStore = await getStudioStore();

    const resolvedItems = items.map((cartItem: any) => {
      const live = catalog.find((p) => p.id === String(cartItem.id));
      const merged = live || cartItem;
      if (merged.is_exclusive && merged.is_sold) {
        throw new Error(`"${merged.name}" is a 1-of-1 exclusive item that has already been claimed.`);
      }
      const { effectivePrice } = getProductPricing(merged);
      return {
        ...merged,
        effectivePrice,
      };
    });

    // Check optional discount code
    let activeDiscount = null;
    if (discountCode && typeof discountCode === 'string') {
      const codeUpper = discountCode.trim().toUpperCase();
      activeDiscount =
        studioStore.discountCodes.find(
          (d) => d.code.toUpperCase() === codeUpper && d.active
        ) || null;
    }

    const subtotal = resolvedItems.reduce((sum: number, it: any) => sum + it.effectivePrice, 0);
    let discountMultiplier = 1;

    if (activeDiscount && subtotal >= (activeDiscount.min_order_amount || 0)) {
      if (activeDiscount.type === 'percentage') {
        discountMultiplier = Math.max(0.05, 1 - activeDiscount.value / 100);
      } else {
        const remaining = Math.max(0.5, subtotal - activeDiscount.value);
        discountMultiplier = subtotal > 0 ? remaining / subtotal : 1;
      }
    }

    const exclusiveIds = resolvedItems
      .filter((it: any) => it.is_exclusive)
      .map((it: any) => String(it.id));

    const lineItems = resolvedItems.map((item: any) => {
      const applies =
        !activeDiscount?.applies_to_category ||
        activeDiscount.applies_to_category === 'all' ||
        activeDiscount.applies_to_category === item.category;

      const unitPrice = applies
        ? Math.max(0.5, Number((item.effectivePrice * discountMultiplier).toFixed(2)))
        : item.effectivePrice;

      return {
        price_data: {
          currency: 'usd',
          product_data: {
            name: activeDiscount && applies ? `${item.name} (${activeDiscount.code})` : item.name,
            description: item.description || 'Eternals Studio Digital Asset',
          },
          unit_amount: Math.round(unitPrice * 100),
        },
        quantity: 1,
      };
    });

    const origin = req.headers.get('origin') || 'https://eternals.studio';
    const exclusiveQuery = exclusiveIds.length > 0 ? `&exclusive=${encodeURIComponent(exclusiveIds.join(','))}` : '';

    const session = await stripe.checkout.sessions.create({
      payment_method_types: ['card'],
      line_items: lineItems,
      mode: 'payment',
      customer_email: email,
      metadata: {
        userId,
        userEmail: email,
        productNames: resolvedItems.map((item: any) => item.name).join(', '),
        exclusiveProductIds: exclusiveIds.join(','),
        discountCode: activeDiscount?.code || '',
        scopeType,
        organizationName: organizationName || '',
      },
      success_url: `${origin}/store?success=true&scope=${scopeType}${exclusiveQuery}`,
      cancel_url: `${origin}/store?canceled=true`,
    });

    return NextResponse.json({ url: session.url });
  } catch (error: any) {
    console.error('Stripe Session Error:', error);
    if (process.env.STRIPE_SECRET_KEY?.includes('placeholder') || !process.env.STRIPE_SECRET_KEY) {
      return NextResponse.json({
        url: `${req.headers.get('origin') || ''}/store?success=true&mock=true`,
      });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
