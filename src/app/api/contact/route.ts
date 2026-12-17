import { NextResponse } from 'next/server';
import { Resend } from 'resend';
import { supabaseAdmin } from '@/lib/supabase';
import { logEvent } from '@/lib/logger';
import { updateStudioStore } from '@/lib/studioStore';

const resend = new Resend(process.env.RESEND_API_KEY || 're_placeholder_key');

export async function POST(req: Request): Promise<Response> {
  try {
    const body = await req.json();
    const rawFullName = String(body.name || body.client_name || '').trim();
    const firstName = String(
      body.firstName || body.first_name || (rawFullName ? rawFullName.split(' ')[0] : '')
    ).trim();
    const lastName = String(
      body.lastName ||
        body.last_name ||
        (rawFullName ? rawFullName.split(' ').slice(1).join(' ') : '')
    ).trim();
    const email = String(body.email || body.clientEmail || body.client_email || '')
      .trim()
      .toLowerCase();
    const company = String(
      body.company || body.organizationName || body.organization_name || ''
    ).trim();
    const category = String(body.inquiryCategory || 'general').trim();
    const subject = String(body.subject || body.title || 'General Studio Inquiry').trim();
    const message = String(body.message || body.description || body.desc || '').trim();

    if (!email || !email.includes('@')) {
      return NextResponse.json({ error: 'Please provide a valid email address.' }, { status: 400 });
    }
    if (!message) {
      return NextResponse.json({ error: 'Please enter a message for your inquiry.' }, { status: 400 });
    }

    const fullName = [firstName, lastName].filter(Boolean).join(' ') || email.split('@')[0];
    const categoryPrefix =
      category && category !== 'general' ? `[${category.toUpperCase()}] ` : '';
    const companySuffix = company ? ` (${company})` : '';
    const mailSubject = `${categoryPrefix}${subject}`;
    const enrichedMessage = company
      ? `Organization/Company: ${company}\n\n${message}`
      : message;

    let savedRecord: any = null;

    // 1. Insert using supabaseAdmin so RLS never drops or blocks public contact submissions
    try {
      const { data: dbData, error: dbError } = await supabaseAdmin
        .from('contact_messages')
        .insert({
          name: fullName,
          email,
          subject: mailSubject,
          message: enrichedMessage,
          status: 'unread',
        })
        .select()
        .single();

      if (!dbError && dbData) {
        savedRecord = dbData;
      } else if (dbError) {
        throw dbError;
      }
    } catch (dbErr: any) {
      console.warn('[Contact API] Primary table insert bypassed, storing in studio fallback:', dbErr.message);
      savedRecord = {
        id: `msg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        name: fullName,
        email,
        subject: mailSubject,
        message: enrichedMessage,
        status: 'unread',
        created_at: new Date().toISOString(),
      };
      await updateStudioStore((curr) => ({
        ...curr,
        fallbackMessages: [savedRecord, ...curr.fallbackMessages],
      }));
    }

    // 2. Dispatch email notification via Resend
    try {
      const targetInbox =
        category === 'support'
          ? process.env.SUPPORT_EMAIL || 'Support@eternals.studio'
          : process.env.ADMIN_EMAIL || 'Eternalsanctuarygg@gmail.com';

      const emailResponse = await resend.emails.send({
        from: 'Eternals Studio <onboarding@resend.dev>',
        to: targetInbox,
        replyTo: email,
        subject: `${mailSubject}${companySuffix}`,
        html: `
          <div style="font-family: sans-serif; color: #0f172a; max-width: 600px;">
            <h3 style="margin-bottom: 12px;">New Inquiry — Eternals Studio</h3>
            <p><strong>Name:</strong> ${fullName}${companySuffix}</p>
            <p><strong>Email:</strong> ${email}</p>
            <p><strong>Category:</strong> ${category}</p>
            <p><strong>Subject:</strong> ${subject}</p>
            <hr style="border: 0; border-top: 1px solid #e2e8f0; margin: 16px 0;" />
            <p style="white-space: pre-wrap;">${message.replace(/</g, '&lt;')}</p>
          </div>
        `,
      });

      if (emailResponse.error) {
        console.warn('Resend delivery warning:', emailResponse.error.message);
      }
    } catch (mailErr: any) {
      console.warn('Resend transmission warning:', mailErr.message);
    }

    await logEvent(
      'evt_contact_message_received',
      'contact',
      'success',
      `Inquiry received from ${fullName} <${email}>: "${mailSubject}".`,
      { id: savedRecord?.id, name: fullName, email, subject: mailSubject, company: company || 'N/A' }
    );

    return NextResponse.json({
      success: true,
      message: 'Inquiry sent successfully',
      inquiry: savedRecord,
    });
  } catch (error: any) {
    console.error('Contact Submission Error:', error);
    return NextResponse.json({ error: error.message || 'Failed to submit inquiry' }, { status: 500 });
  }
}
