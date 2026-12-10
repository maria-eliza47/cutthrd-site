import { createHash } from 'node:crypto';
import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

export const runtime = 'nodejs';

interface CloudinaryCredentials {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
}

function getCloudinaryCredentials(): CloudinaryCredentials | null {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME?.trim();
  const apiKey = process.env.CLOUDINARY_API_KEY?.trim();
  const apiSecret = process.env.CLOUDINARY_API_SECRET?.trim();

  if (cloudName && apiKey && apiSecret) {
    return { cloudName, apiKey, apiSecret };
  }

  const rawUrl = process.env.CLOUDINARY_URL?.trim();
  if (rawUrl && rawUrl.startsWith('cloudinary://')) {
    try {
      const parsed = new URL(rawUrl);
      const parsedName = parsed.hostname.trim();
      const parsedKey = decodeURIComponent(parsed.username).trim();
      const parsedSecret = decodeURIComponent(parsed.password).trim();
      if (parsedName && parsedKey && parsedSecret) {
        return {
          cloudName: parsedName,
          apiKey: parsedKey,
          apiSecret: parsedSecret,
        };
      }
    } catch {
      return null;
    }
  }

  return null;
}

export async function POST(req: Request) {
  const creds = getCloudinaryCredentials();
  if (!creds) {
    return NextResponse.json(
      { configured: false, error: 'Cloudinary nu este configurat.' },
      { status: 503 }
    );
  }

  const authHeader = req.headers.get('authorization') ?? '';
  const token = authHeader.toLowerCase().startsWith('bearer ')
    ? authHeader.slice(7).trim()
    : '';

  if (!token) {
    return NextResponse.json({ error: 'Neautentificat.' }, { status: 401 });
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';
  if (!supabaseUrl || !supabaseAnonKey) {
    return NextResponse.json(
      { error: 'Configurația Supabase lipsește pe server.' },
      { status: 500 }
    );
  }

  const sb = createClient(supabaseUrl, supabaseAnonKey, {
    global: {
      headers: { Authorization: `Bearer ${token}` },
    },
  });

  const { data: userData, error: userErr } = await sb.auth.getUser(token);
  const email = userData.user?.email?.trim().toLowerCase();
  if (userErr || !email) {
    return NextResponse.json({ error: 'Sesiune expirată sau invalidă.' }, { status: 401 });
  }

  const { data: adminRow } = await sb
    .from('admin_users')
    .select('email')
    .ilike('email', email)
    .maybeSingle();

  if (!adminRow) {
    return NextResponse.json(
      { error: 'Acces permis exclusiv administratorilor CUTTHRD.' },
      { status: 403 }
    );
  }

  let requestedFolder = 'gallery';
  try {
    const body = (await req.json()) as { folder?: string };
    if (body?.folder === 'events') requestedFolder = 'events';
  } catch {
    // Default to gallery
  }

  const cloudFolder =
    requestedFolder === 'events' ? 'cutthrd/events' : 'cutthrd/gallery';
  const timestamp = Math.floor(Date.now() / 1000);

  // Parameters sorted alphabetically: folder, timestamp
  const toSign = `folder=${cloudFolder}&timestamp=${timestamp}${creds.apiSecret}`;
  const signature = createHash('sha1').update(toSign).digest('hex');

  return NextResponse.json({
    configured: true,
    cloudName: creds.cloudName,
    apiKey: creds.apiKey,
    timestamp,
    folder: cloudFolder,
    signature,
  });
}
