'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { Check, Loader2, LocateFixed, MapPin, Search } from 'lucide-react';
import { ROMANIA_EASYBOX_LOCKERS } from '@/lib/seedData';
import type { EasyboxLocker } from '@/lib/types';

interface EasyboxMapPickerProps {
  selectedLocker: EasyboxLocker;
  onSelectLocker: (locker: EasyboxLocker) => void;
}

function escapeHtml(str: string): string {
  return str
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function isSameSpot(a: EasyboxLocker, b: EasyboxLocker): boolean {
  return (
    Math.abs(a.lat - b.lat) < 0.0007 && Math.abs(a.lng - b.lng) < 0.0009
  );
}

function distSq(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const dLat = lat1 - lat2;
  const dLng = (lng1 - lng2) * 0.7;
  return dLat * dLat + dLng * dLng;
}

function normalizeRo(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[șş]/gi, 's')
    .replace(/[țţ]/gi, 't')
    .toLowerCase();
}

export function EasyboxMapPicker({
  selectedLocker,
  onSelectLocker,
}: EasyboxMapPickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const layerRef = useRef<L.LayerGroup | null>(null);

  const [query, setQuery] = useState('');
  const [liveLockers, setLiveLockers] = useState<EasyboxLocker[]>([]);
  const [focusCoords, setFocusCoords] = useState<{ lat: number; lng: number }>({
    lat: selectedLocker.lat,
    lng: selectedLocker.lng,
  });
  const [searching, setSearching] = useState(false);
  const [locating, setLocating] = useState(false);
  const [showAreaButton, setShowAreaButton] = useState(false);
  const [statusNote, setStatusNote] = useState<string>(
    'Dă click pe orice punct alb de pe hartă sau caută orașul / cartierul tău.'
  );

  // Merge curated lockers + live OSM lockers + current selection (deduplicated)
  const allLockers = useMemo(() => {
    const merged: EasyboxLocker[] = [...ROMANIA_EASYBOX_LOCKERS];
    for (const live of liveLockers) {
      if (!merged.some((m) => isSameSpot(m, live))) {
        merged.push(live);
      }
    }
    if (!merged.some((m) => m.id === selectedLocker.id || isSameSpot(m, selectedLocker))) {
      merged.unshift(selectedLocker);
    }
    return merged;
  }, [liveLockers, selectedLocker]);

  // Filter & sort list below map by diacritics-insensitive query + proximity
  const visibleListLockers = useMemo(() => {
    const q = normalizeRo(query.trim());
    const filtered = q
      ? allLockers.filter(
          (l) =>
            normalizeRo(l.name).includes(q) ||
            normalizeRo(l.city).includes(q) ||
            normalizeRo(l.address).includes(q)
        )
      : allLockers;

    const baseList = filtered.length > 0 ? filtered : allLockers;
    return [...baseList]
      .sort(
        (a, b) =>
          distSq(a.lat, a.lng, focusCoords.lat, focusCoords.lng) -
          distSq(b.lat, b.lng, focusCoords.lat, focusCoords.lng)
      )
      .slice(0, 24);
  }, [allLockers, query, focusCoords]);

  // Initialize Leaflet map once with clean unmount for React 19 Strict Mode
  useEffect(() => {
    const container = containerRef.current;
    if (!container || mapRef.current) return;

    const map = L.map(container, {
      center: [45.9432, 24.9668], // Romania overview
      zoom: 6,
      zoomControl: true,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const layer = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerRef.current = layer;

    map.on('moveend', () => {
      const c = map.getCenter();
      setFocusCoords({ lat: c.lat, lng: c.lng });
      if (map.getZoom() >= 10) {
        setShowAreaButton(true);
      }
    });

    return () => {
      map.remove();
      mapRef.current = null;
      layerRef.current = null;
    };
  }, []);

  // Sync markers whenever locker list or selected locker changes
  useEffect(() => {
    const layer = layerRef.current;
    if (!layer) return;

    layer.clearLayers();

    for (const locker of allLockers) {
      const selected =
        locker.id === selectedLocker.id || isSameSpot(locker, selectedLocker);

      const icon = L.divIcon({
        className: '',
        html: `<span class="cutthrd-pin${
          selected ? ' cutthrd-pin-selected' : ''
        }" aria-hidden="true"></span>`,
        iconSize: selected ? [20, 20] : [14, 14],
        iconAnchor: selected ? [10, 10] : [7, 7],
      });

      const marker = L.marker([locker.lat, locker.lng], {
        icon,
        zIndexOffset: selected ? 500 : 0,
      });

      marker.bindPopup(
        `<div style="font-size:12px;line-height:1.4;min-width:170px;">
          <strong style="display:block;text-transform:uppercase;margin-bottom:2px;">${escapeHtml(locker.name)}</strong>
          <span style="color:#9ca3af;display:block;">${escapeHtml(locker.city)}</span>
          <span style="color:#d1d5db;display:block;margin-top:2px;">${escapeHtml(locker.address)}</span>
        </div>`
      );

      marker.on('click', () => {
        onSelectLocker(locker);
      });

      marker.addTo(layer);
    }
  }, [allLockers, selectedLocker, onSelectLocker]);

  const mergeAndFocusLockers = useCallback(
    (incoming: EasyboxLocker[], targetLat: number, targetLng: number, autoSelectNearest: boolean) => {
      if (incoming.length > 0) {
        setLiveLockers((prev) => {
          const next = [...prev];
          for (const item of incoming) {
            if (!next.some((x) => isSameSpot(x, item))) {
              next.push(item);
            }
          }
          return next;
        });
      }

      const pool = [...ROMANIA_EASYBOX_LOCKERS, ...incoming];
      if (autoSelectNearest && pool.length > 0) {
        const nearest = [...pool].sort(
          (a, b) =>
            distSq(a.lat, a.lng, targetLat, targetLng) -
            distSq(b.lat, b.lng, targetLat, targetLng)
        )[0];
        if (nearest) {
          onSelectLocker(nearest);
        }
      }
    },
    [onSelectLocker]
  );

  const handleSearchArea = async () => {
    const trimmed = query.trim();
    if (!trimmed) {
      setStatusNote('Scrie numele unui oraș, cartier sau străzi din România.');
      return;
    }

    const qNorm = normalizeRo(trimmed);
    const localMatches = allLockers.filter(
      (l) =>
        normalizeRo(l.city).includes(qNorm) ||
        normalizeRo(l.name).includes(qNorm) ||
        normalizeRo(l.address).includes(qNorm)
    );

    if (localMatches.length > 0) {
      const firstLocal = localMatches[0];
      setFocusCoords({ lat: firstLocal.lat, lng: firstLocal.lng });
      onSelectLocker(firstLocal);
      mapRef.current?.flyTo([firstLocal.lat, firstLocal.lng], 13, {
        duration: 0.7,
      });
      setShowAreaButton(true);
      setStatusNote(
        `Am găsit ${localMatches.length} ${
          localMatches.length === 1 ? 'locker Easybox' : 'lockere Easybox'
        } în ${firstLocal.city}.`
      );
    } else {
      setStatusNote(`Căutăm lockere Easybox lângă „${trimmed}”...`);
    }

    setSearching(true);
    try {
      const searchUrl =
        localMatches.length > 0
          ? `/api/easybox-search?lat=${localMatches[0].lat.toFixed(5)}&lng=${localMatches[0].lng.toFixed(5)}&radius=5500`
          : `/api/easybox-search?q=${encodeURIComponent(trimmed)}`;

      const res = await fetch(searchUrl);
      const data = (await res.json()) as {
        center?: { lat: number; lng: number; label: string } | null;
        lockers?: EasyboxLocker[];
      };

      const incoming = data.lockers ?? [];

      if (localMatches.length > 0) {
        mergeAndFocusLockers(
          incoming,
          localMatches[0].lat,
          localMatches[0].lng,
          false
        );
        if (incoming.length > 0) {
          setStatusNote(
            `${localMatches.length + incoming.length} lockere Easybox disponibile în zona ${localMatches[0].city}.`
          );
        }
      } else if (data.center) {
        setFocusCoords({ lat: data.center.lat, lng: data.center.lng });
        const zoom = incoming.length > 0 ? 13 : 12;
        mapRef.current?.flyTo([data.center.lat, data.center.lng], zoom, {
          duration: 0.7,
        });
        mergeAndFocusLockers(incoming, data.center.lat, data.center.lng, true);
        setShowAreaButton(true);

        if (incoming.length > 0) {
          setStatusNote(
            `Am găsit ${incoming.length} lockere Easybox live în zona ${trimmed}.`
          );
        } else {
          setStatusNote(
            `Hartă centrată pe ${trimmed}. Am selectat cel mai apropiat locker din rețea sau poți introduce manual unul din ${trimmed} mai jos.`
          );
        }
      } else {
        setStatusNote(
          `Nu am găsit zona „${trimmed}”. Încearcă un oraș (ex. Târgu Jiu, Brașov, Cluj) sau introdu lockerul manual.`
        );
      }
    } catch {
      if (localMatches.length === 0) {
        setStatusNote(
          'Harta live nu a răspuns momentan — alege din lista de mai jos sau introdu lockerul manual.'
        );
      }
    } finally {
      setSearching(false);
    }
  };

  const handleSearchCurrentMapView = async () => {
    const map = mapRef.current;
    if (!map) return;
    const c = map.getCenter();
    setSearching(true);
    setStatusNote('Încărcăm lockerele Easybox din această zonă...');
    try {
      const res = await fetch(
        `/api/easybox-search?lat=${c.lat.toFixed(5)}&lng=${c.lng.toFixed(5)}&radius=6500`
      );
      const data = (await res.json()) as { lockers?: EasyboxLocker[] };
      const incoming = data.lockers ?? [];
      mergeAndFocusLockers(incoming, c.lat, c.lng, false);
      setStatusNote(
        incoming.length > 0
          ? `${incoming.length} lockere Easybox încărcate în zona vizibilă.`
          : 'Nu am găsit lockere noi în exact această zonă — încearcă un zoom-out sau introdu manual.'
      );
    } catch {
      setStatusNote('Nu am putut interoga lockerele live; folosește lista sau introducerea manuală.');
    } finally {
      setSearching(false);
    }
  };

  const handleLocateMe = () => {
    if (!navigator.geolocation) {
      setStatusNote('Browserul nu suportă localizarea GPS. Caută orașul manual.');
      return;
    }

    setLocating(true);
    setStatusNote('Detectăm locația ta pentru cel mai apropiat Easybox...');

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        const { latitude, longitude } = pos.coords;
        setFocusCoords({ lat: latitude, lng: longitude });
        mapRef.current?.flyTo([latitude, longitude], 14, { duration: 0.7 });
        setShowAreaButton(true);

        try {
          const res = await fetch(
            `/api/easybox-search?lat=${latitude.toFixed(5)}&lng=${longitude.toFixed(5)}&radius=5500`
          );
          const data = (await res.json()) as { lockers?: EasyboxLocker[] };
          const incoming = data.lockers ?? [];
          mergeAndFocusLockers(incoming, latitude, longitude, true);
          setStatusNote(
            incoming.length > 0
              ? `Am selectat cel mai apropiat Easybox dintre cele ${incoming.length} găsite lângă tine.`
              : 'Am centrat harta pe locația ta și am selectat cel mai apropiat Easybox.'
          );
        } catch {
          mergeAndFocusLockers([], latitude, longitude, true);
          setStatusNote('Am centrat harta pe locația ta.');
        } finally {
          setLocating(false);
        }
      },
      () => {
        setLocating(false);
        setStatusNote(
          'Permisiunea de locație a fost refuzată. Caută orașul sau cartierul mai sus.'
        );
      },
      { enableHighAccuracy: false, timeout: 8000 }
    );
  };

  const handleSelectFromList = (locker: EasyboxLocker) => {
    onSelectLocker(locker);
    setFocusCoords({ lat: locker.lat, lng: locker.lng });
    mapRef.current?.flyTo([locker.lat, locker.lng], 14, { duration: 0.6 });
  };

  return (
    <div className="space-y-3">
      {/* Search + Geolocation Toolbar (div role=search so we never nest <form>) */}
      <div role="search" className="flex flex-col gap-2 sm:flex-row">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#737373]"
            aria-hidden="true"
          />
          <label htmlFor="eb-map-search" className="sr-only">
            Caută oraș, cartier sau stradă pentru Easybox
          </label>
          <input
            id="eb-map-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                void handleSearchArea();
              }
            }}
            placeholder="Caută oraș, cartier sau stradă (ex. Brașov, Militari, Iași)..."
            className="min-h-11 w-full border border-[#303030] bg-[#080808] pl-9 pr-3 text-sm text-[#f2f0eb]"
          />
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => void handleSearchArea()}
            disabled={searching}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 border border-[#f2f0eb] bg-[#f2f0eb] px-4 font-mono text-xs font-bold uppercase tracking-wider text-[#080808] hover:bg-transparent hover:text-[#f2f0eb] disabled:opacity-60"
          >
            {searching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Caută</span>
          </button>

          <button
            type="button"
            onClick={handleLocateMe}
            disabled={locating}
            className="inline-flex min-h-11 items-center justify-center gap-1.5 border border-[#3a3a3a] bg-[#141414] px-3.5 font-mono text-xs uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb] disabled:opacity-60"
          >
            {locating ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <LocateFixed className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Lângă mine</span>
          </button>
        </div>
      </div>

      {/* Interactive Dark Map Container */}
      <div className="cutthrd-map relative overflow-hidden border border-[#303030] bg-[#080808]">
        <div
          ref={containerRef}
          aria-label="Hartă interactivă lockere Sameday Easybox România"
          className="h-[340px] w-full sm:h-[390px]"
        />

        {showAreaButton && (
          <button
            type="button"
            onClick={() => void handleSearchCurrentMapView()}
            disabled={searching}
            className="absolute bottom-3 left-1/2 z-[450] inline-flex min-h-9 -translate-x-1/2 items-center gap-1.5 border border-[#f2f0eb] bg-[#080808]/95 px-3.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-wider text-[#f2f0eb] shadow-lg hover:bg-[#f2f0eb] hover:text-[#080808]"
          >
            {searching ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
            ) : (
              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            )}
            <span>Caută Easybox în această zonă</span>
          </button>
        )}
      </div>

      <p className="font-mono text-[11px] text-[#9ca3af]">{statusNote}</p>

      {/* Currently Selected Locker Summary */}
      <div className="flex items-start gap-3 border border-[#f2f0eb] bg-[#151515] p-3.5">
        <span className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center bg-[#f2f0eb] text-[#080808]">
          <Check className="h-3.5 w-3.5" aria-hidden="true" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-mono text-[10px] uppercase tracking-widest text-[#9ca3af]">
            Easybox selectat pentru livrare
          </p>
          <p className="font-mono text-xs font-bold uppercase text-[#f2f0eb]">
            {selectedLocker.name} — {selectedLocker.city}
          </p>
          <p className="mt-0.5 flex items-center gap-1 text-xs text-[#d1d5db]">
            <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
            <span>{selectedLocker.address}</span>
          </p>
        </div>
      </div>

      {/* Synced Compact List Below Map */}
      <fieldset>
        <legend className="mb-1.5 font-mono text-[10px] uppercase tracking-widest text-[#9ca3af]">
          Lockere din zonă ({visibleListLockers.length}) — click pentru centrare pe hartă
        </legend>
        <div className="max-h-52 space-y-1.5 overflow-y-auto pr-1">
          {visibleListLockers.map((locker) => {
            const checked =
              locker.id === selectedLocker.id || isSameSpot(locker, selectedLocker);
            return (
              <label
                key={locker.id}
                className={`flex cursor-pointer items-start gap-3 border p-2.5 transition-colors ${
                  checked
                    ? 'border-[#f2f0eb] bg-[#161616]'
                    : 'border-[#262626] bg-[#080808] hover:border-[#525252]'
                }`}
              >
                <input
                  type="radio"
                  name="easyboxLocker"
                  value={locker.id}
                  checked={checked}
                  onChange={() => handleSelectFromList(locker)}
                  className="mt-1 h-4 w-4"
                />
                <div className="text-sm">
                  <p className="font-mono text-xs font-bold uppercase text-[#f2f0eb]">
                    {locker.name} — {locker.city}
                  </p>
                  <p className="mt-0.5 flex items-center gap-1 text-xs text-[#9ca3af]">
                    <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                    {locker.address}
                  </p>
                </div>
              </label>
            );
          })}
        </div>
      </fieldset>
    </div>
  );
}
