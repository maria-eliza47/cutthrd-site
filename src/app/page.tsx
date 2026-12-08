'use client';

import React, { Suspense, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  ArrowDown,
  ArrowRight,
  ExternalLink,
  Instagram,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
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
    settings,
    selectedCategory,
    setSelectedCategory,
    priceMin,
    setPriceMin,
    priceMax,
    setPriceMax,
    onlyAvailable,
    setOnlyAvailable,
    sortBy,
    searchTerm,
    setSearchTerm,
    maxCatalogPrice,
    activeFilterCount,
    resetFilters,
    setMenuDrawerOpen,
  } = useStore();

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
      if (p.priceRon < priceMin || p.priceRon > priceMax) return false;

      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.techniques.some((t) => t.toLowerCase().includes(q))
      );
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'price-asc') return a.priceRon - b.priceRon;
      if (sortBy === 'price-desc') return b.priceRon - a.priceRon;
      if (selectedCategory === 'all' && a.stock !== b.stock) {
        return b.stock - a.stock;
      }
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    });
  }, [
    products,
    selectedCategory,
    onlyAvailable,
    priceMin,
    priceMax,
    searchTerm,
    sortBy,
  ]);

  const hasPriceFilter = priceMin > 0 || priceMax < maxCatalogPrice;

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
            </div>
          </div>

          {/* Focal Editorial Visual */}
          <div className="grid grid-cols-12 gap-2.5 lg:col-span-6">
            <div className="col-span-12 overflow-hidden border border-[#262626] bg-[#141414] sm:col-span-7">
              <img
                src="/images/studio-red-chain-tee-1.jpg"
                alt="CUTTHRD 1 of 1 Studio Drop"
                fetchPriority="high"
                className="aspect-[16/10] w-full object-cover object-top sm:aspect-[4/5]"
              />
            </div>
            <div className="hidden flex-col gap-2.5 sm:col-span-5 sm:flex">
              <div className="overflow-hidden border border-[#262626] bg-[#080808]">
                <img
                  src="/images/cutthrd-logo-wide.jpg"
                  alt="CUTTHRD Chrome Emblem"
                  className="aspect-square w-full object-cover"
                />
              </div>
              <div className="flex-1 overflow-hidden border border-[#262626] bg-[#141414]">
                <img
                  src="/images/studio-altered-sweat-2.jpg"
                  alt="ALTERED Bleached Chain Sweatshirt — CUTTHRD"
                  className="h-full w-full object-cover object-top"
                />
              </div>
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
              <span>Filtre & Preț</span>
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

        {/* Active filter chips (price range / availability) */}
        {(hasPriceFilter || onlyAvailable || searchTerm.trim() !== '') && (
          <div className="mb-5 flex flex-wrap items-center gap-2 font-mono text-[11px] uppercase">
            {hasPriceFilter && (
              <button
                type="button"
                onClick={() => {
                  setPriceMin(0);
                  setPriceMax(maxCatalogPrice);
                }}
                className="inline-flex items-center gap-1.5 border border-[#404040] bg-[#141414] px-2.5 py-1 text-[#f2f0eb]"
              >
                <span>
                  Preț: {priceMin}–{priceMax} RON
                </span>
                <X className="h-3 w-3" aria-hidden="true" />
              </button>
            )}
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
            {gallery.slice(0, 4).map((item) => (
              <Link
                key={item.id}
                href="/gallery"
                className="group relative aspect-[4/5] overflow-hidden border border-[#262626] bg-[#141414]"
              >
                <img
                  src={item.image}
                  alt={item.caption}
                  loading="lazy"
                  className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                <span className="absolute bottom-2 left-2 border border-white/25 bg-black/75 px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-widest text-[#f2f0eb]">
                  {item.tag}
                </span>
              </Link>
            ))}
          </div>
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
              <span className="font-bold">TT</span>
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
