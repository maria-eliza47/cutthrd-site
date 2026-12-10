'use client';

import React, { Suspense, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowDown,
  ArrowRight,
  ExternalLink,
  Instagram,
  MessageSquarePlus,
  Play,
  Search,
  SlidersHorizontal,
  Star,
  X,
} from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
import { getVideoPosterUrl, isVideoUrl } from '@/lib/imageUtils';
import { ProductCard } from '@/components/ProductCard';
import type { CategoryFilter } from '@/lib/types';

const QUICK_TABS: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'Toate' },
  { id: 'hoodies', label: 'Hoodies' },
  { id: 'tshirts', label: 'T-Shirts & Tops' },
  { id: 'pants', label: 'Pants & Jeans' },
  { id: 'accessories', label: 'Accessories & Caps' },
  { id: 'archive', label: 'Archive' },
];

function HomeContent() {
  const searchParams = useSearchParams();
  const {
    products,
    gallery,
    reviews,
    currentUser,
    settings,
    selectedCategory,
    setSelectedCategory,
    onlyAvailable,
    setOnlyAvailable,
    searchTerm,
    setSearchTerm,
    activeFilterCount,
    resetFilters,
    setMenuDrawerOpen,
    addReview,
    showToast,
  } = useStore();

  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [revProductId, setRevProductId] = useState('');
  const [revAuthor, setRevAuthor] = useState('');
  const [revRating, setRevRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [revComment, setRevComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const approvedReviews = useMemo(() => {
    return [...reviews]
      .filter((r) => r.approved)
      .sort(
        (a, b) =>
          new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }, [reviews]);

  const avgRating = useMemo(() => {
    if (approvedReviews.length === 0) return null;
    const sum = approvedReviews.reduce((acc, r) => acc + r.rating, 0);
    return (sum / approvedReviews.length).toFixed(1);
  }, [approvedReviews]);

  const handleHomeReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetProductId = revProductId || products[0]?.id;
    if (!targetProductId || revComment.trim().length < 5) {
      showToast('Alege produsul și scrie o recenzie de minim 5 caractere.');
      return;
    }
    const finalName = (revAuthor.trim() || currentUser?.name || '').trim();
    if (!finalName) {
      showToast('Introdu numele tău pentru a publica recenzia.');
      return;
    }

    setSubmittingReview(true);
    try {
      const created = await addReview({
        productId: targetProductId,
        authorName: finalName,
        rating: revRating,
        comment: revComment.trim(),
      });
      if (!created) return;
      setRevComment('');
      setReviewFormOpen(false);
      showToast(
        settings.requireReviewApproval
          ? 'Recenzia a fost trimisă și așteaptă aprobarea echipei CUTTHRD.'
          : 'Mulțumim! Recenzia ta a fost publicată.'
      );
    } finally {
      setSubmittingReview(false);
    }
  };

  const urlCat = searchParams.get('cat') as CategoryFilter | 'tops' | 'caps' | null;
  const urlQuery = searchParams.get('q');

  useEffect(() => {
    if (!urlCat) return;
    if (urlCat === 'tops') {
      setSelectedCategory('tshirts');
    } else if (urlCat === 'caps') {
      setSelectedCategory('accessories');
    } else if (QUICK_TABS.some((t) => t.id === urlCat)) {
      setSelectedCategory(urlCat);
    }
  }, [urlCat, setSelectedCategory]);

  useEffect(() => {
    if (urlQuery !== null) {
      setSearchTerm(urlQuery);
    }
  }, [urlQuery, setSearchTerm]);

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();

    const list = products.filter((p) => {
      if (selectedCategory === 'archive' && p.stock > 0) return false;
      if (
        selectedCategory !== 'all' &&
        selectedCategory !== 'archive' &&
        p.category !== selectedCategory
      ) {
        return false;
      }
      if (onlyAvailable && p.stock <= 0) return false;

      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.techniques.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (selectedCategory === 'all' && a.stock !== b.stock) {
        return b.stock - a.stock;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    products,
    selectedCategory,
    onlyAvailable,
    searchTerm,
  ]);

  return (
    <div>
      {/* CLEAN & COMPACT HERO */}
      <section className="bg-cutthrd-grid border-b border-[#262626]">
        <div className="mx-auto grid max-w-7xl items-center gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-12">
          {/* Copy */}
          <div className="lg:col-span-6">
            <h1 className="font-display text-3xl font-extrabold uppercase leading-[0.95] tracking-tight text-[#f2f0eb] sm:text-5xl lg:text-6xl">
              DESTROY THE BASIC.
              <span className="mt-1 block text-[#9ca3af]">REWORKED FOR IMPACT.</span>
            </h1>

            <p className="mt-4 max-w-lg text-sm leading-relaxed text-[#d1d5db] sm:text-base">
              Piese vestimentare <strong className="text-[#f2f0eb]">1 of 1</strong> realizate manual. Fără producție în serie, livrare rapidă la Easybox.
            </p>

            <div className="mt-6 flex flex-wrap gap-3">
              <a
                href="#shop"
                className="inline-flex min-h-11 items-center gap-2 border border-[#f2f0eb] bg-[#f2f0eb] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-[#080808] transition-colors hover:bg-transparent hover:text-[#f2f0eb]"
              >
                Shop Drop
                <ArrowDown className="h-4 w-4" aria-hidden="true" />
              </a>
              <Link
                href="/gallery"
                className="inline-flex min-h-11 items-center gap-2 border border-[#404040] bg-[#111111] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb] transition-colors hover:border-[#f2f0eb]"
              >
                Gallery
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/events"
                className="inline-flex min-h-11 items-center gap-2 border border-[#404040] bg-[#111111] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb] transition-colors hover:border-[#f2f0eb]"
              >
                Events
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
            </div>
          </div>

          {/* Focal Brand Emblem — Round Logo Only */}
          <div className="flex items-center justify-center py-2 lg:col-span-6 lg:py-0">
            <div className="relative flex items-center justify-center rounded-full p-2">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 rounded-full bg-[radial-gradient(circle,rgba(242,240,235,0.12)_0%,transparent_70%)] blur-xl"
              />
              <img
                src="/images/cutthrd-logo.png"
                alt="CUTTHRD® — Emblemă oficială 1 of 1"
                fetchPriority="high"
                className="relative h-56 w-56 rounded-full border border-[#262626] bg-[#080808] object-contain drop-shadow-[0_0_45px_rgba(242,240,235,0.12)] sm:h-72 sm:w-72 lg:h-80 lg:w-80"
              />
            </div>
          </div>
        </div>
      </section>

      {/* SHOP & CATALOG SECTION */}
      <section id="shop" className="mx-auto max-w-7xl px-3 py-8 sm:px-6 sm:py-12">
        {/* Controls Row: Filter drawer button + Search */}
        <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-extrabold uppercase tracking-tight text-[#f2f0eb] sm:text-3xl">
              Shop 1-of-1
            </h2>
            <button
              type="button"
              onClick={() => setMenuDrawerOpen(true)}
              className="inline-flex min-h-10 items-center gap-2 border border-[#333333] bg-[#111111] px-3.5 font-mono text-xs uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Filtre</span>
              {activeFilterCount > 0 && (
                <span className="bg-[#f2f0eb] px-1.5 py-0.5 text-[10px] font-bold text-[#080808]">
                  {activeFilterCount}
                </span>
              )}
            </button>
          </div>

          <search className="w-full sm:w-72">
            <form onSubmit={(e) => e.preventDefault()} className="relative flex items-center">
              <label htmlFor="catalog-search" className="sr-only">
                Caută produse
              </label>
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#737373]"
                aria-hidden="true"
              />
              <input
                id="catalog-search"
                name="catalog-search"
                type="search"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Caută denumire..."
                className="min-h-11 w-full border border-[#303030] bg-[#111111] pl-9 pr-3 text-sm text-[#f2f0eb] placeholder:text-[#6b7280]"
              />
            </form>
          </search>
        </div>

        {/* Single-row scrollable category pills */}
        <div
          role="tablist"
          aria-label="Filtrează după categorie"
          className="no-scrollbar mb-4 flex gap-2 overflow-x-auto pb-1"
        >
          {QUICK_TABS.map((tab) => {
            const selected = selectedCategory === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setSelectedCategory(tab.id)}
                className={`min-h-10 shrink-0 border px-3.5 py-1.5 font-mono text-xs uppercase tracking-wider transition-colors ${
                  selected
                    ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
                    : 'border-[#2a2a2a] bg-[#0f0f0f] text-[#d1d5db] hover:border-[#737373]'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Active filter chips (availability / search) */}
        {(onlyAvailable || searchTerm.trim() !== '') && (
          <div className="mb-5 flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase">
            {onlyAvailable && (
              <button
                type="button"
                onClick={() => setOnlyAvailable(false)}
                className="inline-flex items-center gap-1.5 border border-[#404040] bg-[#141414] px-2.5 py-1 text-[#f2f0eb]"
              >
                <span>Doar disponibile</span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
            <button
              type="button"
              onClick={resetFilters}
              className="px-2 py-1 text-[#9ca3af] underline hover:text-[#f2f0eb]"
            >
              Resetează tot
            </button>
          </div>
        )}

        {/* Product Grid */}
        {filteredProducts.length === 0 ? (
          <div className="border border-[#262626] bg-[#0e0e0e] px-6 py-12 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-[#f2f0eb]">
              Niciun produs găsit pentru filtrele alese.
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-4 border border-[#f2f0eb] px-4 py-2 font-mono text-xs uppercase tracking-widest text-[#f2f0eb] hover:bg-[#f2f0eb] hover:text-[#080808]"
            >
              Resetează filtrele
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
            {filteredProducts.map((product, index) => (
              <ProductCard key={product.id} product={product} priority={index < 2} />
            ))}
          </div>
        )}
      </section>

      {/* COMPACT LOOKBOOK STRIP */}
      <section className="border-t border-[#262626] bg-[#0c0c0c]">
        <div className="mx-auto max-w-7xl px-3 py-10 sm:px-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-[#f2f0eb] sm:text-2xl">
              Lookbook & Galerie
            </h2>
            <Link
              href="/gallery"
              className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-[#f2f0eb] hover:underline"
            >
              Vezi tot <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-4">
            {gallery.slice(0, 4).map((item) => {
              const isVideo = isVideoUrl(item.image);
              return (
                <Link
                  key={item.id}
                  href="/gallery"
                  className="group relative aspect-[4/5] overflow-hidden border border-[#262626] bg-[#141414]"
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
                            className="h-full w-full bg-[#060606] object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                        );
                      })()}
                      <span className="absolute right-2 top-2 inline-flex items-center gap-1 border border-white/25 bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase tracking-wider text-[#f2f0eb]">
                        <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                        Video
                      </span>
                    </>
                  ) : (
                    <img
                      src={item.image}
                      alt={item.caption}
                      loading="lazy"
                      className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <span className="absolute bottom-2 left-2 border border-white/25 bg-black/75 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#f2f0eb]">
                    {item.tag}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      {/* CLIENT REVIEWS / FEEDBACK SECTION */}
      <section id="recenzii" className="border-t border-[#262626] bg-[#080808]">
        <div className="mx-auto max-w-7xl px-3 py-10 sm:px-6">
          <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="font-mono text-[11px] uppercase tracking-[0.22em] text-[#9ca3af]">
                FEEDBACK CLIENȚI
              </p>
              <div className="mt-1 flex flex-wrap items-center gap-3">
                <h2 className="font-display text-xl font-extrabold uppercase tracking-tight text-[#f2f0eb] sm:text-2xl">
                  Recenzii
                </h2>
                {avgRating && (
                  <span className="inline-flex items-center gap-1 border border-[#333333] bg-[#121212] px-2.5 py-0.5 font-mono text-xs font-bold text-[#f2f0eb]">
                    <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    {avgRating} · {approvedReviews.length}{' '}
                    {approvedReviews.length === 1 ? 'recenzie' : 'recenzii'}
                  </span>
                )}
              </div>
            </div>

            {products.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  setRevProductId((prev) => prev || products[0]?.id || '');
                  setRevAuthor((prev) => prev || currentUser?.name || '');
                  setReviewFormOpen((prev) => !prev);
                }}
                className="inline-flex min-h-10 items-center gap-2 border border-[#f2f0eb] bg-[#111111] px-4 py-2 font-mono text-xs font-bold uppercase tracking-wider text-[#f2f0eb] transition-colors hover:bg-[#f2f0eb] hover:text-[#080808]"
              >
                <MessageSquarePlus className="h-4 w-4" aria-hidden="true" />
                <span>{reviewFormOpen ? 'Închide formularul' : 'Lasă o recenzie'}</span>
              </button>
            )}
          </div>

          {reviewFormOpen && products.length > 0 && (
            <form
              onSubmit={handleHomeReviewSubmit}
              className="mb-8 space-y-4 border border-[#2f2f2f] bg-[#0c0c0c] p-5"
            >
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="home-rev-product"
                    className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[#d1d5db]"
                  >
                    Piesa comandată <span aria-hidden="true">*</span>
                  </label>
                  <select
                    id="home-rev-product"
                    value={revProductId || products[0]?.id || ''}
                    onChange={(e) => setRevProductId(e.target.value)}
                    className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-sm text-[#f2f0eb]"
                  >
                    {products.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                        {p.stock <= 0 ? ' (Archive)' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="home-rev-author"
                    className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[#d1d5db]"
                  >
                    Numele tău <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="home-rev-author"
                    type="text"
                    required
                    value={revAuthor}
                    onChange={(e) => setRevAuthor(e.target.value)}
                    placeholder="ex. Bianca T."
                    className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
                  />
                </div>
              </div>

              <fieldset>
                <legend className="mb-1.5 font-mono text-xs uppercase tracking-wider text-[#d1d5db]">
                  Rating
                </legend>
                <div className="flex max-w-sm gap-2">
                  {([1, 2, 3, 4, 5] as const).map((starVal) => (
                    <label
                      key={starVal}
                      className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1 border font-mono text-xs transition-colors ${
                        revRating === starVal
                          ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
                          : 'border-[#303030] bg-[#080808] text-[#d1d5db]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="home-rating"
                        value={starVal}
                        checked={revRating === starVal}
                        onChange={() => setRevRating(starVal)}
                        className="sr-only"
                      />
                      <span>{starVal}</span>
                      <Star className="h-3.5 w-3.5 fill-current" aria-hidden="true" />
                    </label>
                  ))}
                </div>
              </fieldset>

              <div>
                <label
                  htmlFor="home-rev-comment"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[#d1d5db]"
                >
                  Recenzia ta <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="home-rev-comment"
                  rows={3}
                  required
                  minLength={5}
                  value={revComment}
                  onChange={(e) => setRevComment(e.target.value)}
                  placeholder="Cum ți se pare fit-ul, materialul și pictura / cusăturile?"
                  className="w-full border border-[#303030] bg-[#080808] p-3 text-[#f2f0eb]"
                />
              </div>

              <button
                type="submit"
                disabled={submittingReview}
                className="min-h-11 border border-[#f2f0eb] bg-[#f2f0eb] px-6 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-[#080808] transition-colors hover:bg-transparent hover:text-[#f2f0eb] disabled:opacity-60"
              >
                {submittingReview ? 'Se publică...' : 'Publică recenzia'}
              </button>
            </form>
          )}

          {approvedReviews.length === 0 ? (
            <div className="border border-[#262626] bg-[#0c0c0c] p-8 text-center font-mono text-xs uppercase tracking-wider text-[#9ca3af]">
              Nu există recenzii publicate încă. Fii primul client care lasă feedback!
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {approvedReviews.slice(0, 6).map((rev) => {
                const prod = products.find((p) => p.id === rev.productId);
                return (
                  <article
                    key={rev.id}
                    className="flex flex-col justify-between border border-[#262626] bg-[#0c0c0c] p-5"
                  >
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-0.5 text-[#f2f0eb]">
                          {Array.from({ length: 5 }).map((_, idx) => (
                            <Star
                              key={idx}
                              className={`h-3.5 w-3.5 ${
                                idx < rev.rating ? 'fill-current' : 'opacity-25'
                              }`}
                              aria-hidden="true"
                            />
                          ))}
                        </div>
                        <span className="font-mono text-[10px] text-[#737373]">
                          {new Date(rev.createdAt).toLocaleDateString('ro-RO')}
                        </span>
                      </div>
                      <p className="mt-3 text-sm leading-relaxed text-[#e5e7eb]">
                        „{rev.comment}”
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#1e1e1e] pt-3 font-mono text-[11px]">
                      <span className="font-bold uppercase text-[#f2f0eb]">
                        {rev.authorName}
                      </span>
                      {prod && (
                        <Link
                          href={`/product/${prod.slug}`}
                          className="truncate uppercase text-[#9ca3af] hover:text-[#f2f0eb] hover:underline"
                        >
                          {prod.title} →
                        </Link>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* SIMPLE SOCIAL STRIP */}
      <section className="border-t border-[#262626] px-3 py-8 sm:px-6">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4">
          <p className="font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
            NO FACTORY LINE • NO COPY+PASTE • URMĂREȘTE DROP-URILE PE SOCIAL MEDIA
          </p>
          <div className="flex flex-wrap gap-2.5">
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-2 border border-[#333333] bg-[#111111] px-4 font-mono text-xs uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              <Instagram className="h-4 w-4" aria-hidden="true" />
              Instagram
              <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
            </a>
            <a
              href={settings.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-2 border border-[#333333] bg-[#111111] px-4 font-mono text-xs uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              TikTok
              <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-7xl px-4 py-16 font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
          Se încarcă drop-ul CUTTHRD...
        </div>
      }
    >
      <HomeContent />
    </Suspense>
  );
}
