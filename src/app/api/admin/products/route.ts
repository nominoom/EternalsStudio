import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
import { logEvent } from '@/lib/logger';
import { Product } from '@/lib/catalog';
import { updateStudioStore } from '@/lib/studioStore';

export async function POST(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const body = await req.json();
    const {
      name,
      description,
      fullDescription,
      price,
      original_price,
      discount_percent,
      category,
      image_url,
      animated_graphic_url,
      showcase_images,
      demo_video_url,
      download_file_url,
      is_exclusive,
      is_sold,
      features,
      file_formats,
      file_size,
      license,
    } = body;

    if (!name || typeof Number(price) !== 'number' || isNaN(Number(price)) || !category) {
      return NextResponse.json(
        { error: 'Missing required fields: name, price, or category' },
        { status: 400 }
      );
    }

    const numericPrice = Number(price);
    let productData: any = null;

    try {
      const { data, error: dbError } = await supabaseAdmin
        .from('products')
        .insert([
          {
            name,
            description: description || '',
            price: numericPrice,
            category,
            image_url: animated_graphic_url || image_url || '',
          },
        ])
        .select()
        .single();

      if (!dbError && data) {
        productData = data;
      }
    } catch {
      // Fallback to studioStore customProducts
    }

    const productId = productData?.id ? String(productData.id) : `prod-${Date.now()}`;
    const fullProduct: Product = {
      id: productId,
      name,
      description: description || '',
      fullDescription: fullDescription || description || '',
      price: numericPrice,
      original_price: original_price ? Number(original_price) : null,
      discount_percent: discount_percent ? Number(discount_percent) : null,
      category,
      image_url: animated_graphic_url || image_url || '',
      animated_graphic_url: animated_graphic_url || '',
      showcase_images: Array.isArray(showcase_images) && showcase_images.length > 0
        ? showcase_images
        : [animated_graphic_url || image_url].filter(Boolean) as string[],
      demo_video_url: demo_video_url || '',
      download_file_url: download_file_url || '',
      is_exclusive: Boolean(is_exclusive),
      is_sold: Boolean(is_sold),
      features: Array.isArray(features) ? features : undefined,
      file_formats: Array.isArray(file_formats) ? file_formats : undefined,
      file_size: file_size || undefined,
      license: license || undefined,
      created_at: productData?.created_at || new Date().toISOString(),
    };

    await updateStudioStore((curr) => ({
      ...curr,
      customProducts: productData
        ? curr.customProducts
        : [fullProduct, ...curr.customProducts],
      productOverrides: {
        ...curr.productOverrides,
        [productId]: fullProduct,
      },
      deletedProductIds: curr.deletedProductIds.filter((id) => id !== productId),
      soldProductIds: fullProduct.is_sold
        ? Array.from(new Set([...curr.soldProductIds, productId]))
        : curr.soldProductIds.filter((id) => id !== productId),
    }));

    const adminEmail = user.emailAddresses?.[0]?.emailAddress || 'admin@eternals.studio';
    await logEvent(
      'evt_product_created',
      'database',
      'success',
      `Administrator created product "${name}" ($${numericPrice.toFixed(2)}) under "${category}".`,
      { actor: adminEmail, product_id: productId, price: numericPrice, is_exclusive: Boolean(is_exclusive) }
    );

    return NextResponse.json({ success: true, product: fullProduct });
  } catch (error: any) {
    console.error('Product Creation API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const body = await req.json();
    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json({ error: 'Missing product id' }, { status: 400 });
    }

    const cleanUpdates: Partial<Product> = {};
    if (updates.name !== undefined) cleanUpdates.name = String(updates.name);
    if (updates.description !== undefined) cleanUpdates.description = String(updates.description);
    if (updates.fullDescription !== undefined) cleanUpdates.fullDescription = String(updates.fullDescription);
    if (updates.price !== undefined && !isNaN(Number(updates.price))) {
      cleanUpdates.price = Number(updates.price);
    }
    if (updates.original_price !== undefined) {
      cleanUpdates.original_price =
        updates.original_price === null || updates.original_price === ''
          ? null
          : Number(updates.original_price);
    }
    if (updates.discount_percent !== undefined) {
      cleanUpdates.discount_percent =
        updates.discount_percent === null || updates.discount_percent === ''
          ? null
          : Number(updates.discount_percent);
    }
    if (updates.category !== undefined) cleanUpdates.category = updates.category;
    if (updates.image_url !== undefined) cleanUpdates.image_url = updates.image_url;
    if (updates.animated_graphic_url !== undefined) {
      cleanUpdates.animated_graphic_url = updates.animated_graphic_url;
      if (updates.animated_graphic_url) {
        cleanUpdates.image_url = updates.animated_graphic_url;
      }
    }
    if (Array.isArray(updates.showcase_images)) {
      cleanUpdates.showcase_images = updates.showcase_images;
    }
    if (updates.demo_video_url !== undefined) cleanUpdates.demo_video_url = updates.demo_video_url;
    if (updates.download_file_url !== undefined) cleanUpdates.download_file_url = updates.download_file_url;
    if (updates.is_exclusive !== undefined) cleanUpdates.is_exclusive = Boolean(updates.is_exclusive);
    if (updates.is_sold !== undefined) cleanUpdates.is_sold = Boolean(updates.is_sold);
    if (Array.isArray(updates.features)) cleanUpdates.features = updates.features;
    if (Array.isArray(updates.file_formats)) cleanUpdates.file_formats = updates.file_formats;
    if (updates.file_size !== undefined) cleanUpdates.file_size = updates.file_size;
    if (updates.license !== undefined) cleanUpdates.license = updates.license;

    // Update primary DB row if UUID exists in products table
    try {
      const dbPatch: Record<string, any> = {};
      if (cleanUpdates.name !== undefined) dbPatch.name = cleanUpdates.name;
      if (cleanUpdates.description !== undefined) dbPatch.description = cleanUpdates.description;
      if (cleanUpdates.price !== undefined) dbPatch.price = cleanUpdates.price;
      if (cleanUpdates.category !== undefined) dbPatch.category = cleanUpdates.category;
      if (cleanUpdates.image_url !== undefined) dbPatch.image_url = cleanUpdates.image_url;

      if (Object.keys(dbPatch).length > 0 && /^[0-9a-f-]{36}$/i.test(String(id))) {
        await supabaseAdmin.from('products').update(dbPatch).eq('id', id);
      }
    } catch {
      // Handled by studioStore override
    }

    await updateStudioStore((curr) => {
      const nextSold =
        cleanUpdates.is_sold === true
          ? Array.from(new Set([...curr.soldProductIds, String(id)]))
          : cleanUpdates.is_sold === false
            ? curr.soldProductIds.filter((s) => s !== String(id))
            : curr.soldProductIds;

      return {
        ...curr,
        customProducts: curr.customProducts.map((cp) =>
          cp.id === String(id) ? { ...cp, ...cleanUpdates } : cp
        ),
        productOverrides: {
          ...curr.productOverrides,
          [String(id)]: {
            ...(curr.productOverrides[String(id)] || {}),
            ...cleanUpdates,
          },
        },
        soldProductIds: nextSold,
      };
    });

    const adminEmail = user.emailAddresses?.[0]?.emailAddress || 'admin@eternals.studio';
    await logEvent(
      'evt_product_updated',
      'database',
      'info',
      `Administrator updated product "${cleanUpdates.name || id}".`,
      { actor: adminEmail, product_id: id, updates: Object.keys(cleanUpdates) }
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Product Update API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(req: Request): Promise<Response> {
  return PUT(req);
}

export async function DELETE(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const { searchParams } = new URL(req.url);
    const productId = searchParams.get('id');

    if (!productId) {
      return NextResponse.json({ error: 'Missing product ID parameter' }, { status: 400 });
    }

    try {
      if (/^[0-9a-f-]{36}$/i.test(productId)) {
        await supabaseAdmin.from('products').delete().eq('id', productId);
      }
    } catch {
      // Tracked in deletedProductIds
    }

    await updateStudioStore((curr) => ({
      ...curr,
      customProducts: curr.customProducts.filter((p) => p.id !== productId),
      deletedProductIds: Array.from(new Set([...curr.deletedProductIds, productId])),
    }));

    const adminEmail = user.emailAddresses?.[0]?.emailAddress || 'admin@eternals.studio';
    await logEvent(
      'evt_product_deleted',
      'database',
      'warning',
      `Administrator deleted product ID: ${productId}.`,
      { actor: adminEmail, product_id: productId }
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Product Deletion API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
