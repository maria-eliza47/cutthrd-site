'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  Calendar,
  ExternalLink,
  Instagram,
  MapPin,
  Play,
  X,
} from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
import { getVideoPosterUrl, isVideoUrl } from '@/lib/imageUtils';
import { ModalDialog } from '@/components/ModalDialog';
import type { EventMediaItem, EventStatus } from '@/lib/types';

type FilterTab = 'ALL' | EventStatus;

export default function EventsPage() {
  const { events, settings } = useStore();
  const [filter, setFilter] = useState<FilterTab>('ALL');
  const [lightboxMedia, setLightboxMedia] = useState<{
    eventTitle: string;
    item: EventMediaItem;
  } | null>(null);

  const sortedEvents = useMemo(() => {
    const filtered =
      filter === 'ALL' ? events : events.filter((ev) => ev.status === filter);
    return [...filtered].sort((a, b) => {
      if (a.status !== b.status) {
        return a.status === 'upcoming' ? -1 : 1;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [events, filter]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 border-b border-[#262626] pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#9ca3af]">
          POP-UPS • TÂRGURI DE HAINE • LIVE DROPS
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-tight text-[#f2f0eb] sm:text-5xl">
          CUTTHRD Events
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-[#9ca3af]">
          Târguri, pop-up stores, momente backstage, clipuri și fotografii de la evenimentele unde ne întâlnim live cu piese 1-of-1.
        </p>

        {events.length > 0 && (
          <div className="mt-6 flex flex-wrap gap-2">
            {(
              [
                { id: 'ALL', label: `Toate (${events.length})` },
                {
                  id: 'upcoming',
                  label: `Urmează (${events.filter((e) => e.status === 'upcoming').length})`,
                },
                {
                  id: 'past',
                  label: `Arhivă / Trecute (${events.filter((e) => e.status === 'past').length})`,
                },
              ] as { id: FilterTab; label: string }[]
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setFilter(t.id)}
                className={`min-h-9 border px-3.5 py-1.5 font-mono text-xs uppercase tracking-widest ${
                  filter === t.id
                    ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
                    : 'border-[#2c2c2c] bg-[#101010] text-[#d1d5db] hover:border-[#737373]'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
        )}
      </div>

      {sortedEvents.length === 0 ? (
        <div className="border border-[#262626] bg-[#0c0c0c] p-8 text-center sm:p-12">
          <Calendar className="mx-auto mb-3 h-8 w-8 text-[#737373]" aria-hidden="true" />
          <h2 className="font-display text-xl font-bold uppercase text-[#f2f0eb]">
            Urmează anunțuri noi despre târguri & pop-ups
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#9ca3af]">
            Aici vor apărea toate evenimentele viitoare, pozele și clipurile de la târgurile CUTTHRD. Până atunci, urmărește noutățile și în galerie sau pe Instagram.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center gap-2 border border-[#f2f0eb] bg-[#f2f0eb] px-5 font-mono text-xs font-bold uppercase tracking-widest text-[#080808] hover:bg-transparent hover:text-[#f2f0eb]"
            >
              <Instagram className="h-4 w-4" aria-hidden="true" />
              Instagram @cutthrd
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
            <Link
              href="/gallery"
              className="inline-flex min-h-11 items-center gap-2 border border-[#333333] bg-[#111111] px-5 font-mono text-xs uppercase tracking-widest text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              Vezi Gallery
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-8">
          {sortedEvents.map((ev) => (
            <article
              key={ev.id}
              className="border border-[#262626] bg-[#0c0c0c] p-5 sm:p-7"
            >
              <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#1f1f1f] pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`border px-2.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-widest ${
                        ev.status === 'upcoming'
                          ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-300'
                          : 'border-[#333333] bg-[#141414] text-[#9ca3af]'
                      }`}
                    >
                      {ev.status === 'upcoming' ? 'URMEAZĂ' : 'ARHIVĂ / RECAP'}
                    </span>
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-[#d1d5db]">
                      <Calendar className="h-3.5 w-3.5 text-[#9ca3af]" aria-hidden="true" />
                      {ev.eventDate}
                    </span>
                    {ev.location && (
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-[#9ca3af]">
                        <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                        {ev.location}
                      </span>
                    )}
                  </div>
                  <h2 className="mt-2.5 font-display text-2xl font-extrabold uppercase tracking-tight text-[#f2f0eb] sm:text-3xl">
                    {ev.title}
                  </h2>
                </div>
              </div>

              {ev.description && (
                <p className="mt-4 max-w-3xl whitespace-pre-line text-sm leading-relaxed text-[#d1d5db]">
                  {ev.description}
                </p>
              )}

              {ev.media.length > 0 && (
                <div className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {ev.media.map((item, idx) => {
                    const isVideo =
                      item.type === 'video' || isVideoUrl(item.url);
                    return (
                      <button
                        key={`${ev.id}-media-${idx}`}
                        type="button"
                        onClick={() =>
                          setLightboxMedia({ eventTitle: ev.title, item })
                        }
                        aria-label={
                          isVideo
                            ? `Deschide videoclipul de la ${ev.title}`
                            : `Deschide fotografia de la ${ev.title}`
                        }
                        className="group relative overflow-hidden border border-[#262626] bg-[#141414] text-left"
                      >
                        {isVideo ? (
                          <>
                            {(() => {
                              const poster = getVideoPosterUrl(item.url);
                              return (
                                <video
                                  src={
                                    poster || item.url.includes('#')
                                      ? item.url
                                      : `${item.url}#t=0.001`
                                  }
                                  poster={poster}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  className="aspect-[4/5] w-full bg-[#060606] object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                                />
                              );
                            })()}
                            <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 border border-white/25 bg-black/80 px-2 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-[#f2f0eb]">
                              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
                              Video
                            </span>
                          </>
                        ) : (
                          <img
                            src={item.url}
                            alt={item.caption ?? ev.title}
                            loading="lazy"
                            className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                          />
                        )}
                      </button>
                    );
                  })}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      <ModalDialog
        open={Boolean(lightboxMedia)}
        onClose={() => setLightboxMedia(null)}
        ariaLabel={lightboxMedia?.eventTitle ?? 'Previzualizare eveniment'}
        variant="lightbox"
      >
        {lightboxMedia && (
          <div className="bg-[#0a0a0a]">
            <div className="flex items-center justify-between border-b border-[#262626] px-4 py-3">
              <span className="font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
                {lightboxMedia.eventTitle}
              </span>
              <button
                type="button"
                onClick={() => setLightboxMedia(null)}
                aria-label="Închide previzualizarea"
                className="flex h-9 w-9 items-center justify-center border border-[#333333] text-[#f2f0eb]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {lightboxMedia.item.type === 'video' ||
            isVideoUrl(lightboxMedia.item.url) ? (
              <video
                key={lightboxMedia.item.url}
                src={lightboxMedia.item.url}
                controls
                autoPlay
                playsInline
                className="max-h-[75dvh] w-full bg-[#060606] object-contain"
              />
            ) : (
              <img
                src={lightboxMedia.item.url}
                alt={lightboxMedia.item.caption ?? lightboxMedia.eventTitle}
                className="max-h-[75dvh] w-full bg-[#060606] object-contain"
              />
            )}
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
