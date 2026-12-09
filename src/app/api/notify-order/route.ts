import { NextRequest, NextResponse } from 'next/server';
import type { Order } from '@/lib/types';

function escapeHtml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function toWhatsAppUrl(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.startsWith('00')
    ? digits.slice(2)
    : digits.startsWith('0')
      ? `4${digits}`
      : digits;
  return `https://wa.me/${normalized}`;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as { order?: Order };
    const order = body.order;

    if (
      !order ||
      !order.orderNumber ||
      !order.customerName ||
      !order.customerPhone ||
      !Array.isArray(order.items)
    ) {
      return NextResponse.json(
        { error: 'Date invalide pentru notificare.' },
        { status: 400 }
      );
    }

    const cleanIg = order.instagramHandle?.trim().replace(/^@+/, '') ?? '';
    const igUrl = cleanIg ? `https://www.instagram.com/${cleanIg}/` : '';
    const waUrl = toWhatsAppUrl(order.customerPhone);
    const siteUrl = (
      process.env.NEXT_PUBLIC_SITE_URL ||
      (process.env.VERCEL_PROJECT_PRODUCTION_URL
        ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
        : 'https://cutthrd-site.vercel.app')
    ).replace(/\/$/, '');
    const adminUrl = `${siteUrl}/admin`;

    const deliverySummary =
      order.deliveryMethod === 'courier_door'
        ? `Livrare la adresă (RO): ${order.deliveryAddress ?? ''}, ${order.deliveryCity ?? ''}, Jud. ${order.deliveryCounty ?? ''}${order.deliveryPostalCode ? `, CP ${order.deliveryPostalCode}` : ''}`
        : `Sameday Easybox: ${order.easyboxName ?? ''} (${order.easyboxCity ?? ''})${order.easyboxAddress ? ` — ${order.easyboxAddress}` : ''}`;

    const itemsText = order.items
      .map((item) => `• ${item.title} (${item.size}) — ${item.priceRon} RON`)
      .join('\n');

    const contactText =
      order.contactMethod === 'instagram' && cleanIg
        ? `Canal preferat: Instagram DM (@${cleanIg} -> ${igUrl})\nTelefon: ${order.customerPhone} (WhatsApp: ${waUrl})`
        : `Canal preferat: Telefon / WhatsApp (${order.customerPhone} -> ${waUrl})`;

    const plainText = [
      `🔥 REZERVARE NOUĂ CUTTHRD: ${order.orderNumber}`,
      `Client: ${order.customerName}`,
      contactText,
      order.userEmail ? `Email client: ${order.userEmail}` : '',
      `Livrare: ${deliverySummary}`,
      '',
      'Piese 1-of-1 rezervate:',
      itemsText,
      '',
      `Total: ${order.totalRon} RON (Transport: ${order.shippingRon} RON)`,
      `Panou Admin: ${adminUrl}`,
    ]
      .filter(Boolean)
      .join('\n');

    const itemsHtml = order.items
      .map(
        (item) =>
          `<li style="margin:6px 0;"><strong>${escapeHtml(item.title)}</strong> (${escapeHtml(item.size)}) — ${item.priceRon} RON</li>`
      )
      .join('');

    const html = `
      <div style="background:#080808;color:#f2f0eb;font-family:Arial,sans-serif;padding:24px;border:1px solid #262626;max-width:600px;">
        <p style="font-size:11px;letter-spacing:2px;color:#9ca3af;margin:0 0 8px;">CUTTHRD® • REZERVARE NOUĂ 1 OF 1</p>
        <h1 style="font-size:22px;margin:0 0 16px;">Rezervarea ${escapeHtml(order.orderNumber)} — ${order.totalRon} RON</h1>
        <div style="background:#111111;border:1px solid #262626;padding:16px;margin-bottom:16px;">
          <p style="margin:4px 0;"><strong>Client:</strong> ${escapeHtml(order.customerName)}</p>
          <p style="margin:4px 0;"><strong>Canal preferat:</strong> ${
            order.contactMethod === 'instagram' && cleanIg
              ? `Instagram DM (<a href="${igUrl}" style="color:#f2f0eb;">@${escapeHtml(cleanIg)}</a>)`
              : 'Telefon / WhatsApp'
          }</p>
          <p style="margin:4px 0;"><strong>Telefon:</strong> ${escapeHtml(order.customerPhone)} — <a href="${waUrl}" style="color:#86efac;">Deschide WhatsApp</a></p>
          ${order.userEmail ? `<p style="margin:4px 0;"><strong>Email:</strong> ${escapeHtml(order.userEmail)}</p>` : ''}
          <p style="margin:8px 0 0;"><strong>Livrare:</strong> ${escapeHtml(deliverySummary)}</p>
        </div>
        <div style="background:#111111;border:1px solid #262626;padding:16px;margin-bottom:16px;">
          <p style="margin:0 0 8px;font-size:12px;letter-spacing:1px;color:#9ca3af;">PIESE REZERVATE</p>
          <ul style="margin:0;padding-left:18px;">${itemsHtml}</ul>
          <p style="margin:12px 0 0;font-size:16px;"><strong>Total: ${order.totalRon} RON</strong> (Transport: ${order.shippingRon} RON)</p>
        </div>
        <a href="${adminUrl}" style="display:inline-block;background:#f2f0eb;color:#080808;text-decoration:none;font-weight:bold;padding:12px 18px;font-size:12px;letter-spacing:1px;">DESCHIDE PANOU ADMIN CUTTHRD</a>
      </div>
    `;

    const channels: string[] = [];
    const resendKey = process.env.RESEND_API_KEY?.trim();
    const notifyEmailsRaw = process.env.ORDER_NOTIFY_EMAIL?.trim();
    const notifyFrom =
      process.env.ORDER_NOTIFY_FROM?.trim() ||
      'CUTTHRD Orders <onboarding@resend.dev>';

    if (resendKey && notifyEmailsRaw) {
      const recipients = notifyEmailsRaw
        .split(',')
        .map((e) => e.trim())
        .filter(Boolean);

      if (recipients.length > 0) {
        try {
          const emailRes = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
              Authorization: `Bearer ${resendKey}`,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              from: notifyFrom,
              to: recipients,
              subject: `[CUTTHRD] Rezervare nouă ${order.orderNumber} — ${order.totalRon} RON`,
              html,
              text: plainText,
            }),
          });
          if (emailRes.ok) {
            channels.push('email');
          }
        } catch {
          // Ignore notification channel error so order reservation never fails
        }
      }
    }

    const webhookUrl = process.env.ORDER_NOTIFY_WEBHOOK_URL?.trim();
    if (webhookUrl) {
      try {
        if (webhookUrl.includes('discord.com/api/webhooks')) {
          const hookRes = await fetch(webhookUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ content: plainText }),
          });
          if (hookRes.ok) channels.push('discord');
        } else {
          const hookRes = await fetch(webhookUrl, {
            method: 'POST',
            headers: {
              'Content-Type': 'text/plain; charset=utf-8',
              Title: `CUTTHRD Rezervare noua ${order.orderNumber} (${order.totalRon} RON)`,
              Priority: 'urgent',
              Tags: 'shopping_bags',
              Click: adminUrl,
            },
            body: plainText,
          });
          if (hookRes.ok) channels.push('push');
        }
      } catch {
        // Ignore webhook error
      }
    }

    // Telegram Bot channel (100% free heads-up pop-up on iOS/Android)
    const tgToken = process.env.TELEGRAM_BOT_TOKEN?.trim();
    const tgChatsRaw = process.env.TELEGRAM_CHAT_ID?.trim();
    if (tgToken && tgChatsRaw) {
      const chatIds = tgChatsRaw
        .split(',')
        .map((id) => id.trim())
        .filter(Boolean);
      for (const chatId of chatIds) {
        try {
          const tgRes = await fetch(
            `https://api.telegram.org/bot${tgToken}/sendMessage`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                chat_id: chatId,
                text: plainText,
                disable_web_page_preview: true,
              }),
            }
          );
          if (tgRes.ok && !channels.includes('telegram')) {
            channels.push('telegram');
          }
        } catch {
          // Ignore Telegram error
        }
      }
    }

    // Real cellular SMS via Twilio REST API (when configured)
    const twilioSid = process.env.TWILIO_ACCOUNT_SID?.trim();
    const twilioToken = process.env.TWILIO_AUTH_TOKEN?.trim();
    const twilioFrom = process.env.TWILIO_FROM_NUMBER?.trim();
    const smsTargetsRaw = process.env.ORDER_NOTIFY_SMS_TO?.trim();
    if (twilioSid && twilioToken && twilioFrom && smsTargetsRaw) {
      const smsTargets = smsTargetsRaw
        .split(',')
        .map((num) => num.trim())
        .filter(Boolean);
      const itemsShort = order.items.map((i) => i.title).join(', ');
      const contactShort =
        order.contactMethod === 'instagram' && cleanIg
          ? `IG @${cleanIg}, Tel ${order.customerPhone}`
          : `Tel ${order.customerPhone}`;
      const smsBody = `CUTTHRD Rezervare ${order.orderNumber} (${order.totalRon} RON) - ${order.customerName}, ${contactShort}, ${itemsShort}. Admin: ${adminUrl}`;
      const authHeader = `Basic ${Buffer.from(`${twilioSid}:${twilioToken}`).toString('base64')}`;

      for (const toNumber of smsTargets) {
        try {
          const params = new URLSearchParams({
            To: toNumber,
            From: twilioFrom,
            Body: smsBody,
          });
          const smsRes = await fetch(
            `https://api.twilio.com/2010-04-01/Accounts/${twilioSid}/Messages.json`,
            {
              method: 'POST',
              headers: {
                Authorization: authHeader,
                'Content-Type': 'application/x-www-form-urlencoded',
              },
              body: params.toString(),
            }
          );
          if (smsRes.ok && !channels.includes('sms')) {
            channels.push('sms');
          }
        } catch {
          // Ignore SMS error
        }
      }
    }

    return NextResponse.json({ ok: true, channels });
  } catch {
    return NextResponse.json(
      { error: 'Eroare la procesarea notificării.' },
      { status: 500 }
    );
  }
}
