import { supabaseAdmin } from '@/lib/supabase';
import {
  PortfolioProject,
  STATIC_PORTFOLIO_PROJECTS,
  slugifyPortfolioId,
} from '@/lib/portfolioCatalog';
import { getStudioStore } from '@/lib/studioStore';

export async function getMergedPortfolioProjects(): Promise<PortfolioProject[]> {
  const store = await getStudioStore();
  let dbProjects: PortfolioProject[] = [];

  try {
    const { data, error } = await supabaseAdmin
      .from('portfolio')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      dbProjects = data.map((item: any) => ({
        id: String(item.id),
        title: item.title,
        category: item.category || 'design',
        subtitle: item.subtitle || 'Studio Project',
        desc: item.description || '',
        tags: Array.isArray(item.tags) ? item.tags : [],
        badges: Array.isArray(item.badges) && item.badges.length > 0 ? item.badges : ['Client'],
        image_url: item.image_url || '',
        file_url: item.file_url || undefined,
        file_name: item.file_name || undefined,
        is_custom: true,
        created_at: item.created_at,
      }));
    }
  } catch {
    // Fallback to static + studioStore
  }

  const map = new Map<string, PortfolioProject>();
  for (const dbItem of dbProjects) map.set(dbItem.id, dbItem);
  for (const custom of store.customPortfolio) {
    if (!map.has(custom.id)) map.set(custom.id, { ...custom, is_custom: true });
  }
  for (const stat of STATIC_PORTFOLIO_PROJECTS) {
    const id = stat.id || slugifyPortfolioId(stat.title);
    if (!map.has(id)) map.set(id, { ...stat, id });
  }

  const deletedSet = new Set(store.deletedPortfolioIds);
  const results: PortfolioProject[] = [];
  for (const proj of map.values()) {
    if (deletedSet.has(proj.id) || deletedSet.has(proj.title)) continue;
    const override = store.portfolioOverrides[proj.id] || {};
    results.push({ ...proj, ...override, id: proj.id });
  }
  return results;
}
