import { NextResponse } from 'next/server';
import Stripe from 'stripe';

interface CheckoutBody {
  items: { id: string; title: string; priceRon: number }[];
  shippingFeeRon: number;
  deliveryMethod: 'easybox' | 'courier_door';
  customerEmail: string;
  customerName: string;
  easybox?: { city: string; name: string; address: string };
  doorAddress?: { county: string; city: string; address: string; postalCode?: string };
}

export async function POST(req: Request) {
  try {
    const body = (await req.json()) as CheckoutBody;

    if (!body.items || body.items.length === 0) {
      return NextResponse.json(
        { error: 'Coșul de cumpărături este gol.' },
        { status: 400 }
      );
    }

    const secretKey = process.env.STRIPE_SECRET_KEY;

    // When Stripe isn't configured yet, return demo mode so local testing works seamlessly
    if (!secretKey || !secretKey.startsWith('sk_')) {
      return NextResponse.json({ mode: 'demo', ok: true });
    }

    const stripe = new Stripe(secretKey);
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000';

    const lineItems: Stripe.Checkout.SessionCreateParams.LineItem[] = body.items.map(
      (item) => ({
        price_data: {
          currency: 'ron',
          product_data: {
            name: `${item.title} (1 of 1)`,
          },
          unit_amount: Math.round(item.priceRon * 100),
        },
        quantity: 1,
      })
    );

    if (body.shippingFeeRon > 0) {
      const shippingLabel =
        body.deliveryMethod === 'courier_door'
          ? `Livrare la adresă România (${body.doorAddress?.city ?? ''}, ${body.doorAddress?.county ?? ''})`
          : `Livrare Sameday Easybox (${body.easybox?.name ?? ''})`;

      lineItems.push({
        price_data: {
          currency: 'ron',
          product_data: {
            name: shippingLabel,
          },
          unit_amount: Math.round(body.shippingFeeRon * 100),
        },
        quantity: 1,
      });
    }

    const session = await stripe.checkout.sessions.create({
      mode: 'payment',
      customer_email: body.customerEmail,
      line_items: lineItems,
      metadata: {
        customerName: body.customerName,
        deliveryMethod: body.deliveryMethod,
        easyboxCity: body.easybox?.city ?? '',
        easyboxName: body.easybox?.name ?? '',
        easyboxAddress: body.easybox?.address ?? '',
        doorCounty: body.doorAddress?.county ?? '',
        doorCity: body.doorAddress?.city ?? '',
        doorAddress: body.doorAddress?.address ?? '',
        productIds: body.items.map((i) => i.id).join(','),
      },
      success_url: `${siteUrl}/account?payment=success`,
      cancel_url: `${siteUrl}/checkout?payment=cancelled`,
    });

    return NextResponse.json({ mode: 'stripe', url: session.url });
  } catch (err) {
    console.error('Checkout API error:', err);
    return NextResponse.json(
      { error: 'Nu am putut iniția sesiunea de plată.' },
      { status: 500 }
    );
  }
}
