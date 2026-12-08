'use client';

import Link from 'next/link';
import { Check, Heart, Images, ShoppingBag } from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
import type { Product } from '@/lib/types';

interface ProductCardProps {
  product: Product;
  priority?: boolean;
}

export function ProductCard({ product, priority = false }: ProductCardProps) {
  const { cart, favorites, addToCart, toggleFavorite } = useStore();
  const isSoldOut = product.stock <= 0;
  const isFavorite = favorites.includes(product.id);
  const inCart = cart.includes(product.id);

  const primaryImage = product.images[0] ?? '/images/cutthrd-logo.png';
  const secondaryImage = product.images[1];

  return (
    <article className="group relative flex flex-col border border-[#242424] bg-[#0d0d0d] transition-colors hover:border-[#525252]">
      {/* Image area */}
      <div className="relative aspect-[4/5] w-full overflow-hidden bg-[#141414]">
        <Link
          href={`/product/${product.slug}`}
          className="block h-full w-full"
          aria-label={`Vezi produsul ${product.title}`}
        >
          <img
            src={primaryImage}
            alt={product.title}
            loading={priority ? undefined : 'lazy'}
            fetchPriority={priority ? 'high' : undefined}
            className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
              isSoldOut ? 'opacity-55 grayscale-[40%]' : ''
            } ${secondaryImage ? 'group-hover:opacity-0' : ''}`}
          />
          {secondaryImage && (
            <img
              src={secondaryImage}
              alt={`${product.title} — unghi alternativ`}
              loading="lazy"
              className={`absolute inset-0 h-full w-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100 ${
                isSoldOut ? 'grayscale-[40%]' : ''
              }`}
            />
          )}
        </Link>

        {/* Status badge top-left */}
        <div className="pointer-events-none absolute left-2 top-2">
          {isSoldOut ? (
            <span className="border border-[#ef4444]/60 bg-[#080808]/90 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#f87171]">
              SOLD OUT
            </span>
          ) : (
            <span className="border border-[#f2f0eb]/50 bg-[#080808]/85 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-[#f2f0eb]">
              1 OF 1
            </span>
          )}
        </div>

        {/* Favorite button top-right */}
        <button
          type="button"
          onClick={() => toggleFavorite(product.id)}
          aria-label={
            isFavorite
              ? `Elimină ${product.title} de la favorite`
              : `Salvează ${product.title} la favorite`
          }
          aria-pressed={isFavorite}
          className="absolute right-2 top-2 flex h-9 w-9 items-center justify-center border border-[#333333] bg-[#080808]/85 text-[#f2f0eb] transition-colors hover:border-[#f2f0eb]"
        >
          <Heart
            className={`h-4 w-4 ${isFavorite ? 'fill-[#f2f0eb] text-[#f2f0eb]' : ''}`}
            aria-hidden="true"
          />
        </button>

        {/* Multi-photo mini-badge bottom-right */}
        {product.images.length > 1 && (
          <span className="pointer-events-none absolute bottom-2 right-2 inline-flex items-center gap-1 border border-[#333333] bg-[#080808]/85 px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-[#f2f0eb]">
            <Images className="h-3 w-3" aria-hidden="true" />
            <span>{product.images.length} poze</span>
          </span>
        )}
      </div>

      {/* Compact Mobile-Friendly Info */}
      <div className="flex flex-1 flex-col justify-between gap-2.5 p-2.5 sm:p-3.5">
        <div>
          <Link
            href={`/product/${product.slug}`}
            className="line-clamp-2 block font-sans text-xs font-semibold uppercase leading-snug tracking-wide text-[#f2f0eb] hover:underline sm:text-sm"
          >
            {product.title}
          </Link>
          <div className="mt-1.5 flex items-baseline justify-between gap-2">
            <span className="font-mono text-xs font-bold text-[#f2f0eb] sm:text-sm">
              {product.priceRon} RON
            </span>
            <span className="truncate font-mono text-[10px] uppercase text-[#9ca3af]">
              {product.size.split(' ')[0]}
            </span>
          </div>
        </div>

        <button
          type="button"
          disabled={isSoldOut}
          onClick={() => addToCart(product.id)}
          className={`inline-flex min-h-9 w-full items-center justify-center gap-1.5 border px-2.5 py-1.5 font-mono text-[11px] font-semibold uppercase tracking-wider transition-colors sm:min-h-10 ${
            isSoldOut
              ? 'cursor-not-allowed border-[#262626] bg-[#141414] text-[#6b7280]'
              : inCart
                ? 'border-[#f2f0eb] bg-[#1a1a1a] text-[#f2f0eb]'
                : 'border-[#f2f0eb] bg-[#f2f0eb] text-[#080808] hover:bg-transparent hover:text-[#f2f0eb]'
          }`}
        >
          {isSoldOut ? (
            'SOLD OUT'
          ) : inCart ? (
            <>
              <Check className="h-3.5 w-3.5" aria-hidden="true" />
              <span>În coș</span>
            </>
          ) : (
            <>
              <ShoppingBag className="h-3.5 w-3.5" aria-hidden="true" />
              <span>+ Coș</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
