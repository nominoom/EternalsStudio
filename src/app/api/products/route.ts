import { NextResponse } from 'next/server';
import { FALLBACK_PRODUCTS } from '@/lib/catalog';
import { updateStudioStore } from '@/lib/studioStore';
import { getMergedCatalogProducts } from '@/lib/catalogServer';

export const dynamic = 'force-dynamic';

export async function GET(req: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const products = await getMergedCatalogProducts();

    if (id) {
      const found = products.find((p) => p.id === id) || null;
      return NextResponse.json({ product: found });
    }
    return NextResponse.json({ products });
  } catch (err: any) {
    return NextResponse.json({ error: err.message, products: FALLBACK_PRODUCTS }, { status: 500 });
  }
}

// POST: Lock exclusive 1-of-1 products after a successful checkout redirect.
// Only items flagged is_exclusive in the live catalog can be marked sold.
export async function POST(req: Request): Promise<Response> {
  try {
    const { soldIds } = await req.json();
    if (Array.isArray(soldIds) && soldIds.length > 0) {
      const catalog = await getMergedCatalogProducts();
      const exclusiveIds = new Set(catalog.filter((p) => p.is_exclusive).map((p) => p.id));
      const valid = soldIds.map(String).filter((id) => exclusiveIds.has(id));
      if (valid.length > 0) {
        await updateStudioStore((curr) => ({
          ...curr,
          soldProductIds: Array.from(new Set([...curr.soldProductIds, ...valid])),
        }));
      }
    }
    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
