'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { Box, Heart, LogOut, Package, Shield, Truck, User as UserIcon } from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
import { ProductCard } from '@/components/ProductCard';
import type { OrderStatus } from '@/lib/types';

const STATUS_LABELS: Record<OrderStatus, string> = {
  pending_confirmation: 'Rezervată • În așteptare confirmare',
  paid: 'Confirmată',
  preparing: 'În pregătire atelier',
  shipped_easybox: 'Predată la curier / Easybox',
  delivered: 'Livrată',
};

export default function AccountPage() {
  const {
    currentUser,
    orders,
    products,
    favorites,
    setAuthModalOpen,
    signOut,
  } = useStore();
  const [tab, setTab] = useState<'orders' | 'favorites'>('orders');

  if (!currentUser) {
    return (
      <div className="mx-auto max-w-xl px-4 py-20 text-center">
        <UserIcon className="mx-auto mb-4 h-10 w-10 text-[#737373]" aria-hidden="true" />
        <h1 className="font-display text-3xl font-extrabold uppercase text-[#f2f0eb]">
          Contul tău CUTTHRD
        </h1>
        <p className="mt-2 text-sm text-[#9ca3af]">
          Conectează-te sau creează un cont pentru a vedea comenzile tale, statusul livrării la Easybox și piesele salvate la favorite.
        </p>
        <button
          type="button"
          onClick={() => setAuthModalOpen(true)}
          className="mt-6 min-h-12 border border-[#f2f0eb] bg-[#f2f0eb] px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-[#080808] hover:bg-transparent hover:text-[#f2f0eb]"
        >
          Login / Creează cont
        </button>
      </div>
    );
  }

  const myOrders = orders.filter(
    (o) =>
      o.userEmail.toLowerCase() === currentUser.email.toLowerCase() ||
      currentUser.role === 'admin'
  );
  const favProducts = products.filter((p) => favorites.includes(p.id));

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      {/* Header Profile Card */}
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border border-[#262626] bg-[#0c0c0c] p-6">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
            {currentUser.role === 'admin' ? 'ECHIPĂ ADMIN CUTTHRD' : 'CONT CLIENT'}
          </p>
          <h1 className="mt-1 font-display text-2xl font-extrabold uppercase text-[#f2f0eb] sm:text-3xl">
            {currentUser.name}
          </h1>
          <p className="mt-1 font-mono text-xs text-[#9ca3af]">{currentUser.email}</p>
        </div>

        <div className="flex flex-wrap gap-2.5">
          {currentUser.role === 'admin' && (
            <Link
              href="/admin"
              className="inline-flex min-h-11 items-center gap-2 border border-[#f2f0eb] bg-[#f2f0eb] px-4 py-2 font-mono text-xs font-bold uppercase tracking-widest text-[#080808]"
            >
              <Shield className="h-4 w-4" aria-hidden="true" />
              Deschide Panou Admin
            </Link>
          )}
          <button
            type="button"
            onClick={signOut}
            className="inline-flex min-h-11 items-center gap-2 border border-[#333333] bg-[#141414] px-4 py-2 font-mono text-xs uppercase tracking-widest text-[#f2f0eb] hover:border-[#f2f0eb]"
          >
            <LogOut className="h-4 w-4" aria-hidden="true" />
            Deconectare
          </button>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex gap-2 border-b border-[#262626] pb-4">
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`inline-flex min-h-10 items-center gap-2 border px-4 font-mono text-xs uppercase tracking-widest ${
            tab === 'orders'
              ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
              : 'border-[#2c2c2c] bg-[#101010] text-[#d1d5db]'
          }`}
        >
          <Package className="h-4 w-4" aria-hidden="true" />
          Comenzile mele ({myOrders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('favorites')}
          className={`inline-flex min-h-10 items-center gap-2 border px-4 font-mono text-xs uppercase tracking-widest ${
            tab === 'favorites'
              ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
              : 'border-[#2c2c2c] bg-[#101010] text-[#d1d5db]'
          }`}
        >
          <Heart className="h-4 w-4" aria-hidden="true" />
          Favorite ({favProducts.length})
        </button>
      </div>

      {tab === 'orders' ? (
        myOrders.length === 0 ? (
          <div className="border border-[#262626] bg-[#0c0c0c] p-12 text-center">
            <p className="font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
              Nu ai plasat încă nicio comandă.
            </p>
            <Link
              href="/#shop"
              className="mt-5 inline-flex min-h-10 items-center border border-[#f2f0eb] px-5 py-2 font-mono text-xs uppercase tracking-widest text-[#f2f0eb] hover:bg-[#f2f0eb] hover:text-[#080808]"
            >
              Explorează drop-ul
            </Link>
          </div>
        ) : (
          <div className="space-y-4">
            {myOrders.map((order) => (
              <article
                key={order.id}
                className="border border-[#262626] bg-[#0c0c0c] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#222222] pb-3">
                  <div>
                    <span className="font-mono text-sm font-bold text-[#f2f0eb]">
                      {order.orderNumber}
                    </span>
                    <span className="ml-3 font-mono text-xs text-[#9ca3af]">
                      {new Date(order.createdAt).toLocaleDateString('ro-RO')}
                    </span>
                  </div>
                  <span className="border border-[#f2f0eb]/50 bg-[#161616] px-2.5 py-1 font-mono text-[11px] font-semibold uppercase tracking-wider text-[#f2f0eb]">
                    {STATUS_LABELS[order.status]}
                  </span>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-12">
                  <div className="space-y-2 md:col-span-7">
                    {order.items.map((item) => (
                      <div key={item.productId} className="flex items-center gap-3">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-14 w-12 border border-[#262626] object-cover"
                        />
                        <div>
                          <p className="text-sm font-semibold uppercase text-[#f2f0eb]">
                            {item.title}
                          </p>
                          <p className="font-mono text-xs text-[#9ca3af]">
                            {item.size} • {item.priceRon} RON
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="border-t border-[#222222] pt-3 font-mono text-xs md:col-span-5 md:border-l md:border-t-0 md:pl-4 md:pt-0">
                    {order.deliveryMethod === 'courier_door' ? (
                      <>
                        <p className="flex items-center gap-1.5 text-[#f2f0eb]">
                          <Truck className="h-3.5 w-3.5" aria-hidden="true" />
                          Livrare la adresă (România)
                        </p>
                        <p className="mt-1 text-[#9ca3af]">
                          {order.deliveryAddress}, {order.deliveryCity}, Jud. {order.deliveryCounty}
                        </p>
                      </>
                    ) : (
                      <>
                        <p className="flex items-center gap-1.5 text-[#f2f0eb]">
                          <Box className="h-3.5 w-3.5" aria-hidden="true" />
                          {order.easyboxName}
                        </p>
                        <p className="mt-1 text-[#9ca3af]">
                          {order.easyboxCity}
                          {order.easyboxAddress ? `, ${order.easyboxAddress}` : ''}
                        </p>
                      </>
                    )}
                    {order.instagramHandle && (
                      <p className="mt-2 text-[#d1d5db]">
                        Confirmare IG: <strong className="text-[#f2f0eb]">{order.instagramHandle}</strong>
                      </p>
                    )}
                    <p className="mt-3 text-sm font-bold text-[#f2f0eb]">
                      Total: {order.totalRon} RON
                    </p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )
      ) : favProducts.length === 0 ? (
        <div className="border border-[#262626] bg-[#0c0c0c] p-12 text-center font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
          Nu ai piese salvate la favorite.
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {favProducts.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      )}
    </div>
  );
}
