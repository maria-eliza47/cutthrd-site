'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { ArrowRight, Play, X } from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
import { isVideoUrl, getVideoPosterUrl } from '@/lib/imageUtils';
import { ModalDialog } from '@/components/ModalDialog';
import type { GalleryItem } from '@/lib/types';

export default function GalleryPage() {
  const { gallery } = useStore();
  const [activeTag, setActiveTag] = useState<string>('ALL');
  const [selected, setSelected] = useState<GalleryItem | null>(null);

  const tags = useMemo(() => {
    const unique = Array.from(new Set(gallery.map((g) => g.tag.toUpperCase())));
    return ['ALL', ...unique];
  }, [gallery]);

  const filtered = useMemo(() => {
    if (activeTag === 'ALL') return gallery;
    return gallery.filter((g) => g.tag.toUpperCase() === activeTag);
  }, [gallery, activeTag]);

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 border-b border-[#262626] pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#9ca3af]">
          LOOKBOOK • PROCES • ARHIVĂ VIZUALĂ
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold uppercase tracking-tight text-[#f2f0eb] sm:text-5xl">
          CUTTHRD Gallery
        </h1>
        <p className="mt-3 max-w-2xl text-sm text-[#9ca3af]">
          Ședințe foto, videoclipuri cu procesul de atelier, detalii de pictură manuală și piese 1-of-1 reworked.
        </p>

        <div className="mt-6 flex flex-wrap gap-2">
          {tags.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => setActiveTag(t)}
              className={`min-h-9 border px-3.5 py-1.5 font-mono text-xs uppercase tracking-widest ${
                activeTag === t
                  ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
                  : 'border-[#2c2c2c] bg-[#101010] text-[#d1d5db] hover:border-[#737373]'
              }`}
            >
              {t}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {filtered.map((item) => {
          const isVideo = isVideoUrl(item.image);
          return (
            <figure
              key={item.id}
              className="group overflow-hidden border border-[#262626] bg-[#0d0d0d]"
            >
              <button
                type="button"
                onClick={() => setSelected(item)}
                aria-label={
                  isVideo
                    ? `Deschide videoclipul: ${item.caption}`
                    : `Deschide imaginea: ${item.caption}`
                }
                className="relative block w-full overflow-hidden bg-[#141414]"
              >
                {isVideo ? (
                  <>
                    {(() => {
                      const poster = getVideoPosterUrl(item.image);
                      return (
                        <video
                          src={
                            poster || item.image.includes('#')
                              ? item.image
                              : `${item.image}#t=0.001`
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
                    src={item.image}
                    alt={item.caption}
                    loading="lazy"
                    className="aspect-[4/5] w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                  />
                )}
              </button>
              <figcaption className="flex items-start justify-between gap-3 border-t border-[#222222] p-4">
                <div>
                  <span className="inline-block border border-[#333333] bg-[#141414] px-2 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#d1d5db]">
                    {item.tag}
                  </span>
                  <p className="mt-2 text-sm text-[#e5e7eb]">{item.caption}</p>
                </div>
                {item.productSlug && (
                  <Link
                    href={`/product/${item.productSlug}`}
                    className="inline-flex shrink-0 items-center gap-1 border border-[#f2f0eb] px-2.5 py-1.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#f2f0eb] hover:bg-[#f2f0eb] hover:text-[#080808]"
                  >
                    Piesa <ArrowRight className="h-3 w-3" aria-hidden="true" />
                  </Link>
                )}
              </figcaption>
            </figure>
          );
        })}
      </div>

      <ModalDialog
        open={Boolean(selected)}
        onClose={() => setSelected(null)}
        ariaLabel={selected?.caption ?? 'Previzualizare galerie'}
        variant="lightbox"
      >
        {selected && (
          <div className="bg-[#0a0a0a]">
            <div className="flex items-center justify-between border-b border-[#262626] px-4 py-3">
              <span className="font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
                {selected.tag}
              </span>
              <button
                type="button"
                onClick={() => setSelected(null)}
                aria-label="Închide previzualizarea"
                className="flex h-9 w-9 items-center justify-center border border-[#333333] text-[#f2f0eb]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            {isVideoUrl(selected.image) ? (
              <video
                key={selected.id}
                src={selected.image}
                controls
                autoPlay
                playsInline
                className="max-h-[72dvh] w-full bg-[#060606] object-contain"
              />
            ) : (
              <img
                src={selected.image}
                alt={selected.caption}
                className="max-h-[72dvh] w-full bg-[#060606] object-contain"
              />
            )}
            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#262626] p-4">
              <p className="text-sm text-[#f2f0eb]">{selected.caption}</p>
              {selected.productSlug && (
                <Link
                  href={`/product/${selected.productSlug}`}
                  onClick={() => setSelected(null)}
                  className="inline-flex items-center gap-1.5 border border-[#f2f0eb] bg-[#f2f0eb] px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-[#080808]"
                >
                  Vezi piesa în shop
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>
          </div>
        )}
      </ModalDialog>
    </div>
  );
}
