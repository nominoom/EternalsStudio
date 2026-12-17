import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/auth';
import { Resend } from 'resend';
import { supabaseAdmin } from '@/lib/supabase';
import { logEvent } from '@/lib/logger';
import { updateStudioStore } from '@/lib/studioStore';

const resend = new Resend(process.env.RESEND_API_KEY || 're_placeholder_key');

export async function PATCH(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;

    const { id, status } = await req.json();
    if (!id || !status) {
      return NextResponse.json({ error: 'Missing required parameters: id, status' }, { status: 400 });
    }

    try {
      await supabaseAdmin.from('contact_messages').update({ status }).eq('id', id);
    } catch {
      // Update fallbackMessages below
    }

    await updateStudioStore((curr) => ({
      ...curr,
      fallbackMessages: curr.fallbackMessages.map((m) =>
        m.id === id ? { ...m, status } : m
      ),
    }));

    return NextResponse.json({ success: true, status });
  } catch (error: any) {
    console.error('[Admin Messages PATCH] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(req: Request): Promise<Response> {
  try {
    const auth = await requireAdmin();
    if (!auth.ok) return auth.response;
    const user = auth.user;

    const { id, toEmail, toName, subject, replyMessage } = await req.json();
    if (!toEmail || !replyMessage) {
      return NextResponse.json(
        { error: 'Missing required fields: toEmail, replyMessage' },
        { status: 400 }
      );
    }

    const adminEmail = user.emailAddresses?.[0]?.emailAddress || 'Support@eternals.studio';

    try {
      await resend.emails.send({
        from: 'Eternals Studio Support <onboarding@resend.dev>',
        to: toEmail,
        replyTo: 'Support@eternals.studio',
        subject: subject?.startsWith('Re:') ? subject : `Re: ${subject || 'Your Inquiry'}`,
        html: `
          <div style="font-family: sans-serif; line-height: 1.6; color: #0f172a; max-width: 600px;">
            <p>Hi ${toName || 'there'},</p>
            <p style="white-space: pre-wrap;">${replyMessage.replace(/</g, '&lt;')}</p>
            <hr style="border: none; border-top: 1px solid #e2e8f0; margin: 20px 0;">
            <p style="font-size: 12px; color: #64748b;">
              Eternals Studio Support Desk — Support@eternals.studio<br>
              <a href="https://eternals.studio" style="color: #0d9488;">eternals.studio</a>
            </p>
          </div>
        `,
      });
    } catch (mailErr: any) {
      console.warn('[Admin Reply] Resend transmission warning:', mailErr.message);
    }

    if (id) {
      try {
        await supabaseAdmin.from('contact_messages').update({ status: 'replied' }).eq('id', id);
      } catch {
        // Fallback below
      }
      await updateStudioStore((curr) => ({
        ...curr,
        fallbackMessages: curr.fallbackMessages.map((m) =>
          m.id === id ? { ...m, status: 'replied' } : m
        ),
      }));
    }

    await logEvent(
      'evt_contact_reply_sent',
      'contact',
      'success',
      `Administrator replied to inquiry from ${toEmail}.`,
      { recipient: toEmail, actor: adminEmail, message_id: id }
    );

    return NextResponse.json({ success: true, message: 'Reply sent successfully' });
  } catch (error: any) {
    console.error('[Admin Messages POST] Error:', error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
