import { supabaseAdmin } from '@/lib/supabase';
import { FALLBACK_PRODUCTS, Product } from '@/lib/catalog';
import { getStudioStore } from '@/lib/studioStore';

export async function getMergedCatalogProducts(): Promise<Product[]> {
  const store = await getStudioStore();
  let dbProducts: Product[] = [];

  try {
    const { data, error } = await supabaseAdmin
      .from('products')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      dbProducts = data.map((row: any) => ({
        id: String(row.id),
        name: row.name,
        description: row.description || '',
        price: Number(row.price),
        category: row.category || 'graphics',
        image_url: row.image_url || '',
        download_file_url: row.download_file_url || undefined,
        is_exclusive: Boolean(row.is_exclusive),
        is_sold: Boolean(row.is_sold),
        created_at: row.created_at,
      }));
    }
  } catch {
    // Fallback gracefully
  }

  const map = new Map<string, Product>();
  for (const fb of FALLBACK_PRODUCTS) map.set(fb.id, { ...fb });

  for (const dbProd of dbProducts) {
    const matchingFallback = FALLBACK_PRODUCTS.find(
      (f) => f.id === dbProd.id || f.name.toLowerCase() === dbProd.name.toLowerCase()
    );
    if (matchingFallback) map.delete(matchingFallback.id);
    map.set(dbProd.id, {
      ...(matchingFallback || {}),
      ...dbProd,
      image_url: dbProd.image_url || matchingFallback?.image_url,
    });
  }

  for (const custom of store.customProducts) {
    if (!map.has(custom.id)) map.set(custom.id, { ...custom });
  }

  const deletedSet = new Set(store.deletedProductIds);
  const soldSet = new Set(store.soldProductIds);
  const results: Product[] = [];

  for (const prod of map.values()) {
    if (deletedSet.has(prod.id)) continue;
    const override = store.productOverrides[prod.id] || {};
    const merged: Product = {
      ...prod,
      ...override,
      id: prod.id,
      price: override.price !== undefined ? Number(override.price) : Number(prod.price),
    };
    if (soldSet.has(prod.id)) merged.is_sold = true;
    results.push(merged);
  }

  return results;
}
