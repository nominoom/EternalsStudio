import { NextResponse } from 'next/server';
import { currentUser } from '@clerk/nextjs/server';
import { requireAdmin } from '@/lib/auth';
import { getStudioStore, updateStudioStore, PublicReview } from '@/lib/studioStore';
import { DEFAULT_SITE_CONTENT } from '@/context/SiteContentContext';
import { logEvent } from '@/lib/logger';

export const dynamic = 'force-dynamic';

export async function GET(): Promise<Response> {
  try {
    const store = await getStudioStore();
    const deletedSet = new Set(store.deletedReviewIds);

    const submitted = store.submittedReviews.filter(
      (r) => !deletedSet.has(r.id) && r.approved !== false
    );

    const seed = DEFAULT_SITE_CONTENT.reviews
      .filter((r) => !deletedSet.has(r.id))
      .map((r) => ({
        ...r,
        verified: true,
        approved: true,
        created_at: '2026-01-01T00:00:00.000Z',
      }));

    return NextResponse.json({
      reviews: [...submitted, ...seed],
      submittedReviews: store.submittedReviews,
    });
  } catch (err: any) {
    return NextResponse.json({ error: err.message, reviews: [] }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const body = await req.json();
    const user = await currentUser().catch(() => null);

    const author = String(
      body.author ||
        (user?.firstName ? `${user.firstName} ${user.lastName || ''}`.trim() : '') ||
        ''
    ).trim();
    const role = String(body.role || 'Client').trim();
    const company = String(body.company || 'Independent').trim();
    const content = String(body.content || '').trim();
    const ratingRaw = Number(body.rating || 5);
    const rating = Math.max(1, Math.min(5, Math.round(isNaN(ratingRaw) ? 5 : ratingRaw)));

    if (!author || author.length < 2) {
      return NextResponse.json({ error: 'Please provide your name or handle.' }, { status: 400 });
    }
    if (!content || content.length < 10) {
      return NextResponse.json(
        { error: 'Please write at least 10 characters for your review.' },
        { status: 400 }
      );
    }
    if (content.length > 1000) {
      return NextResponse.json(
        { error: 'Review text must be under 1,000 characters.' },
        { status: 400 }
      );
    }

    const newReview: PublicReview = {
      id: `rev-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      author,
      role: role || 'Client',
      company: company || 'Verified Client',
      rating,
      content,
      verified: Boolean(user),
      approved: true,
      created_at: new Date().toISOString(),
    };

    await updateStudioStore((curr) => ({
      ...curr,
      submittedReviews: [newReview, ...curr.submittedReviews],
    }));

    await logEvent(
      'evt_review_submitted',
      'contact',
      'success',
      `New ${rating}-star client review submitted by ${author} (${company}).`,
      { author, company, rating, verified: Boolean(user) }
    );

    return NextResponse.json({ success: true, review: newReview });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function PATCH(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;

    const { id, approved, content, author, company, role, rating } = await req.json();
    if (!id) {
      return NextResponse.json({ error: 'Missing review id' }, { status: 400 });
    }

    await updateStudioStore((curr) => ({
      ...curr,
      submittedReviews: curr.submittedReviews.map((r) =>
        r.id === id
          ? {
              ...r,
              ...(approved !== undefined ? { approved: Boolean(approved) } : {}),
              ...(content !== undefined ? { content: String(content) } : {}),
              ...(author !== undefined ? { author: String(author) } : {}),
              ...(company !== undefined ? { company: String(company) } : {}),
              ...(role !== undefined ? { role: String(role) } : {}),
              ...(rating !== undefined ? { rating: Number(rating) } : {}),
            }
          : r
      ),
    }));

    return NextResponse.json({ success: true });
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
      return NextResponse.json({ error: 'Missing review id' }, { status: 400 });
    }

    await updateStudioStore((curr) => ({
      ...curr,
      submittedReviews: curr.submittedReviews.filter((r) => r.id !== id),
      deletedReviewIds: Array.from(new Set([...curr.deletedReviewIds, id])),
    }));

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}
