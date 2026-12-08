'use client';

import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Check,
  Heart,
  Image as ImageIcon,
  RotateCcw,
  Shield,
  SlidersHorizontal,
  User as UserIcon,
  X,
} from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
import type { CategoryFilter, SortOption } from '@/lib/types';

const DRAWER_CATEGORIES: { id: CategoryFilter; label: string }[] = [
  { id: 'all', label: 'Toate produsele' },
  { id: 'hoodies', label: 'Hoodies' },
  { id: 'tshirts', label: 'T-Shirts & Tops' },
  { id: 'pants', label: 'Pants & Jeans' },
  { id: 'accessories', label: 'Accessories & Caps' },
  { id: 'archive', label: 'Archive (Sold Out)' },
];

const PRICE_PRESETS = [
  { label: 'Toate', min: 0, max: 9999 },
  { label: 'Sub 220 RON', min: 0, max: 220 },
  { label: '220–320 RON', min: 220, max: 320 },
  { label: 'Peste 320 RON', min: 320, max: 9999 },
];

export function MenuDrawer() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    products,
    favorites,
    currentUser,
    menuDrawerOpen,
    setMenuDrawerOpen,
    selectedCategory,
    setSelectedCategory,
    priceMin,
    setPriceMin,
    priceMax,
    setPriceMax,
    onlyAvailable,
    setOnlyAvailable,
    sortBy,
    setSortBy,
    searchTerm,
    maxCatalogPrice,
    resetFilters,
  } = useStore();

  const dialogRef = useRef<HTMLDialogElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const sheetRef = useRef<HTMLElement>(null);

  const closeDrawer = useCallback(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !dialog.open) {
      setMenuDrawerOpen(false);
      return;
    }
    if (!scroller || scroller.offsetWidth === 0) {
      dialog.close();
      setMenuDrawerOpen(false);
      return;
    }
    scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'auto' });
  }, [setMenuDrawerOpen]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    if (!dialog || !scroller) return;

    let cancelled = false;

    const runOpen = async () => {
      if (dialog.open) return;
      dialog.showModal();

      if (
        typeof CSS !== 'undefined' &&
        !CSS.supports('scroll-initial-target', 'nearest')
      ) {
        scroller.scrollTo({ left: scroller.offsetWidth, behavior: 'instant' as ScrollBehavior });
        await new Promise<void>((resolve) =>
          requestAnimationFrame(() => requestAnimationFrame(() => resolve()))
        );
      }

      if (!cancelled) {
        scroller.scrollTo({ left: 0, behavior: 'auto' });
      }
    };

    if (menuDrawerOpen) {
      void runOpen();
    } else if (dialog.open) {
      closeDrawer();
    }

    return () => {
      cancelled = true;
    };
  }, [menuDrawerOpen, closeDrawer]);

  useEffect(() => {
    const dialog = dialogRef.current;
    const scroller = scrollerRef.current;
    const sheet = sheetRef.current;
    if (!dialog || !scroller || !sheet) return;

    const visibleThreshold = 1 / Math.max(1, window.innerWidth);

    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries.at(-1);
        if (!entry) return;
        if (entry.intersectionRatio < visibleThreshold && dialog.open) {
          dialog.close();
          setMenuDrawerOpen(false);
        }
      },
      { root: dialog, threshold: [visibleThreshold, 1] }
    );
    observer.observe(sheet);

    const handleDialogClick = (event: MouseEvent) => {
      if (!sheet.contains(event.target as Node)) {
        closeDrawer();
      }
    };

    const handleCancel = (event: Event) => {
      if (event.cancelable) {
        event.preventDefault();
        closeDrawer();
      }
    };

    const handleClose = () => {
      dialog.returnValue = '';
      setMenuDrawerOpen(false);
    };

    const supportsScrollTimeline =
      typeof CSS !== 'undefined' && CSS.supports('animation-timeline: scroll()');

    const handleScrollFallback = () => {
      if (!supportsScrollTimeline && sheet.offsetWidth > 0) {
        const ratio = Math.max(
          0,
          Math.min(1, 1 - scroller.scrollLeft / sheet.offsetWidth)
        );
        dialog.style.setProperty('--drawer-backdrop', String(ratio));
      }
    };

    dialog.addEventListener('click', handleDialogClick);
    dialog.addEventListener('cancel', handleCancel);
    dialog.addEventListener('close', handleClose);
    if (!supportsScrollTimeline) {
      scroller.addEventListener('scroll', handleScrollFallback, { passive: true });
    }

    return () => {
      observer.disconnect();
      dialog.removeEventListener('click', handleDialogClick);
      dialog.removeEventListener('cancel', handleCancel);
      dialog.removeEventListener('close', handleClose);
      scroller.removeEventListener('scroll', handleScrollFallback);
    };
  }, [closeDrawer, setMenuDrawerOpen]);

  const categoryCounts = useMemo(() => {
    const counts: Record<CategoryFilter, number> = {
      all: products.length,
      hoodies: products.filter((p) => p.category === 'hoodies').length,
      tshirts: products.filter((p) => p.category === 'tshirts').length,
      pants: products.filter((p) => p.category === 'pants').length,
      accessories: products.filter((p) => p.category === 'accessories').length,
      archive: products.filter((p) => p.stock <= 0).length,
    };
    return counts;
  }, [products]);

  const matchingCount = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return products.filter((p) => {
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
        p.techniques.some((t) => t.toLowerCase().includes(q))
      );
    }).length;
  }, [products, selectedCategory, onlyAvailable, priceMin, priceMax, searchTerm]);

  const navigateToShop = () => {
    closeDrawer();
    if (pathname !== '/') {
      router.push('/#shop');
    } else {
      const el = document.getElementById('shop');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const handleSelectCategory = (cat: CategoryFilter) => {
    setSelectedCategory(cat);
    navigateToShop();
  };

  return (
    <dialog
      ref={dialogRef}
      id="cutthrd-nav-drawer"
      aria-label="Meniu și filtre CUTTHRD"
      className="cutthrd-drawer"
    >
      <div ref={scrollerRef} className="cutthrd-drawer-scroller">
        <nav
          ref={sheetRef}
          aria-label="Categorii, favorite și filtre"
          className="cutthrd-drawer-sheet"
        >
          {/* Drawer Header */}
          <div className="flex items-center justify-between border-b border-[#242424] px-5 py-4">
            <div className="flex items-center gap-2.5">
              <img
                src="/images/cutthrd-logo.png"
                alt="CUTTHRD"
                className="h-8 w-8 rounded-full border border-[#333333] object-cover"
              />
              <span className="font-display text-base font-extrabold uppercase tracking-tight text-[#f2f0eb]">
                CUTTHRD
              </span>
            </div>
            <button
              type="button"
              autoFocus
              onClick={closeDrawer}
              aria-label="Închide meniul"
              className="flex h-10 w-10 items-center justify-center border border-[#333333] bg-[#141414] text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          <div className="flex-1 space-y-6 px-5 py-5">
            {/* 1. Categories */}
            <section>
              <h2 className="mb-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#9ca3af]">
                Categorii
              </h2>
              <ul className="space-y-1">
                {DRAWER_CATEGORIES.map((cat) => {
                  const active = selectedCategory === cat.id && pathname === '/';
                  return (
                    <li key={cat.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectCategory(cat.id)}
                        className={`flex min-h-11 w-full items-center justify-between border px-3.5 text-left font-mono text-xs uppercase tracking-wider transition-colors ${
                          active
                            ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
                            : 'border-[#202020] bg-[#111111] text-[#f2f0eb] hover:border-[#525252]'
                        }`}
                      >
                        <span>{cat.label}</span>
                        <span className={active ? 'text-[#080808]/80' : 'text-[#737373]'}>
                          {categoryCounts[cat.id]}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </section>

            {/* 2. Price Range & Filters */}
            <section className="border-t border-[#222222] pt-5">
              <div className="mb-3 flex items-center justify-between">
                <h2 className="inline-flex items-center gap-1.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#9ca3af]">
                  <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Filtre & Preț</span>
                </h2>
                <span className="font-mono text-xs font-bold text-[#f2f0eb]">
                  {priceMin} – {priceMax} RON
                </span>
              </div>

              {/* Quick price presets */}
              <div className="mb-4 grid grid-cols-2 gap-1.5">
                {PRICE_PRESETS.map((preset) => {
                  const targetMax = Math.min(preset.max, maxCatalogPrice);
                  const isActive = priceMin === preset.min && priceMax === targetMax;
                  return (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => {
                        setPriceMin(preset.min);
                        setPriceMax(targetMax);
                      }}
                      className={`min-h-9 border px-2 font-mono text-[11px] uppercase tracking-wider ${
                        isActive
                          ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
                          : 'border-[#262626] bg-[#121212] text-[#d1d5db] hover:border-[#525252]'
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
              </div>

              {/* Native Range Sliders */}
              <div className="space-y-3 border border-[#222222] bg-[#101010] p-3.5">
                <div>
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase text-[#d1d5db]">
                    <label htmlFor="drawer-price-min">Preț minim</label>
                    <span className="font-bold text-[#f2f0eb]">{priceMin} RON</span>
                  </div>
                  <input
                    id="drawer-price-min"
                    type="range"
                    min={0}
                    max={maxCatalogPrice}
                    step={10}
                    value={priceMin}
                    aria-valuetext={`${priceMin} RON`}
                    style={
                      {
                        '--attr-min': 0,
                        '--attr-max': maxCatalogPrice,
                        '--control-value': priceMin,
                      } as React.CSSProperties
                    }
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPriceMin(Math.min(val, priceMax));
                    }}
                    className="cutthrd-range"
                  />
                </div>

                <div>
                  <div className="flex items-center justify-between font-mono text-[11px] uppercase text-[#d1d5db]">
                    <label htmlFor="drawer-price-max">Preț maxim</label>
                    <span className="font-bold text-[#f2f0eb]">{priceMax} RON</span>
                  </div>
                  <input
                    id="drawer-price-max"
                    type="range"
                    min={0}
                    max={maxCatalogPrice}
                    step={10}
                    value={priceMax}
                    aria-valuetext={`${priceMax} RON`}
                    style={
                      {
                        '--attr-min': 0,
                        '--attr-max': maxCatalogPrice,
                        '--control-value': priceMax,
                      } as React.CSSProperties
                    }
                    onChange={(e) => {
                      const val = Number(e.target.value);
                      setPriceMax(Math.max(val, priceMin));
                    }}
                    className="cutthrd-range"
                  />
                </div>
              </div>

              {/* Availability checkbox */}
              <label className="mt-3.5 flex min-h-11 cursor-pointer items-center gap-3 border border-[#242424] bg-[#111111] px-3.5 py-2 font-mono text-xs uppercase text-[#f2f0eb]">
                <input
                  type="checkbox"
                  checked={onlyAvailable}
                  onChange={(e) => setOnlyAvailable(e.target.checked)}
                  className="h-4 w-4"
                />
                <span>Doar piese disponibile (1/1)</span>
              </label>

              {/* Sort options */}
              <div className="mt-3.5">
                <span className="mb-1.5 block font-mono text-[11px] uppercase tracking-wider text-[#9ca3af]">
                  Sortare
                </span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: 'newest', label: 'Noi' },
                      { id: 'price-asc', label: 'Preț ↑' },
                      { id: 'price-desc', label: 'Preț ↓' },
                    ] as { id: SortOption; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setSortBy(opt.id)}
                      className={`min-h-9 border font-mono text-[11px] uppercase ${
                        sortBy === opt.id
                          ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
                          : 'border-[#262626] bg-[#121212] text-[#d1d5db]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </section>

            {/* 3. Quick Shortcuts */}
            <section className="border-t border-[#222222] pt-5">
              <h2 className="mb-2.5 font-mono text-[11px] font-bold uppercase tracking-[0.2em] text-[#9ca3af]">
                Shortcut-uri
              </h2>
              <div className="space-y-1.5">
                <Link
                  href="/favorites"
                  onClick={closeDrawer}
                  className="flex min-h-11 items-center justify-between border border-[#242424] bg-[#111111] px-3.5 font-mono text-xs uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
                >
                  <span className="inline-flex items-center gap-2">
                    <Heart className="h-4 w-4" aria-hidden="true" />
                    Favorites
                  </span>
                  <span className="bg-[#f2f0eb] px-1.5 py-0.5 text-[10px] font-bold text-[#080808]">
                    {favorites.length}
                  </span>
                </Link>

                <Link
                  href="/gallery"
                  onClick={closeDrawer}
                  className="flex min-h-11 items-center gap-2 border border-[#242424] bg-[#111111] px-3.5 font-mono text-xs uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
                >
                  <ImageIcon className="h-4 w-4" aria-hidden="true" />
                  <span>Lookbook / Gallery</span>
                </Link>

                <Link
                  href="/account"
                  onClick={closeDrawer}
                  className="flex min-h-11 items-center gap-2 border border-[#242424] bg-[#111111] px-3.5 font-mono text-xs uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
                >
                  <UserIcon className="h-4 w-4" aria-hidden="true" />
                  <span>Contul meu</span>
                </Link>

                {currentUser?.role === 'admin' && (
                  <Link
                    href="/admin"
                    onClick={closeDrawer}
                    className="flex min-h-11 items-center gap-2 border border-[#f2f0eb] bg-[#181818] px-3.5 font-mono text-xs font-bold uppercase tracking-wider text-[#f2f0eb]"
                  >
                    <Shield className="h-4 w-4" aria-hidden="true" />
                    <span>Panou Admin</span>
                  </Link>
                )}
              </div>
            </section>
          </div>

          {/* Sticky Bottom Action Bar */}
          <div className="sticky bottom-0 flex gap-2 border-t border-[#262626] bg-[#0b0b0b] p-4">
            <button
              type="button"
              onClick={resetFilters}
              aria-label="Resetează filtrele"
              className="inline-flex min-h-11 items-center justify-center gap-1.5 border border-[#333333] bg-[#141414] px-3.5 font-mono text-xs uppercase text-[#d1d5db] hover:border-[#f2f0eb]"
            >
              <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
              Reset
            </button>
            <button
              type="button"
              onClick={navigateToShop}
              className="inline-flex min-h-11 flex-1 items-center justify-center gap-1.5 border border-[#f2f0eb] bg-[#f2f0eb] px-4 font-mono text-xs font-bold uppercase tracking-widest text-[#080808]"
            >
              <Check className="h-4 w-4" aria-hidden="true" />
              Vezi produse ({matchingCount})
            </button>
          </div>
        </nav>
      </div>
    </dialog>
  );
}
