'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Box,
  CheckCircle2,
  Instagram,
  Lock,
  MapPin,
  MessageCircle,
  Phone,
  Search,
  ShoppingBag,
  Truck,
} from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
import { ROMANIA_COUNTIES, ROMANIA_EASYBOX_LOCKERS } from '@/lib/seedData';
import type { ContactMethod, DeliveryMethod, Order } from '@/lib/types';

export default function CheckoutPage() {
  const { cartProducts, currentUser, settings, placeOrder, showToast } = useStore();

  const [contactMethod, setContactMethod] = useState<ContactMethod>('instagram');
  const [customerName, setCustomerName] = useState(currentUser?.name ?? '');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [customerEmail, setCustomerEmail] = useState(currentUser?.email ?? '');
  const [customerPhone, setCustomerPhone] = useState('');

  const [deliveryMethod, setDeliveryMethod] = useState<DeliveryMethod>('easybox');

  // Easybox state
  const [selectedCity, setSelectedCity] = useState<string>('Toate');
  const [lockerSearch, setLockerSearch] = useState('');
  const [useCustomLocker, setUseCustomLocker] = useState(false);
  const [selectedLockerId, setSelectedLockerId] = useState(
    ROMANIA_EASYBOX_LOCKERS[0].id
  );
  const [customCity, setCustomCity] = useState('');
  const [customLockerName, setCustomLockerName] = useState('');
  const [customLockerAddress, setCustomLockerAddress] = useState('');

  // Doorstep courier state
  const [deliveryCounty, setDeliveryCounty] = useState('București');
  const [deliveryCity, setDeliveryCity] = useState('');
  const [deliveryAddress, setDeliveryAddress] = useState('');
  const [deliveryPostalCode, setDeliveryPostalCode] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (currentUser) {
      setCustomerName((prev) => prev || currentUser.name);
      setCustomerEmail((prev) => prev || currentUser.email);
    }
  }, [currentUser]);

  const cities = useMemo(
    () => [
      'Toate',
      ...Array.from(new Set(ROMANIA_EASYBOX_LOCKERS.map((l) => l.city))),
    ],
    []
  );

  const filteredLockers = useMemo(() => {
    const q = lockerSearch.trim().toLowerCase();
    return ROMANIA_EASYBOX_LOCKERS.filter((l) => {
      if (selectedCity !== 'Toate' && l.city !== selectedCity) return false;
      if (!q) return true;
      return (
        l.name.toLowerCase().includes(q) ||
        l.address.toLowerCase().includes(q) ||
        l.city.toLowerCase().includes(q)
      );
    });
  }, [selectedCity, lockerSearch]);

  const activeLocker = useMemo(() => {
    if (useCustomLocker) {
      return {
        city: customCity.trim(),
        name: customLockerName.trim(),
        address: customLockerAddress.trim(),
      };
    }
    const found =
      ROMANIA_EASYBOX_LOCKERS.find((l) => l.id === selectedLockerId) ??
      ROMANIA_EASYBOX_LOCKERS[0];
    return { city: found.city, name: found.name, address: found.address };
  }, [
    useCustomLocker,
    customCity,
    customLockerName,
    customLockerAddress,
    selectedLockerId,
  ]);

  const subtotal = cartProducts.reduce((s, p) => s + p.priceRon, 0);
  const qualifiesFree = subtotal >= settings.freeShippingThresholdRon;
  const baseMethodFee =
    deliveryMethod === 'courier_door'
      ? settings.courierFeeRon
      : settings.shippingFeeRon;
  const shippingFee =
    cartProducts.length === 0 || qualifiesFree ? 0 : baseMethodFee;
  const total = subtotal + shippingFee;

  const handleCheckoutSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (cartProducts.length === 0) {
      setError('Coșul este gol.');
      return;
    }

    const cleanIg = instagramHandle.trim().replace(/^@+/, '');
    if (contactMethod === 'instagram' && !cleanIg) {
      setError(
        'Introdu username-ul tău de Instagram (sau alege varianta Telefon / WhatsApp dacă nu ai Instagram).'
      );
      return;
    }

    if (
      deliveryMethod === 'easybox' &&
      useCustomLocker &&
      (!activeLocker.city || !activeLocker.name || !activeLocker.address)
    ) {
      setError('Completează orașul, numele și adresa Easybox-ului dorit.');
      return;
    }

    if (
      deliveryMethod === 'courier_door' &&
      (!deliveryCounty || !deliveryCity.trim() || !deliveryAddress.trim())
    ) {
      setError('Completează județul, localitatea și adresa completă de livrare.');
      return;
    }

    setSubmitting(true);
    try {
      const normalizedIg = cleanIg ? `@${cleanIg}` : undefined;
      const orderRes = await placeOrder({
        customerName,
        customerEmail,
        customerPhone,
        contactMethod,
        instagramHandle: normalizedIg,
        deliveryMethod,
        easyboxCity: deliveryMethod === 'easybox' ? activeLocker.city : undefined,
        easyboxName: deliveryMethod === 'easybox' ? activeLocker.name : undefined,
        easyboxAddress:
          deliveryMethod === 'easybox' ? activeLocker.address : undefined,
        deliveryCounty:
          deliveryMethod === 'courier_door' ? deliveryCounty : undefined,
        deliveryCity:
          deliveryMethod === 'courier_door' ? deliveryCity.trim() : undefined,
        deliveryAddress:
          deliveryMethod === 'courier_door' ? deliveryAddress.trim() : undefined,
        deliveryPostalCode:
          deliveryMethod === 'courier_door'
            ? deliveryPostalCode.trim()
            : undefined,
      });

      if (!orderRes.ok) {
        setError(orderRes.error);
        setSubmitting(false);
        return;
      }

      void fetch('/api/notify-order', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ order: orderRes.order }),
      }).catch(() => {});

      setConfirmedOrder(orderRes.order);
      showToast(`Piesă rezervată: ${orderRes.order.orderNumber}`);
    } catch {
      setError('A apărut o problemă de conexiune. Încearcă din nou.');
    } finally {
      setSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-14 sm:px-6">
        <div className="border border-[#f2f0eb] bg-[#0d0d0d] p-8">
          <div className="flex items-center gap-3 text-[#f2f0eb]">
            <CheckCircle2 className="h-8 w-8 shrink-0" aria-hidden="true" />
            <div>
              <p className="font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
                PIESĂ REZERVATĂ 1 OF 1 • ÎN AȘTEPTARE CONFIRMARE
              </p>
              <h1 className="font-display text-2xl font-extrabold uppercase sm:text-3xl">
                Rezervarea {confirmedOrder.orderNumber}
              </h1>
            </div>
          </div>

          <p className="mt-4 text-sm leading-relaxed text-[#d1d5db]">
            Mulțumim, <strong className="text-[#f2f0eb]">{confirmedOrder.customerName}</strong>!
            Piesele tale unicat au fost rezervate și marcate automat ca{' '}
            <span className="font-mono text-[#f2f0eb]">SOLD OUT</span> pe site.{' '}
            {confirmedOrder.contactMethod === 'instagram' && confirmedOrder.instagramHandle ? (
              <>
                Echipa CUTTHRD vă va contacta pe Instagram (
                <strong className="text-[#f2f0eb]">{confirmedOrder.instagramHandle}</strong>) de pe{' '}
                <strong className="text-[#f2f0eb]">@cutthrd</strong> pentru confirmarea finală și expediere.
              </>
            ) : (
              <>
                Echipa CUTTHRD vă va contacta pe numărul{' '}
                <strong className="text-[#f2f0eb]">{confirmedOrder.customerPhone}</strong> (WhatsApp / SMS)
                pentru confirmarea finală și expediere.
              </>
            )}
          </p>

          <div className="mt-6 space-y-3 border border-[#262626] bg-[#121212] p-4 font-mono text-xs">
            <div className="flex justify-between gap-4">
              <span className="text-[#9ca3af]">Canal confirmare</span>
              <span className="text-right text-[#f2f0eb]">
                {confirmedOrder.contactMethod === 'instagram'
                  ? 'Instagram DM (@cutthrd)'
                  : 'Telefon / WhatsApp'}
              </span>
            </div>
            {confirmedOrder.instagramHandle && (
              <div className="flex justify-between gap-4">
                <span className="text-[#9ca3af]">Instagram</span>
                <span className="text-right text-[#f2f0eb]">
                  {confirmedOrder.instagramHandle}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <span className="text-[#9ca3af]">Telefon / Curier</span>
              <span className="text-right text-[#f2f0eb]">
                {confirmedOrder.customerPhone}
              </span>
            </div>
            {confirmedOrder.userEmail && (
              <div className="flex justify-between gap-4">
                <span className="text-[#9ca3af]">Email</span>
                <span className="text-right text-[#f2f0eb]">
                  {confirmedOrder.userEmail}
                </span>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <span className="text-[#9ca3af]">
                {confirmedOrder.deliveryMethod === 'courier_door'
                  ? 'Livrare la adresă'
                  : 'Locker Easybox'}
              </span>
              <span className="text-right text-[#f2f0eb]">
                {confirmedOrder.deliveryMethod === 'courier_door'
                  ? `${confirmedOrder.deliveryAddress}, ${confirmedOrder.deliveryCity}, Jud. ${confirmedOrder.deliveryCounty}`
                  : `${confirmedOrder.easyboxName} (${confirmedOrder.easyboxCity}) — ${confirmedOrder.easyboxAddress}`}
              </span>
            </div>
            <div className="flex justify-between border-t border-[#262626] pt-2 text-sm font-bold">
              <span>Total estimat</span>
              <span>{confirmedOrder.totalRon} RON</span>
            </div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center justify-center gap-2 border border-[#f2f0eb] bg-[#f2f0eb] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-[#080808]"
            >
              <Instagram className="h-4 w-4" aria-hidden="true" />
              Vezi @cutthrd pe Instagram
            </a>
            <Link
              href="/account"
              className="inline-flex min-h-11 items-center justify-center border border-[#404040] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              Vezi în Contul Meu
            </Link>
            <Link
              href="/#shop"
              className="inline-flex min-h-11 items-center justify-center border border-[#404040] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              Înapoi la Shop
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (cartProducts.length === 0) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-20 text-center">
        <ShoppingBag className="mx-auto mb-4 h-10 w-10 text-[#525252]" aria-hidden="true" />
        <h1 className="font-display text-2xl font-extrabold uppercase text-[#f2f0eb]">
          Coșul tău este gol
        </h1>
        <p className="mt-2 text-sm text-[#9ca3af]">
          Adaugă o piesă unicat în coș înainte să mergi la checkout.
        </p>
        <Link
          href="/#shop"
          className="mt-6 inline-flex min-h-11 items-center gap-2 border border-[#f2f0eb] bg-[#f2f0eb] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-[#080808]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Vezi produsele
        </Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
      <div className="mb-8 flex flex-wrap items-end justify-between gap-3 border-b border-[#262626] pb-5">
        <div>
          <Link
            href="/#shop"
            className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-[#9ca3af] hover:text-[#f2f0eb]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Înapoi la shop
          </Link>
          <h1 className="mt-2 font-display text-3xl font-extrabold uppercase text-[#f2f0eb]">
            Rezervare & Livrare România
          </h1>
        </div>
        <span className="border border-[#333333] bg-[#111111] px-3 py-1 font-mono text-[11px] uppercase tracking-widest text-[#d1d5db]">
          LIVRARE EXCLUSIV ÎN ROMÂNIA
        </span>
      </div>

      <div className="grid gap-8 lg:grid-cols-12">
        {/* Left: Form */}
        <form onSubmit={handleCheckoutSubmit} className="space-y-8 lg:col-span-7">
          {/* Step 1: Contact for Confirmation */}
          <section className="border border-[#262626] bg-[#0c0c0c] p-6">
            <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
              1. Cum doriți să fiți contactat pentru confirmare și livrare?
            </h2>

            <fieldset className="mb-5">
              <legend className="sr-only">Alege metoda de confirmare</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                    contactMethod === 'instagram'
                      ? 'border-[#f2f0eb] bg-[#161616]'
                      : 'border-[#262626] bg-[#080808] hover:border-[#525252]'
                  }`}
                >
                  <input
                    type="radio"
                    name="contactMethod"
                    value="instagram"
                    checked={contactMethod === 'instagram'}
                    onChange={() => setContactMethod('instagram')}
                    className="mt-1 h-4 w-4"
                  />
                  <div className="flex-1">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#f2f0eb]">
                      <Instagram className="h-4 w-4" aria-hidden="true" />
                      Instagram DM
                    </span>
                    <p className="mt-1 text-xs text-[#9ca3af]">
                      Lăsați <span className="font-mono text-[#d1d5db]">@username</span>-ul de Instagram și vă contactăm de pe @cutthrd.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                    contactMethod === 'phone'
                      ? 'border-[#f2f0eb] bg-[#161616]'
                      : 'border-[#262626] bg-[#080808] hover:border-[#525252]'
                  }`}
                >
                  <input
                    type="radio"
                    name="contactMethod"
                    value="phone"
                    checked={contactMethod === 'phone'}
                    onChange={() => setContactMethod('phone')}
                    className="mt-1 h-4 w-4"
                  />
                  <div className="flex-1">
                    <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#f2f0eb]">
                      <Phone className="h-4 w-4" aria-hidden="true" />
                      Telefon / WhatsApp
                    </span>
                    <p className="mt-1 text-xs text-[#9ca3af]">
                      Nu aveți Instagram? Lăsați numărul de telefon și vă contactăm pe WhatsApp / SMS.
                    </p>
                  </div>
                </label>
              </div>
            </fieldset>

            <div className="space-y-4">
              <div>
                <label
                  htmlFor="co-name"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[#d1d5db]"
                >
                  Nume complet <span aria-hidden="true">*</span>
                </label>
                <input
                  id="co-name"
                  name="name"
                  type="text"
                  autoComplete="name"
                  enterKeyHint="next"
                  required
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder="ex. Andrei Ionescu"
                  className="min-h-12 w-full border border-[#303030] bg-[#080808] px-3.5 text-[#f2f0eb]"
                />
              </div>

              {contactMethod === 'instagram' && (
                <div>
                  <label
                    htmlFor="co-instagram"
                    className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[#d1d5db]"
                  >
                    Username Instagram (pentru confirmare) <span aria-hidden="true">*</span>
                  </label>
                  <input
                    id="co-instagram"
                    name="instagram"
                    type="text"
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    enterKeyHint="next"
                    required
                    value={instagramHandle}
                    onChange={(e) => setInstagramHandle(e.target.value)}
                    placeholder="@username_tau"
                    className="min-h-12 w-full border border-[#303030] bg-[#080808] px-3.5 text-[#f2f0eb]"
                  />
                  <p className="mt-1 text-xs text-[#9ca3af]">
                    Verifică să ai mesajele (DM) deschise sau acceptă cererea de mesaj de la{' '}
                    <strong className="text-[#f2f0eb]">@cutthrd</strong>.
                  </p>
                </div>
              )}

              <div>
                <label
                  htmlFor="co-phone"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[#d1d5db]"
                >
                  {contactMethod === 'phone'
                    ? 'Telefon WhatsApp / SMS (confirmare & curier)'
                    : 'Telefon (SMS curier / PIN Easybox)'}{' '}
                  <span aria-hidden="true">*</span>
                </label>
                <input
                  id="co-phone"
                  name="phone"
                  type="tel"
                  autoComplete="tel"
                  inputMode="tel"
                  enterKeyHint="next"
                  required
                  pattern="[0-9+\s\-]{9,16}"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder="07xx xxx xxx"
                  className="min-h-12 w-full border border-[#303030] bg-[#080808] px-3.5 text-[#f2f0eb]"
                />
              </div>

              <div>
                <label
                  htmlFor="co-email"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[#d1d5db]"
                >
                  Email (opțional)
                </label>
                <input
                  id="co-email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  spellCheck={false}
                  enterKeyHint="next"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  placeholder="nume@exemplu.ro"
                  className="min-h-12 w-full border border-[#303030] bg-[#080808] px-3.5 text-[#f2f0eb]"
                />
                <p className="mt-1 text-xs text-[#9ca3af]">
                  Opțional — util dacă vrei să urmărești rezervarea în Contul Meu.
                </p>
              </div>
            </div>
          </section>

          {/* Step 2: Delivery Method (Easybox vs Livrare la adresă) */}
          <section className="border border-[#262626] bg-[#0c0c0c] p-6">
            <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
              2. Metodă de livrare (doar România)
            </h2>

            <fieldset className="mb-5">
              <legend className="sr-only">Alege metoda de livrare în România</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label
                  className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                    deliveryMethod === 'easybox'
                      ? 'border-[#f2f0eb] bg-[#161616]'
                      : 'border-[#262626] bg-[#080808] hover:border-[#525252]'
                  }`}
                >
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value="easybox"
                    checked={deliveryMethod === 'easybox'}
                    onChange={() => setDeliveryMethod('easybox')}
                    className="mt-1 h-4 w-4"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#f2f0eb]">
                        <Box className="h-4 w-4" aria-hidden="true" />
                        Sameday Easybox
                      </span>
                      <span className="font-mono text-xs font-bold text-[#f2f0eb]">
                        {qualifiesFree ? 'GRATUIT' : `${settings.shippingFeeRon} RON`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#9ca3af]">
                      Ridicare non-stop din locker cu cod PIN / QR.
                    </p>
                  </div>
                </label>

                <label
                  className={`flex cursor-pointer items-start gap-3 border p-4 transition-colors ${
                    deliveryMethod === 'courier_door'
                      ? 'border-[#f2f0eb] bg-[#161616]'
                      : 'border-[#262626] bg-[#080808] hover:border-[#525252]'
                  }`}
                >
                  <input
                    type="radio"
                    name="deliveryMethod"
                    value="courier_door"
                    checked={deliveryMethod === 'courier_door'}
                    onChange={() => setDeliveryMethod('courier_door')}
                    className="mt-1 h-4 w-4"
                  />
                  <div className="flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs font-bold uppercase text-[#f2f0eb]">
                        <Truck className="h-4 w-4" aria-hidden="true" />
                        Livrare la adresă
                      </span>
                      <span className="font-mono text-xs font-bold text-[#f2f0eb]">
                        {qualifiesFree ? 'GRATUIT' : `${settings.courierFeeRon} RON`}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#9ca3af]">
                      Livrare direct la adresă oriunde în România.
                    </p>
                  </div>
                </label>
              </div>
            </fieldset>

            {deliveryMethod === 'easybox' ? (
              <div>
                {!useCustomLocker ? (
                  <div>
                    <div className="mb-4 grid gap-2.5 sm:grid-cols-2">
                      <div>
                        <label htmlFor="eb-city" className="sr-only">
                          Filtrează după oraș
                        </label>
                        <select
                          id="eb-city"
                          value={selectedCity}
                          onChange={(e) => setSelectedCity(e.target.value)}
                          className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 font-mono text-xs uppercase text-[#f2f0eb]"
                        >
                          {cities.map((c) => (
                            <option key={c} value={c}>
                              Oraș: {c}
                            </option>
                          ))}
                        </select>
                      </div>
                      <div className="relative">
                        <Search
                          className="pointer-events-none absolute left-3 top-3.5 h-4 w-4 text-[#737373]"
                          aria-hidden="true"
                        />
                        <label htmlFor="eb-search" className="sr-only">
                          Caută easybox după nume sau stradă
                        </label>
                        <input
                          id="eb-search"
                          type="search"
                          value={lockerSearch}
                          onChange={(e) => setLockerSearch(e.target.value)}
                          placeholder="Caută easybox sau stradă..."
                          className="min-h-11 w-full border border-[#303030] bg-[#080808] pl-9 pr-3 text-sm text-[#f2f0eb]"
                        />
                      </div>
                    </div>

                    <fieldset>
                      <legend className="sr-only">Lockere Easybox disponibile</legend>
                      <div className="max-h-60 space-y-2 overflow-y-auto pr-1">
                        {filteredLockers.map((locker) => {
                          const checked = selectedLockerId === locker.id;
                          return (
                            <label
                              key={locker.id}
                              className={`flex cursor-pointer items-start gap-3 border p-3 transition-colors ${
                                checked
                                  ? 'border-[#f2f0eb] bg-[#161616]'
                                  : 'border-[#262626] bg-[#080808] hover:border-[#525252]'
                              }`}
                            >
                              <input
                                type="radio"
                                name="easyboxLocker"
                                value={locker.id}
                                checked={checked}
                                onChange={() => setSelectedLockerId(locker.id)}
                                className="mt-1 h-4 w-4"
                              />
                              <div className="text-sm">
                                <p className="font-mono text-xs font-bold uppercase text-[#f2f0eb]">
                                  {locker.name} — {locker.city}
                                </p>
                                <p className="mt-0.5 flex items-center gap-1 text-xs text-[#9ca3af]">
                                  <MapPin className="h-3 w-3 shrink-0" aria-hidden="true" />
                                  {locker.address}
                                </p>
                              </div>
                            </label>
                          );
                        })}
                      </div>
                    </fieldset>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div>
                      <label
                        htmlFor="custom-eb-city"
                        className="mb-1 block font-mono text-xs uppercase text-[#d1d5db]"
                      >
                        Oraș / Județ <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="custom-eb-city"
                        type="text"
                        required
                        value={customCity}
                        onChange={(e) => setCustomCity(e.target.value)}
                        placeholder="ex. Brașov"
                        className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="custom-eb-name"
                        className="mb-1 block font-mono text-xs uppercase text-[#d1d5db]"
                      >
                        Denumire Easybox <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="custom-eb-name"
                        type="text"
                        required
                        value={customLockerName}
                        onChange={(e) => setCustomLockerName(e.target.value)}
                        placeholder="ex. easybox Lidl Tractorul"
                        className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="custom-eb-address"
                        className="mb-1 block font-mono text-xs uppercase text-[#d1d5db]"
                      >
                        Stradă / Repere <span aria-hidden="true">*</span>
                      </label>
                      <input
                        id="custom-eb-address"
                        type="text"
                        required
                        value={customLockerAddress}
                        onChange={(e) => setCustomLockerAddress(e.target.value)}
                        placeholder="ex. Str. 13 Decembrie nr. 98"
                        className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
                      />
                    </div>
                  </div>
                )}

                <button
                  type="button"
                  onClick={() => setUseCustomLocker((prev) => !prev)}
                  className="mt-3 font-mono text-xs uppercase tracking-wider text-[#d1d5db] underline hover:text-[#f2f0eb]"
                >
                  {useCustomLocker
                    ? '← Alege din lista de lockere populare'
                    : 'Nu găsești lockerul tău? Introdu alt Easybox manual'}
                </button>
              </div>
            ) : (
              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="door-county"
                      className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
                    >
                      Județ (România) <span aria-hidden="true">*</span>
                    </label>
                    <select
                      id="door-county"
                      name="county"
                      required
                      value={deliveryCounty}
                      onChange={(e) => setDeliveryCounty(e.target.value)}
                      className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-sm text-[#f2f0eb]"
                    >
                      {ROMANIA_COUNTIES.map((county) => (
                        <option key={county} value={county}>
                          {county}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label
                      htmlFor="door-city"
                      className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
                    >
                      Localitate / Oraș <span aria-hidden="true">*</span>
                    </label>
                    <input
                      id="door-city"
                      name="city"
                      type="text"
                      autoComplete="address-level2"
                      required
                      value={deliveryCity}
                      onChange={(e) => setDeliveryCity(e.target.value)}
                      placeholder="ex. Sector 3 / Cluj-Napoca"
                      className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="door-address"
                    className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
                  >
                    Adresă completă (stradă, nr., bloc, sc., ap.) <span aria-hidden="true">*</span>
                  </label>
                  <textarea
                    id="door-address"
                    name="street-address"
                    rows={2}
                    autoComplete="street-address"
                    required
                    value={deliveryAddress}
                    onChange={(e) => setDeliveryAddress(e.target.value)}
                    placeholder="ex. Str. Exemplului nr. 12, bl. A2, sc. 1, ap. 14"
                    className="w-full border border-[#303030] bg-[#080808] p-3 text-[#f2f0eb]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="door-postal"
                    className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
                  >
                    Cod poștal (opțional)
                  </label>
                  <input
                    id="door-postal"
                    name="postal-code"
                    type="text"
                    inputMode="numeric"
                    autoComplete="postal-code"
                    value={deliveryPostalCode}
                    onChange={(e) => setDeliveryPostalCode(e.target.value)}
                    placeholder="ex. 030167"
                    className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb] sm:max-w-xs"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Step 3: Reservation & Confirmation */}
          <section className="border border-[#262626] bg-[#0c0c0c] p-6">
            <h2 className="mb-3 inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
              <MessageCircle className="h-4 w-4" aria-hidden="true" />
              3. Rezervare piesă 1-of-1 & confirmare directă
            </h2>
            <div className="border border-[#2b2b2b] bg-[#121212] p-4 text-sm text-[#d1d5db]">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase text-[#f2f0eb]">
                <Lock className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rezervare instant pe site • Confirmare directă CUTTHRD</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-[#9ca3af]">
                În momentul în care trimiteți rezervarea, piesa unicat este blocată automat pe numele dumneavoastră (devine <strong className="text-[#f2f0eb]">SOLD OUT</strong> pe site), iar echipa CUTTHRD vă contactează pe{' '}
                {contactMethod === 'instagram'
                  ? 'Instagram DM (@cutthrd)'
                  : 'WhatsApp / SMS'}{' '}
                pentru confirmarea finală și detaliile de livrare.
              </p>
            </div>

            {error && (
              <p
                role="alert"
                className="mt-4 border border-[#ef4444]/50 bg-[#ef4444]/10 px-3 py-2 font-mono text-xs text-[#fca5a5]"
              >
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="mt-5 flex min-h-12 w-full items-center justify-center gap-2 border border-[#f2f0eb] bg-[#f2f0eb] px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-[#080808] transition-colors hover:bg-transparent hover:text-[#f2f0eb] disabled:opacity-60"
            >
              {submitting
                ? 'Se rezervă...'
                : `Rezervă ${cartProducts.length === 1 ? 'piesa' : 'piesele'} — ${total} RON`}
            </button>
          </section>
        </form>

        {/* Right: Order Summary */}
        <aside className="lg:col-span-5">
          <div className="sticky top-24 border border-[#262626] bg-[#0c0c0c] p-6">
            <h2 className="border-b border-[#262626] pb-3 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
              Rezumat comandă ({cartProducts.length} piese)
            </h2>

            <ul className="divide-y divide-[#1f1f1f]">
              {cartProducts.map((item) => (
                <li key={item.id} className="flex gap-3 py-3.5">
                  <img
                    src={item.images[0] ?? '/images/cutthrd-logo.png'}
                    alt={item.title}
                    className="h-16 w-14 shrink-0 border border-[#262626] object-cover"
                  />
                  <div className="flex flex-1 items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-semibold uppercase text-[#f2f0eb]">
                        {item.title}
                      </p>
                      <p className="font-mono text-[11px] uppercase text-[#9ca3af]">
                        {item.size} • 1 OF 1
                      </p>
                    </div>
                    <span className="font-mono text-xs font-bold text-[#f2f0eb]">
                      {item.priceRon} RON
                    </span>
                  </div>
                </li>
              ))}
            </ul>

            <div className="mt-4 space-y-2 border-t border-[#262626] pt-4 font-mono text-xs">
              <div className="flex justify-between text-[#9ca3af]">
                <span>Subtotal piese</span>
                <span>{subtotal} RON</span>
              </div>
              <div className="flex justify-between text-[#9ca3af]">
                <span>
                  {deliveryMethod === 'courier_door'
                    ? 'Livrare la adresă (România)'
                    : 'Sameday Easybox (România)'}
                </span>
                <span>{shippingFee === 0 ? 'GRATUIT' : `${shippingFee} RON`}</span>
              </div>
              <div className="flex justify-between border-t border-[#262626] pt-2 text-base font-bold text-[#f2f0eb]">
                <span>Total estimat</span>
                <span>{total} RON</span>
              </div>
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
