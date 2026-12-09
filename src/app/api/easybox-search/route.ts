import { NextRequest, NextResponse } from 'next/server';
import type { EasyboxLocker } from '@/lib/types';

interface CacheEntry {
  expiresAt: number;
  lockers: EasyboxLocker[];
}

const CACHE_TTL_MS = 15 * 60 * 1000;
const lockerCache = new Map<string, CacheEntry>();

const OVERPASS_ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
];

interface NominatimResult {
  lat: string;
  lon: string;
  display_name?: string;
  address?: {
    city?: string;
    town?: string;
    village?: string;
    municipality?: string;
    county?: string;
  };
}

interface OverpassElement {
  id: number;
  lat?: number;
  lon?: number;
  center?: { lat: number; lon: number };
  tags?: Record<string, string>;
}

function isNearbyDuplicate(a: EasyboxLocker, b: EasyboxLocker): boolean {
  const dLat = Math.abs(a.lat - b.lat);
  const dLng = Math.abs(a.lng - b.lng);
  return dLat < 0.0007 && dLng < 0.0009;
}

async function geocodeRomaniaQuery(
  query: string
): Promise<{ lat: number; lng: number; label: string; cityHint: string } | null> {
  try {
    const url = new URL('https://nominatim.openstreetmap.org/search');
    url.searchParams.set('format', 'json');
    url.searchParams.set('countrycodes', 'ro');
    url.searchParams.set('addressdetails', '1');
    url.searchParams.set('limit', '1');
    url.searchParams.set('q', query);

    const res = await fetch(url.toString(), {
      headers: {
        'User-Agent': 'CUTTHRD-Store/1.0 (https://cutthrd.com)',
        'Accept-Language': 'ro,en',
      },
      signal: AbortSignal.timeout(6000),
    });
    if (!res.ok) return null;

    const results = (await res.json()) as NominatimResult[];
    const first = results[0];
    if (!first) return null;

    const lat = Number(first.lat);
    const lng = Number(first.lon);
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null;

    const cityHint =
      first.address?.city ??
      first.address?.town ??
      first.address?.municipality ??
      first.address?.village ??
      first.address?.county ??
      'România';

    return {
      lat,
      lng,
      label: first.display_name ?? query,
      cityHint,
    };
  } catch {
    return null;
  }
}

async function fetchOverpassLockers(
  lat: number,
  lng: number,
  radius: number,
  fallbackCity: string
): Promise<EasyboxLocker[]> {
  const cacheKey = `${lat.toFixed(2)},${lng.toFixed(2)},${Math.round(radius / 1000)}`;
  const cached = lockerCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return cached.lockers;
  }

  const ql = `[out:json][timeout:10];
(
  node["amenity"="parcel_locker"](around:${radius},${lat},${lng});
  way["amenity"="parcel_locker"](around:${radius},${lat},${lng});
);
out center 80;`;

  const excludedKeywords = ['fanbox', 'fan courier', 'cargus', 'dpd', 'gls', 'packeta', 'posta'];

  for (const endpoint of OVERPASS_ENDPOINTS) {
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
          'User-Agent': 'CUTTHRD-Store/1.0 (https://cutthrd.com)',
        },
        body: `data=${encodeURIComponent(ql)}`,
        signal: AbortSignal.timeout(8000),
      });

      if (!res.ok) continue;
      const data = (await res.json()) as { elements?: OverpassElement[] };
      const elements = data.elements ?? [];

      const mapped: EasyboxLocker[] = [];
      for (const el of elements) {
        const elLat = el.lat ?? el.center?.lat;
        const elLng = el.lon ?? el.center?.lon;
        if (typeof elLat !== 'number' || typeof elLng !== 'number') continue;

        const tags = el.tags ?? {};
        const tagBlob = `${tags.brand ?? ''} ${tags.operator ?? ''} ${tags.name ?? ''} ${tags.description ?? ''}`.toLowerCase();
        if (excludedKeywords.some((kw) => tagBlob.includes(kw))) {
          continue;
        }

        const rawName =
          tags.name || tags.description || tags.ref || 'easybox Sameday';
        const name = rawName.toLowerCase().includes('easybox')
          ? rawName
          : `easybox ${rawName}`;

        const city =
          tags['addr:city'] ||
          tags['addr:place'] ||
          tags['addr:suburb'] ||
          fallbackCity ||
          'România';

        const street = tags['addr:street'] ?? '';
        const number = tags['addr:housenumber'] ?? '';
        const streetLine = [street, number ? `nr. ${number}` : '']
          .filter(Boolean)
          .join(' ');
        const address =
          streetLine ||
          tags['addr:full'] ||
          tags.location ||
          `Zona ${city} (${elLat.toFixed(4)}, ${elLng.toFixed(4)})`;

        const candidate: EasyboxLocker = {
          id: `osm-${el.id}`,
          city,
          name,
          address,
          lat: elLat,
          lng: elLng,
        };

        if (!mapped.some((m) => isNearbyDuplicate(m, candidate))) {
          mapped.push(candidate);
        }
      }

      lockerCache.set(cacheKey, {
        expiresAt: Date.now() + CACHE_TTL_MS,
        lockers: mapped,
      });
      return mapped;
    } catch {
      // Try next Overpass mirror
    }
  }

  return [];
}

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const q = searchParams.get('q')?.trim() ?? '';
  const latParam = searchParams.get('lat');
  const lngParam = searchParams.get('lng');
  const radiusRaw = Number(searchParams.get('radius') ?? '5500');
  const radius = Math.min(
    12000,
    Math.max(1500, Number.isFinite(radiusRaw) ? radiusRaw : 5500)
  );

  let center: { lat: number; lng: number; label: string } | null = null;
  let cityHint = 'România';

  if (q) {
    const geo = await geocodeRomaniaQuery(q);
    if (geo) {
      center = { lat: geo.lat, lng: geo.lng, label: geo.label };
      cityHint = geo.cityHint;
    }
  }

  if (!center && latParam !== null && lngParam !== null) {
    const lat = Number(latParam);
    const lng = Number(lngParam);
    if (Number.isFinite(lat) && Number.isFinite(lng)) {
      center = { lat, lng, label: `${lat.toFixed(4)}, ${lng.toFixed(4)}` };
    }
  }

  if (!center) {
    return NextResponse.json({
      center: null,
      lockers: [],
      source: 'empty',
    });
  }

  const lockers = await fetchOverpassLockers(
    center.lat,
    center.lng,
    radius,
    cityHint
  );

  return NextResponse.json({
    center,
    lockers,
    source: lockers.length > 0 ? 'osm' : 'empty',
  });
}
