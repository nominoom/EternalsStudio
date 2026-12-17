import { NextResponse } from 'next/server';
import { STATIC_PORTFOLIO_PROJECTS, slugifyPortfolioId } from '@/lib/portfolioCatalog';
import { getMergedPortfolioProjects } from '@/lib/portfolioServer';

export const dynamic = 'force-dynamic';

export async function GET(req: Request): Promise<Response> {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    const projects = await getMergedPortfolioProjects();

    if (id) {
      const found =
        projects.find((p) => p.id === id || slugifyPortfolioId(p.title) === id) || null;
      return NextResponse.json({ project: found });
    }
    return NextResponse.json({ projects });
  } catch (err: any) {
    return NextResponse.json(
      { error: err.message, projects: STATIC_PORTFOLIO_PROJECTS },
      { status: 500 }
    );
  }
}
