import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { supabaseAdmin } from '@/lib/supabase';
import { logEvent } from '@/lib/logger';
import { PortfolioProject, slugifyPortfolioId } from '@/lib/portfolioCatalog';
import { updateStudioStore } from '@/lib/studioStore';

export async function POST(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const body = await req.json();
    const {
      title,
      subtitle,
      category,
      description,
      fullCaseStudy,
      tags,
      badges,
      image_url,
      animated_graphic_url,
      gallery_urls,
      file_url,
      file_name,
      client_name,
      project_date,
    } = body;

    if (!title || !category || !subtitle || !description) {
      return NextResponse.json(
        { error: 'Missing required fields: title, category, subtitle, or description' },
        { status: 400 }
      );
    }

    const parsedTags = Array.isArray(tags)
      ? tags
      : typeof tags === 'string'
        ? tags.split(',').map((t: string) => t.trim()).filter(Boolean)
        : [];

    const parsedBadges = Array.isArray(badges) && badges.length > 0
      ? badges
      : typeof badges === 'string' && badges.trim()
        ? badges.split(',').map((b: string) => b.trim()).filter(Boolean)
        : ['Client'];

    const primaryMedia = animated_graphic_url || image_url || '';

    let dbProject: any = null;
    try {
      const { data, error } = await supabaseAdmin
        .from('portfolio')
        .insert([
          {
            title,
            subtitle,
            category,
            description,
            tags: parsedTags,
            badges: parsedBadges,
            image_url: primaryMedia,
          },
        ])
        .select()
        .single();

      if (!error && data) {
        dbProject = data;
      }
    } catch {
      // Stored in studioStore.customPortfolio
    }

    const projectId = dbProject?.id
      ? String(dbProject.id)
      : `${slugifyPortfolioId(title)}-${Date.now().toString(36)}`;

    const fullProject: PortfolioProject = {
      id: projectId,
      title,
      subtitle,
      category,
      desc: description,
      fullCaseStudy: fullCaseStudy || description,
      tags: parsedTags,
      badges: parsedBadges,
      image_url: primaryMedia,
      animated_graphic_url: animated_graphic_url || '',
      gallery_urls:
        Array.isArray(gallery_urls) && gallery_urls.length > 0
          ? gallery_urls
          : primaryMedia
            ? [primaryMedia]
            : [],
      file_url: file_url || '',
      file_name: file_name || '',
      client_name: client_name || 'Eternals Studio Client',
      project_date: project_date || String(new Date().getFullYear()),
      is_custom: true,
      created_at: dbProject?.created_at || new Date().toISOString(),
    };

    await updateStudioStore((curr) => ({
      ...curr,
      customPortfolio: dbProject
        ? curr.customPortfolio
        : [fullProject, ...curr.customPortfolio],
      portfolioOverrides: {
        ...curr.portfolioOverrides,
        [projectId]: fullProject,
      },
      deletedPortfolioIds: curr.deletedPortfolioIds.filter((id) => id !== projectId),
    }));

    const adminEmail = user.emailAddresses?.[0]?.emailAddress || 'admin@eternals.studio';
    await logEvent(
      'evt_portfolio_created',
      'database',
      'success',
      `Administrator created portfolio case study "${title}" under "${category}".`,
      { actor: adminEmail, project_id: projectId, category }
    );

    return NextResponse.json({ success: true, project: fullProject });
  } catch (error: any) {
    console.error('Portfolio Creation API Error:', error);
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
      return NextResponse.json({ error: 'Missing portfolio project id' }, { status: 400 });
    }

    const cleanUpdates: Partial<PortfolioProject> = {};
    if (updates.title !== undefined) cleanUpdates.title = String(updates.title);
    if (updates.subtitle !== undefined) cleanUpdates.subtitle = String(updates.subtitle);
    if (updates.category !== undefined) cleanUpdates.category = updates.category;
    if (updates.description !== undefined) cleanUpdates.desc = String(updates.description);
    if (updates.desc !== undefined) cleanUpdates.desc = String(updates.desc);
    if (updates.fullCaseStudy !== undefined) cleanUpdates.fullCaseStudy = String(updates.fullCaseStudy);
    if (updates.tags !== undefined) {
      cleanUpdates.tags = Array.isArray(updates.tags)
        ? updates.tags
        : String(updates.tags)
            .split(',')
            .map((t) => t.trim())
            .filter(Boolean);
    }
    if (updates.badges !== undefined) {
      cleanUpdates.badges = Array.isArray(updates.badges)
        ? updates.badges
        : String(updates.badges)
            .split(',')
            .map((b) => b.trim())
            .filter(Boolean);
    }
    if (updates.image_url !== undefined) cleanUpdates.image_url = updates.image_url;
    if (updates.animated_graphic_url !== undefined) {
      cleanUpdates.animated_graphic_url = updates.animated_graphic_url;
      if (updates.animated_graphic_url) {
        cleanUpdates.image_url = updates.animated_graphic_url;
      }
    }
    if (Array.isArray(updates.gallery_urls)) cleanUpdates.gallery_urls = updates.gallery_urls;
    if (updates.file_url !== undefined) cleanUpdates.file_url = updates.file_url;
    if (updates.file_name !== undefined) cleanUpdates.file_name = updates.file_name;
    if (updates.client_name !== undefined) cleanUpdates.client_name = updates.client_name;
    if (updates.project_date !== undefined) cleanUpdates.project_date = updates.project_date;

    try {
      if (/^[0-9a-f-]{36}$/i.test(String(id))) {
        const dbPatch: Record<string, any> = {};
        if (cleanUpdates.title !== undefined) dbPatch.title = cleanUpdates.title;
        if (cleanUpdates.subtitle !== undefined) dbPatch.subtitle = cleanUpdates.subtitle;
        if (cleanUpdates.category !== undefined) dbPatch.category = cleanUpdates.category;
        if (cleanUpdates.desc !== undefined) dbPatch.description = cleanUpdates.desc;
        if (cleanUpdates.tags !== undefined) dbPatch.tags = cleanUpdates.tags;
        if (cleanUpdates.badges !== undefined) dbPatch.badges = cleanUpdates.badges;
        if (cleanUpdates.image_url !== undefined) dbPatch.image_url = cleanUpdates.image_url;

        if (Object.keys(dbPatch).length > 0) {
          await supabaseAdmin.from('portfolio').update(dbPatch).eq('id', id);
        }
      }
    } catch {
      // Handled via studioStore override
    }

    await updateStudioStore((curr) => ({
      ...curr,
      customPortfolio: curr.customPortfolio.map((cp) =>
        cp.id === String(id) ? { ...cp, ...cleanUpdates } : cp
      ),
      portfolioOverrides: {
        ...curr.portfolioOverrides,
        [String(id)]: {
          ...(curr.portfolioOverrides[String(id)] || {}),
          ...cleanUpdates,
        },
      },
    }));

    const adminEmail = user.emailAddresses?.[0]?.emailAddress || 'admin@eternals.studio';
    await logEvent(
      'evt_portfolio_updated',
      'database',
      'info',
      `Administrator updated portfolio project "${cleanUpdates.title || id}".`,
      { actor: adminEmail, project_id: id }
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Portfolio Update API Error:', error);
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
    const projectId = searchParams.get('id');

    if (!projectId) {
      return NextResponse.json({ error: 'Missing ID parameter' }, { status: 400 });
    }

    try {
      if (/^[0-9a-f-]{36}$/i.test(projectId)) {
        await supabaseAdmin.from('portfolio').delete().eq('id', projectId);
      }
    } catch {
      // Tracked in deletedPortfolioIds
    }

    await updateStudioStore((curr) => ({
      ...curr,
      customPortfolio: curr.customPortfolio.filter((p) => p.id !== projectId),
      deletedPortfolioIds: Array.from(new Set([...curr.deletedPortfolioIds, projectId])),
    }));

    const adminEmail = user.emailAddresses?.[0]?.emailAddress || 'admin@eternals.studio';
    await logEvent(
      'evt_portfolio_deleted',
      'database',
      'warning',
      `Administrator deleted portfolio project ID: ${projectId}.`,
      { actor: adminEmail, project_id: projectId }
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Portfolio Deletion API Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
