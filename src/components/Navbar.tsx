'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Heart,
  Menu,
  Search,
  Shield,
  ShoppingBag,
  User as UserIcon,
} from 'lucide-react';
import { useStore } from '@/lib/StoreContext';

export function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const {
    cart,
    favorites,
    currentUser,
    settings,
    setCartOpen,
    setAuthModalOpen,
    menuDrawerOpen,
    setMenuDrawerOpen,
    searchTerm,
    setSearchTerm,
    activeFilterCount,
  } = useStore();
  const [searchOpen, setSearchOpen] = useState(false);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSearchOpen(false);
    if (pathname !== '/') {
      const q = searchTerm.trim();
      router.push(q ? `/?q=${encodeURIComponent(q)}#shop` : '/#shop');
    } else {
      const el = document.getElementById('shop');
      if (el) el.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <header className="sticky top-0 z-40 border-b border-[#262626] bg-[#080808]/95 backdrop-blur-md">
      {/* Announcement Marquee */}
      <div className="overflow-hidden border-b border-[#1e1e1e] bg-[#f2f0eb] py-1 text-[#080808]">
        <div className="animate-cutthrd-marquee font-mono text-[10px] font-bold uppercase tracking-[0.2em] sm:text-[11px]">
          <span className="px-6">{settings.announcementText}</span>
          <span className="px-6" aria-hidden="true">
            {settings.announcementText}
          </span>
        </div>
      </div>

      {/* Main Nav Bar */}
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-2 px-3 sm:h-16 sm:px-6">
        {/* Left: Always-visible 3-line menu button + Brand */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          <button
            type="button"
            onClick={() => setMenuDrawerOpen(true)}
            aria-label="Deschide meniul și filtrele"
            aria-controls="cutthrd-nav-drawer"
            aria-expanded={menuDrawerOpen}
            className="relative flex h-10 w-10 shrink-0 items-center justify-center border border-[#303030] bg-[#111111] text-[#f2f0eb] transition-colors hover:border-[#f2f0eb]"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
            {activeFilterCount > 0 && (
              <span
                aria-label={`${activeFilterCount} filtre active`}
                className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full bg-[#f2f0eb]"
              />
            )}
          </button>

          <Link href="/" className="flex items-center gap-2">
            <img
              src="/images/cutthrd-logo.png"
              alt="CUTTHRD logo"
              className="h-8 w-8 rounded-full border border-[#333333] object-cover sm:h-9 sm:w-9"
            />
            <div className="leading-none">
              <span className="block font-display text-base font-extrabold tracking-tight text-[#f2f0eb] sm:text-lg">
                CUTTHRD
              </span>
              <span className="hidden font-mono text-[9px] uppercase tracking-[0.22em] text-[#9ca3af] sm:block">
                EST. 2026 • 1 OF 1
              </span>
            </div>
          </Link>
        </div>

        {/* Right: Compact Actions */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          {currentUser?.role === 'admin' && (
            <Link
              href="/admin"
              className="hidden items-center gap-1.5 border border-[#f2f0eb] bg-[#161616] px-2.5 py-1.5 font-mono text-[11px] font-bold uppercase tracking-widest text-[#f2f0eb] hover:bg-[#f2f0eb] hover:text-[#080808] sm:inline-flex"
            >
              <Shield className="h-3.5 w-3.5" aria-hidden="true" />
              ADMIN
            </Link>
          )}

          <button
            type="button"
            onClick={() => setSearchOpen((prev) => !prev)}
            aria-expanded={searchOpen}
            aria-label="Caută produse"
            className="flex h-10 w-10 items-center justify-center border border-[#262626] text-[#f2f0eb] hover:border-[#f2f0eb]"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>

          <Link
            href="/favorites"
            aria-label={`Favorite (${favorites.length})`}
            className="relative flex h-10 w-10 items-center justify-center border border-[#262626] text-[#f2f0eb] hover:border-[#f2f0eb]"
          >
            <Heart className="h-4 w-4" aria-hidden="true" />
            {favorites.length > 0 && (
              <span className="absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center bg-[#f2f0eb] px-1 font-mono text-[10px] font-bold text-[#080808]">
                {favorites.length}
              </span>
            )}
          </Link>

          {currentUser ? (
            <Link
              href="/account"
              aria-label={`Contul meu (${currentUser.name})`}
              className="flex h-10 items-center gap-1.5 border border-[#262626] px-2.5 text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              <UserIcon className="h-4 w-4" aria-hidden="true" />
              <span className="hidden max-w-20 truncate font-mono text-[11px] uppercase md:inline">
                {currentUser.name.split(' ')[0]}
              </span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => setAuthModalOpen(true)}
              aria-label="Conectare sau înregistrare"
              className="flex h-10 items-center gap-1.5 border border-[#262626] px-2.5 font-mono text-[11px] uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              <UserIcon className="h-4 w-4" aria-hidden="true" />
              <span className="hidden sm:inline">Login</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setCartOpen(true)}
            aria-label={`Deschide coșul (${cart.length} produse)`}
            className="relative flex h-10 items-center gap-1.5 border border-[#f2f0eb] bg-[#f2f0eb] px-2.5 font-mono text-xs font-bold uppercase text-[#080808] hover:bg-transparent hover:text-[#f2f0eb] sm:px-3"
          >
            <ShoppingBag className="h-4 w-4" aria-hidden="true" />
            <span>{cart.length}</span>
          </button>
        </div>
      </div>

      {/* Expandable Search Bar */}
      {searchOpen && (
        <div className="border-t border-[#262626] bg-[#0b0b0b] px-3 py-3 sm:px-6">
          <search className="mx-auto max-w-3xl">
            <form onSubmit={handleSearchSubmit} className="flex gap-2">
              <label htmlFor="navbar-search-input" className="sr-only">
                Caută piese CUTTHRD
              </label>
              <input
                id="navbar-search-input"
                name="q"
                type="search"
                autoCorrect="off"
                autoCapitalize="none"
                spellCheck={false}
                enterKeyHint="search"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Caută (ex: butterfly, brat, hoodie, cap)..."
                className="min-h-11 flex-1 border border-[#333333] bg-[#080808] px-3.5 text-sm text-[#f2f0eb] placeholder:text-[#6b7280]"
              />
              <button
                type="submit"
                className="min-h-11 border border-[#f2f0eb] bg-[#f2f0eb] px-4 font-mono text-xs font-bold uppercase tracking-widest text-[#080808] hover:bg-transparent hover:text-[#f2f0eb] sm:px-5"
              >
                Caută
              </button>
            </form>
          </search>
        </div>
      )}
    </header>
  );
}
