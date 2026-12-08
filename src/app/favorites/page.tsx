'use client';

import Link from 'next/link';
import { Heart, ArrowRight } from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
import { ProductCard } from '@/components/ProductCard';

export default function FavoritesPage() {
  const { products, favorites } = useStore();
  const favProducts = products.filter((p) => favorites.includes(p.id));

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14">
      <div className="mb-8 border-b border-[#262626] pb-6">
        <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#9ca3af]">
          WISHLIST • SALVATE
        </p>
        <h1 className="mt-1 font-display text-3xl font-extrabold uppercase text-[#f2f0eb] sm:text-4xl">
          Piesele tale favorite ({favProducts.length})
        </h1>
      </div>

      {favProducts.length === 0 ? (
        <div className="border border-[#262626] bg-[#0c0c0c] px-6 py-16 text-center">
          <Heart className="mx-auto mb-4 h-10 w-10 text-[#525252]" aria-hidden="true" />
          <p className="font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
            Nu ai salvat încă nicio piesă la favorite.
          </p>
          <Link
            href="/#shop"
            className="mt-6 inline-flex min-h-11 items-center gap-2 border border-[#f2f0eb] bg-[#f2f0eb] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-[#080808] hover:bg-transparent hover:text-[#f2f0eb]"
          >
            Vezi Drop-ul <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 sm:gap-5 md:grid-cols-3 lg:grid-cols-4">
          {favProducts.map((product) => (
            <ProductCard key={product.id} product={product} />
          ))}
        </div>
      )}
    </div>
  );
}
