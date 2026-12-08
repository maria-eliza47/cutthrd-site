'use client';

import Link from 'next/link';
import { Trash2, X, ShoppingBag, ArrowRight, Box } from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
import { ModalDialog } from './ModalDialog';

export function CartDrawer() {
  const { cartOpen, setCartOpen, cartProducts, removeFromCart, settings } = useStore();

  const subtotal = cartProducts.reduce((sum, item) => sum + item.priceRon, 0);
  const qualifiesFree = subtotal >= settings.freeShippingThresholdRon;
  const shippingFee = cartProducts.length === 0 || qualifiesFree ? 0 : settings.shippingFeeRon;
  const total = subtotal + shippingFee;
  const remainingForFree = Math.max(0, settings.freeShippingThresholdRon - subtotal);

  return (
    <ModalDialog
      open={cartOpen}
      onClose={() => setCartOpen(false)}
      labelledBy="cart-drawer-title"
      variant="drawer-right"
    >
      {/* Header */}
      <div className="flex items-center justify-between border-b border-[#262626] px-5 py-4">
        <div className="flex items-center gap-2.5">
          <ShoppingBag className="h-4 w-4 text-[#f2f0eb]" aria-hidden="true" />
          <h1
            id="cart-drawer-title"
            className="font-mono text-sm font-bold uppercase tracking-widest text-[#f2f0eb]"
          >
            Coșul tău ({cartProducts.length})
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setCartOpen(false)}
          aria-label="Închide coșul"
          className="flex h-10 w-10 items-center justify-center border border-[#262626] text-[#f2f0eb] hover:border-[#f2f0eb]"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Free shipping notice */}
      {cartProducts.length > 0 && (
        <div className="border-b border-[#262626] bg-[#121212] px-5 py-2.5 font-mono text-[11px] uppercase tracking-wider text-[#d1d5db]">
          {qualifiesFree ? (
            <span className="text-[#f2f0eb]">
              ✓ Ai livrare GRATUITĂ la Easybox!
            </span>
          ) : (
            <span>
              Mai adaugă {remainingForFree} RON pentru livrare gratuită la Easybox.
            </span>
          )}
        </div>
      )}

      {/* Items */}
      <div className="flex-1 overflow-y-auto px-5 py-4">
        {cartProducts.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-12 text-center">
            <ShoppingBag className="mb-4 h-10 w-10 text-[#525252]" aria-hidden="true" />
            <p className="font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
              Coșul tău este gol.
            </p>
            <p className="mt-2 max-w-xs text-sm text-[#737373]">
              Fiecare piesă CUTTHRD este unicat (1 of 1). Dacă vezi ceva ce îți place, prinde-o înainte să devină Sold Out.
            </p>
            <button
              type="button"
              onClick={() => setCartOpen(false)}
              className="mt-6 border border-[#f2f0eb] bg-[#f2f0eb] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-[#080808] hover:bg-transparent hover:text-[#f2f0eb]"
            >
              Explorează drop-ul
            </button>
          </div>
        ) : (
          <ul className="space-y-4">
            {cartProducts.map((item) => (
              <li
                key={item.id}
                className="flex gap-3.5 border border-[#242424] bg-[#111111] p-3"
              >
                <Link
                  href={`/product/${item.slug}`}
                  onClick={() => setCartOpen(false)}
                  className="h-24 w-20 shrink-0 overflow-hidden bg-[#1a1a1a]"
                >
                  <img
                    src={item.images[0] ?? '/images/cutthrd-logo.png'}
                    alt={item.title}
                    className="h-full w-full object-cover"
                  />
                </Link>
                <div className="flex flex-1 flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <Link
                        href={`/product/${item.slug}`}
                        onClick={() => setCartOpen(false)}
                        className="text-sm font-semibold uppercase tracking-wide text-[#f2f0eb] hover:underline"
                      >
                        {item.title}
                      </Link>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.id)}
                        aria-label={`Șterge ${item.title} din coș`}
                        className="p-1 text-[#9ca3af] hover:text-[#ef4444]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                    <p className="mt-1 font-mono text-[11px] uppercase text-[#9ca3af]">
                      Mărime: {item.size} • 1 OF 1
                    </p>
                  </div>
                  <p className="font-mono text-sm font-bold text-[#f2f0eb]">
                    {item.priceRon} RON
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>

      {/* Footer */}
      {cartProducts.length > 0 && (
        <div className="border-t border-[#262626] bg-[#0a0a0a] px-5 py-4">
          <div className="space-y-2 font-mono text-xs">
            <div className="flex justify-between text-[#9ca3af]">
              <span>Subtotal</span>
              <span>{subtotal} RON</span>
            </div>
            <div className="flex items-center justify-between text-[#9ca3af]">
              <span className="inline-flex items-center gap-1.5">
                <Box className="h-3.5 w-3.5" aria-hidden="true" />
                Livrare RO (Easybox / Curier)
              </span>
              <span>
                {shippingFee === 0
                  ? 'GRATUIT'
                  : `de la ${settings.shippingFeeRon} RON`}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#262626] pt-2 text-sm font-bold text-[#f2f0eb]">
              <span>Total</span>
              <span>{total} RON</span>
            </div>
          </div>

          <Link
            href="/checkout"
            onClick={() => setCartOpen(false)}
            className="mt-4 flex min-h-12 w-full items-center justify-center gap-2 border border-[#f2f0eb] bg-[#f2f0eb] px-5 py-3 font-mono text-xs font-bold uppercase tracking-widest text-[#080808] transition-colors hover:bg-transparent hover:text-[#f2f0eb]"
          >
            Continuă spre Checkout
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
          <p className="mt-2 text-center font-mono text-[10px] uppercase tracking-wider text-[#737373]">
            Plată strict online • Easybox ({settings.shippingFeeRon} RON) & Curier la ușă ({settings.courierFeeRon} RON)
          </p>
        </div>
      )}
    </ModalDialog>
  );
}
