'use client';

import React, { use, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  Box,
  Check,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  ExternalLink,
  Heart,
  Instagram,
  Ruler,
  ShoppingBag,
  Star,
  Truck,
  X,
  ZoomIn,
} from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
import { ProductCard } from '@/components/ProductCard';
import { ModalDialog } from '@/components/ModalDialog';
import { CATEGORY_LABELS } from '@/lib/seedData';

export default function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);
  const {
    products,
    reviews,
    cart,
    favorites,
    currentUser,
    settings,
    addToCart,
    toggleFavorite,
    addReview,
    showToast,
  } = useStore();

  const product = products.find((p) => p.slug === slug);

  const [selectedImageIdx, setSelectedImageIdx] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  // Review form state
  const [authorName, setAuthorName] = useState(currentUser?.name ?? '');
  const [rating, setRating] = useState<1 | 2 | 3 | 4 | 5>(5);
  const [comment, setComment] = useState('');

  if (!product) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-20 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
          404 • PIESA NU A FOST GĂSITĂ
        </p>
        <h1 className="mt-2 font-display text-3xl font-bold uppercase text-[#f2f0eb]">
          Această piesă nu mai există în catalog.
        </h1>
        <Link
          href="/#shop"
          className="mt-6 inline-flex min-h-11 items-center gap-2 border border-[#f2f0eb] bg-[#f2f0eb] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-[#080808]"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Înapoi la Shop
        </Link>
      </div>
    );
  }

  const isSoldOut = product.stock <= 0;
  const inCart = cart.includes(product.id);
  const isFavorite = favorites.includes(product.id);
  const images = product.images.length > 0 ? product.images : ['/images/cutthrd-logo.png'];
  const activeImage = images[selectedImageIdx] ?? images[0];

  const productReviews = reviews.filter(
    (r) => r.productId === product.id && r.approved
  );
  const avgRating =
    productReviews.length > 0
      ? (
          productReviews.reduce((s, r) => s + r.rating, 0) / productReviews.length
        ).toFixed(1)
      : null;

  const related = products
    .filter((p) => p.id !== product.id && p.stock > 0)
    .slice(0, 4);

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalName = authorName.trim() || currentUser?.name || '';
    if (finalName.length < 2 || comment.trim().length < 5) {
      showToast('Completează numele și un mesaj de minim 5 caractere.');
      return;
    }
    const created = await addReview({
      productId: product.id,
      authorName: finalName,
      rating,
      comment,
    });
    if (!created) return;
    setComment('');
    showToast(
      settings.requireReviewApproval
        ? 'Recenzia a fost trimisă și așteaptă aprobarea echipei CUTTHRD.'
        : 'Mulțumim! Recenzia ta a fost publicată.'
    );
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-5 sm:px-6 sm:py-8">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="mb-4 flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-[#9ca3af]">
        <Link href="/" className="hover:text-[#f2f0eb]">
          Shop
        </Link>
        <span>/</span>
        <Link href={`/?cat=${product.category}#shop`} className="hover:text-[#f2f0eb]">
          {CATEGORY_LABELS[product.category]}
        </Link>
        <span>/</span>
        <span className="truncate text-[#f2f0eb]">{product.title}</span>
      </nav>

      {/* Main Product Grid */}
      <div className="grid items-start gap-8 lg:grid-cols-12">
        {/* Left: Gallery */}
        <div className="lg:col-span-5">
          <div className="mx-auto w-full max-w-[390px]">
            <div className="relative flex aspect-[4/5] max-h-[470px] w-full items-center justify-center overflow-hidden border border-[#262626] bg-[#0a0a0a]">
              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label={`Mărește imaginea: ${product.title}`}
                className="block h-full w-full cursor-zoom-in"
              >
                <img
                  src={activeImage}
                  alt={product.title}
                  fetchPriority="high"
                  className={`h-full w-full object-contain ${
                    isSoldOut ? 'opacity-65 grayscale-[35%]' : ''
                  }`}
                />
              </button>

              {images.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedImageIdx((prev) => (prev - 1 + images.length) % images.length)
                    }
                    aria-label="Imaginea anterioară"
                    className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-[#404040] bg-[#080808]/85 text-[#f2f0eb] hover:border-[#f2f0eb]"
                  >
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setSelectedImageIdx((prev) => (prev + 1) % images.length)
                    }
                    aria-label="Imaginea următoare"
                    className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-[#404040] bg-[#080808]/85 text-[#f2f0eb] hover:border-[#f2f0eb]"
                  >
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </button>
                  <span className="pointer-events-none absolute bottom-3 left-3 border border-[#404040] bg-[#080808]/85 px-2.5 py-1 font-mono text-[11px] font-bold uppercase tracking-widest text-[#f2f0eb]">
                    {selectedImageIdx + 1} / {images.length}
                  </span>
                </>
              )}

              <button
                type="button"
                onClick={() => setZoomOpen(true)}
                aria-label="Mărește imaginea"
                className="absolute bottom-3 right-3 flex h-10 items-center gap-1.5 border border-[#404040] bg-[#080808]/85 px-3 font-mono text-[11px] uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
              >
                <ZoomIn className="h-4 w-4" aria-hidden="true" />
                Zoom
              </button>

              <div className="pointer-events-none absolute left-3 top-3">
                {isSoldOut ? (
                  <span className="border border-[#ef4444]/60 bg-[#080808]/90 px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[#f87171]">
                    SOLD OUT — ARHIVĂ 1 OF 1
                  </span>
                ) : (
                  <span className="border border-[#f2f0eb]/60 bg-[#080808]/90 px-3 py-1 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
                    1 OF 1 • DISPONIBIL
                  </span>
                )}
              </div>
            </div>

            {images.length > 1 && (
              <div className="mt-3 grid grid-cols-5 gap-2">
                {images.map((img, i) => (
                  <button
                    key={`${img}-${i}`}
                    type="button"
                    onClick={() => setSelectedImageIdx(i)}
                    aria-label={`Imaginea ${i + 1}`}
                    className={`aspect-[4/5] overflow-hidden border transition-colors ${
                      selectedImageIdx === i
                        ? 'border-[#f2f0eb]'
                        : 'border-[#262626] opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={img}
                      alt={`${product.title} miniatură ${i + 1}`}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right: Info & Actions */}
        <div className="lg:col-span-7">
          <div className="border border-[#262626] bg-[#0c0c0c] p-6">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#9ca3af]">
              {CATEGORY_LABELS[product.category]} • HANDMADE BY CUTTHRD
            </p>
            <h1 className="mt-2 font-display text-3xl font-extrabold uppercase tracking-tight text-[#f2f0eb]">
              {product.title}
            </h1>

            <div className="mt-4 flex items-center justify-between border-y border-[#222222] py-3">
              <span className="font-mono text-2xl font-bold text-[#f2f0eb]">
                {product.priceRon} RON
              </span>
              {avgRating && (
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-1.5 font-mono text-xs text-[#d1d5db] hover:text-[#f2f0eb]"
                >
                  <Star className="h-4 w-4 fill-[#f2f0eb] text-[#f2f0eb]" aria-hidden="true" />
                  <span>{avgRating}</span>
                  <span className="text-[#737373]">({productReviews.length})</span>
                </a>
              )}
            </div>

            {/* Technique tags */}
            <div className="mt-4 flex flex-wrap gap-1.5">
              {product.techniques.map((tech) => (
                <span
                  key={tech}
                  className="border border-[#333333] bg-[#141414] px-2.5 py-1 font-mono text-[11px] uppercase tracking-wider text-[#d1d5db]"
                >
                  {tech}
                </span>
              ))}
            </div>

            {/* Size & Measurements */}
            <div className="mt-5 border border-[#262626] bg-[#111111] p-4">
              <div className="flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-wider text-[#f2f0eb]">
                <Ruler className="h-4 w-4" aria-hidden="true" />
                <span>Mărime & Măsurători (Piesă Unicat)</span>
              </div>
              <p className="mt-2 font-mono text-xs text-[#f2f0eb]">{product.size}</p>
              <p className="mt-1 font-mono text-xs text-[#9ca3af]">
                {product.measurements}
              </p>
            </div>

            {/* Actions */}
            <div className="mt-6 flex flex-col gap-3 sm:flex-row">
              <button
                type="button"
                disabled={isSoldOut}
                onClick={() => addToCart(product.id)}
                className={`flex min-h-12 flex-1 items-center justify-center gap-2 border px-5 py-3 font-mono text-xs font-bold uppercase tracking-widest transition-colors ${
                  isSoldOut
                    ? 'cursor-not-allowed border-[#262626] bg-[#161616] text-[#737373]'
                    : inCart
                      ? 'border-[#f2f0eb] bg-[#1a1a1a] text-[#f2f0eb]'
                      : 'border-[#f2f0eb] bg-[#f2f0eb] text-[#080808] hover:bg-transparent hover:text-[#f2f0eb]'
                }`}
              >
                {isSoldOut ? (
                  'SOLD OUT — PIESĂ VÂNDUTĂ'
                ) : inCart ? (
                  <>
                    <Check className="h-4 w-4" aria-hidden="true" />
                    ÎN COȘ (VEZI COȘUL)
                  </>
                ) : (
                  <>
                    <ShoppingBag className="h-4 w-4" aria-hidden="true" />
                    ADAUGĂ ÎN COȘ — {product.priceRon} RON
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={() => toggleFavorite(product.id)}
                aria-pressed={isFavorite}
                aria-label={
                  isFavorite ? 'Elimină de la favorite' : 'Salvează la favorite'
                }
                className="flex min-h-12 items-center justify-center gap-2 border border-[#333333] bg-[#111111] px-4 font-mono text-xs uppercase tracking-widest text-[#f2f0eb] hover:border-[#f2f0eb]"
              >
                <Heart
                  className={`h-4 w-4 ${isFavorite ? 'fill-[#f2f0eb]' : ''}`}
                  aria-hidden="true"
                />
                <span>{isFavorite ? 'Salvat' : 'Favorite'}</span>
              </button>
            </div>

            {/* Direct Instagram DM Inquiry CTA */}
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-3 flex min-h-11 w-full items-center justify-center gap-2 border border-[#333333] bg-[#111111] px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-[#f2f0eb] transition-colors hover:border-[#f2f0eb]"
            >
              <Instagram className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isSoldOut
                  ? 'Piesă vândută — Cere ceva similar pe Instagram'
                  : 'Întreabă pe Instagram @cutthrd'}
              </span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0 opacity-60" aria-hidden="true" />
            </a>

            {/* Description */}
            <div className="mt-6 border-t border-[#222222] pt-5">
              <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
                Descriere piesă
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#d1d5db]">
                {product.description}
              </p>
            </div>

            {/* Native Accordion Details */}
            <div className="mt-5 divide-y divide-[#222222] border-y border-[#222222]">
              <details className="group py-3.5" open>
                <summary className="flex cursor-pointer list-none items-center justify-between font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
                  <span>Material & Îngrijire</span>
                  <span className="text-[#9ca3af] group-open:hidden">+</span>
                  <span className="hidden text-[#9ca3af] group-open:inline">−</span>
                </summary>
                <div className="mt-2.5 space-y-1.5 text-sm text-[#9ca3af]">
                  <p>
                    <strong className="text-[#d1d5db]">Material:</strong> {product.material}
                  </p>
                  <p>
                    <strong className="text-[#d1d5db]">Îngrijire:</strong>{' '}
                    {product.careInstructions}
                  </p>
                </div>
              </details>

              <details className="group py-3.5">
                <summary className="flex cursor-pointer list-none items-center justify-between font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
                  <span>Livrare în România & Plată</span>
                  <span className="text-[#9ca3af] group-open:hidden">+</span>
                  <span className="hidden text-[#9ca3af] group-open:inline">−</span>
                </summary>
                <div className="mt-2.5 space-y-2 text-sm text-[#9ca3af]">
                  <p className="flex items-start gap-2">
                    <Box className="mt-0.5 h-4 w-4 shrink-0 text-[#f2f0eb]" aria-hidden="true" />
                    <span>
                      <strong className="text-[#f2f0eb]">Sameday Easybox:</strong>{' '}
                      {settings.shippingFeeRon} RON (livrare exclusiv în România).
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <Truck className="mt-0.5 h-4 w-4 shrink-0 text-[#f2f0eb]" aria-hidden="true" />
                    <span>
                      <strong className="text-[#f2f0eb]">Livrare la adresă:</strong>{' '}
                      {settings.courierFeeRon} RON (gratuit peste{' '}
                      {settings.freeShippingThresholdRon} RON).
                    </span>
                  </p>
                  <p className="flex items-start gap-2">
                    <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-[#f2f0eb]" aria-hidden="true" />
                    <span>
                      Rezervare instant 1-of-1 pe site • Confirmare directă CUTTHRD pe Instagram (@cutthrd) sau Telefon / WhatsApp.
                    </span>
                  </p>
                </div>
              </details>
            </div>
          </div>
        </div>
      </div>

      {/* REVIEWS SECTION */}
      <section id="reviews" className="mt-14 border-t border-[#262626] pt-10">
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#9ca3af]">
              FEEDBACK CLIENȚI
            </p>
            <h2 className="mt-1 font-display text-2xl font-extrabold uppercase text-[#f2f0eb]">
              Recenzii ({productReviews.length})
            </h2>
            <p className="mt-2 text-sm text-[#9ca3af]">
              Ai comandat o piesă CUTTHRD? Lasă-ne un review despre fit, materiale și detalii.
            </p>

            <form
              onSubmit={handleReviewSubmit}
              className="mt-5 space-y-4 border border-[#262626] bg-[#0c0c0c] p-5"
            >
              <div>
                <label
                  htmlFor="rev-author"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[#d1d5db]"
                >
                  Numele tău <span aria-hidden="true">*</span>
                </label>
                <input
                  id="rev-author"
                  name="authorName"
                  type="text"
                  autoComplete="name"
                  required
                  value={authorName}
                  onChange={(e) => setAuthorName(e.target.value)}
                  placeholder="ex. Bianca T."
                  className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
                />
              </div>

              <fieldset>
                <legend className="mb-1.5 font-mono text-xs uppercase tracking-wider text-[#d1d5db]">
                  Rating
                </legend>
                <div className="flex gap-2">
                  {([1, 2, 3, 4, 5] as const).map((starVal) => (
                    <label
                      key={starVal}
                      className={`flex min-h-10 flex-1 cursor-pointer items-center justify-center gap-1 border font-mono text-xs transition-colors ${
                        rating === starVal
                          ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
                          : 'border-[#303030] bg-[#080808] text-[#d1d5db]'
                      }`}
                    >
                      <input
                        type="radio"
                        name="rating"
                        value={starVal}
                        checked={rating === starVal}
                        onChange={() => setRating(starVal)}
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
                  htmlFor="rev-comment"
                  className="mb-1.5 block font-mono text-xs uppercase tracking-wider text-[#d1d5db]"
                >
                  Recenzia ta <span aria-hidden="true">*</span>
                </label>
                <textarea
                  id="rev-comment"
                  name="comment"
                  rows={3}
                  required
                  minLength={5}
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="Cum ți se pare materialul, pictura sau livrarea la Easybox?"
                  className="w-full border border-[#303030] bg-[#080808] p-3 text-[#f2f0eb]"
                />
              </div>

              <button
                type="submit"
                className="min-h-11 w-full border border-[#f2f0eb] bg-[#f2f0eb] font-mono text-xs font-bold uppercase tracking-widest text-[#080808] hover:bg-transparent hover:text-[#f2f0eb]"
              >
                Publică recenzia
              </button>
            </form>
          </div>

          <div className="space-y-3 lg:col-span-7">
            {productReviews.length === 0 ? (
              <div className="border border-[#262626] bg-[#0c0c0c] p-8 text-center font-mono text-xs uppercase tracking-widest text-[#737373]">
                Încă nu există recenzii pentru această piesă. Fii prima persoană care lasă una!
              </div>
            ) : (
              productReviews.map((rev) => (
                <article
                  key={rev.id}
                  className="border border-[#262626] bg-[#0c0c0c] p-5"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-xs font-bold uppercase tracking-wider text-[#f2f0eb]">
                      {rev.authorName}
                    </span>
                    <div className="flex items-center gap-0.5 text-[#f2f0eb]" aria-label={`${rev.rating} din 5 stele`}>
                      {Array.from({ length: rev.rating }).map((_, idx) => (
                        <Star
                          key={idx}
                          className="h-3.5 w-3.5 fill-[#f2f0eb]"
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                  </div>
                  <p className="mt-2.5 text-sm leading-relaxed text-[#d1d5db]">
                    {rev.comment}
                  </p>
                  <p className="mt-2 font-mono text-[10px] uppercase tracking-wider text-[#737373]">
                    {new Date(rev.createdAt).toLocaleDateString('ro-RO')}
                  </p>
                </article>
              ))
            )}
          </div>
        </div>
      </section>

      {/* RELATED PRODUCTS */}
      {related.length > 0 && (
        <section className="mt-14 border-t border-[#262626] pt-10">
          <h2 className="mb-6 font-display text-2xl font-extrabold uppercase text-[#f2f0eb]">
            Alte piese 1-of-1 disponibile
          </h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {related.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}

      {/* Zoom Lightbox */}
      <ModalDialog
        open={zoomOpen}
        onClose={() => setZoomOpen(false)}
        ariaLabel={`Imagine mărită pentru ${product.title}`}
        variant="lightbox"
      >
        <div className="relative bg-[#080808]">
          <button
            type="button"
            onClick={() => setZoomOpen(false)}
            aria-label="Închide imaginea mărită"
            className="absolute right-3 top-3 z-10 flex h-10 w-10 items-center justify-center border border-[#404040] bg-[#080808]/90 text-[#f2f0eb]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
          <img
            src={activeImage}
            alt={product.title}
            className="max-h-[86dvh] w-full object-contain"
          />
          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={() =>
                  setSelectedImageIdx((prev) => (prev - 1 + images.length) % images.length)
                }
                aria-label="Imaginea anterioară"
                className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-[#404040] bg-[#080808]/90 text-[#f2f0eb]"
              >
                <ChevronLeft className="h-5 w-5" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() =>
                  setSelectedImageIdx((prev) => (prev + 1) % images.length)
                }
                aria-label="Imaginea următoare"
                className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center border border-[#404040] bg-[#080808]/90 text-[#f2f0eb]"
              >
                <ChevronRight className="h-5 w-5" aria-hidden="true" />
              </button>
              <span className="absolute bottom-3 left-3 border border-[#404040] bg-[#080808]/90 px-2.5 py-1 font-mono text-xs text-[#f2f0eb]">
                {selectedImageIdx + 1} / {images.length}
              </span>
            </>
          )}
        </div>
      </ModalDialog>
    </div>
  );
}
