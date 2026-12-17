import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { supabaseAdmin } from '@/lib/supabase';
import { logEvent } from '@/lib/logger';
import { updateStudioStore } from '@/lib/studioStore';

const resend = new Resend(process.env.RESEND_API_KEY || 're_placeholder_key');

export async function POST(req: Request): Promise<Response> {
  try {
    const body = await req.json();

    const clientName = String(
      body.clientName ||
        body.client_name ||
        body.name ||
        `${body.firstName || ''} ${body.lastName || ''}`
    ).trim();
    const clientEmail = String(
      body.clientEmail || body.client_email || body.email || ''
    )
      .trim()
      .toLowerCase();
    const clientPhone = String(body.clientPhone || body.client_phone || body.phone || '').trim();
    const subject = String(body.subject || body.title || '').trim();
    const rawDescription = String(
      body.description || body.desc || body.message || body.notes || ''
    ).trim();
    const budget = String(body.budget || '').trim();
    const timeline = String(body.timeline || '').trim();
    const serviceCategory = String(body.serviceCategory || '').trim();
    const fileUrl = String(body.fileUrl || body.file_url || body.file || '').trim();
    const scopeType =
      body.scopeType === 'organization' || body.scope_type === 'organization'
        ? 'organization'
        : 'personal';
    const organizationName = String(
      body.organizationName || body.organization_name || body.company || body.org || ''
    ).trim();
    const attachments = Array.isArray(body.attachments) ? body.attachments : [];
    const payoutCutPercentage = Number(body.payoutCutPercentage || body.payout_cut_percentage || 70.0);

    if (!clientName) {
      return NextResponse.json({ error: 'Client name is required.' }, { status: 400 });
    }
    if (!clientEmail || !clientEmail.includes('@')) {
      return NextResponse.json({ error: 'A valid email address is required.' }, { status: 400 });
    }
    if (!subject) {
      return NextResponse.json({ error: 'Project title / subject is required.' }, { status: 400 });
    }
    if (!rawDescription) {
      return NextResponse.json(
        { error: 'Please describe your project scope and deliverables.' },
        { status: 400 }
      );
    }

    // Include structured spec metadata cleanly in description so Team & Admin see full brief
    const specLines: string[] = [];
    if (serviceCategory) specLines.push(`Service Discipline: ${serviceCategory}`);
    if (budget) specLines.push(`Target Budget: ${budget}`);
    if (timeline) specLines.push(`Target Timeline: ${timeline}`);
    const description =
      specLines.length > 0
        ? `${specLines.join(' • ')}\n\n${rawDescription}`
        : rawDescription;

    let requestRecord: any = null;

    try {
      const { data, error: dbError } = await supabaseAdmin
        .from('project_requests')
        .insert([
          {
            client_name: clientName,
            client_email: clientEmail,
            client_phone: clientPhone || '',
            subject,
            description,
            file_url: fileUrl || '',
            status: 'pending',
            scope_type: scopeType,
            organization_name: organizationName || null,
            attachments,
            payout_cut_percentage: payoutCutPercentage,
          },
        ])
        .select()
        .single();

      if (dbError) throw dbError;
      requestRecord = data;
    } catch (dbErr: any) {
      console.warn('[Requests API] Primary table insert bypassed, saving to studioStore:', dbErr.message);
      requestRecord = {
        id: `req-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        client_name: clientName,
        client_email: clientEmail,
        client_phone: clientPhone || '',
        subject,
        description,
        file_url: fileUrl || '',
        status: 'pending',
        scope_type: scopeType,
        organization_name: organizationName || '',
        attachments,
        payout_cut_percentage: payoutCutPercentage,
        created_at: new Date().toISOString(),
      };
      await updateStudioStore((curr) => ({
        ...curr,
        fallbackRequests: [requestRecord, ...curr.fallbackRequests],
      }));
    }

    // Notify business desk via Resend
    try {
      await resend.emails.send({
        from: 'Eternals Studio <onboarding@resend.dev>',
        to: process.env.ADMIN_EMAIL || 'Eternalsanctuarygg@gmail.com',
        replyTo: clientEmail,
        subject: `New Project Request: ${subject}`,
        html: `
          <div style="font-family: sans-serif; color: #0f172a; max-width: 600px;">
            <h3>New Project Request Logged</h3>
            <p><strong>Client:</strong> ${clientName} (${clientEmail})</p>
            ${clientPhone ? `<p><strong>Phone:</strong> ${clientPhone}</p>` : ''}
            <p><strong>Scope:</strong> ${scopeType}${organizationName ? ` — ${organizationName}` : ''}</p>
            <p><strong>Subject:</strong> ${subject}</p>
            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
            <p style="white-space: pre-wrap;">${description.replace(/</g, '&lt;')}</p>
          </div>
        `,
      });
    } catch {
      // Non-blocking email notification
    }

    await logEvent(
      'evt_request_received',
      'contact',
      'success',
      `New project request submitted by ${clientName} (${clientEmail}) — "${subject}".`,
      { request_id: requestRecord?.id, client_name: clientName, email: clientEmail, subject, scopeType }
    );

    return NextResponse.json({ success: true, request: requestRecord });
  } catch (error: any) {
    console.error('Request Submission API Error:', error);
    return NextResponse.json(
      { error: error.message || 'Failed to submit project request' },
      { status: 500 }
    );
  }
}
