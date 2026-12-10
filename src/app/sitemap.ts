import type { MetadataRoute } from 'next';
import { INITIAL_PRODUCTS } from '@/lib/seedData';

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'https://cutthrd.vercel.app')
).replace(/\/$/, '');

interface SupabaseSlugRow {
  slug: string;
  created_at?: string;
}

async function getProductEntries(): Promise<
  { slug: string; lastModified: Date }[]
> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (supabaseUrl && supabaseAnonKey && supabaseUrl.startsWith('https://')) {
    try {
      const res = await fetch(
        `${supabaseUrl}/rest/v1/products?select=slug,created_at`,
        {
          headers: {
            apikey: supabaseAnonKey,
            Authorization: `Bearer ${supabaseAnonKey}`,
          },
          signal: AbortSignal.timeout(5000),
          next: { revalidate: 3600 },
        }
      );

      if (res.ok) {
        const rows = (await res.json()) as SupabaseSlugRow[];
        if (Array.isArray(rows) && rows.length > 0) {
          return rows.map((row) => ({
            slug: row.slug,
            lastModified: row.created_at
              ? new Date(row.created_at)
              : new Date(),
          }));
        }
      }
    } catch {
      // Fallback to seeded catalog
    }
  }

  return INITIAL_PRODUCTS.map((p) => ({
    slug: p.slug,
    lastModified: new Date(p.createdAt),
  }));
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date();
  const staticRoutes: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      lastModified: now,
      changeFrequency: 'daily',
      priority: 1,
    },
    {
      url: `${SITE_URL}/gallery`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/events`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/favorites`,
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.4,
    },
    {
      url: `${SITE_URL}/legal/termeni`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/legal/livrare-retur`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/legal/confidentialitate`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/legal/cookies`,
      lastModified: now,
      changeFrequency: 'monthly',
      priority: 0.3,
    },
  ];

  const products = await getProductEntries();
  const productRoutes: MetadataRoute.Sitemap = products.map((p) => ({
    url: `${SITE_URL}/product/${p.slug}`,
    lastModified: p.lastModified,
    changeFrequency: 'daily',
    priority: 0.9,
  }));

  return [...staticRoutes, ...productRoutes];
}
