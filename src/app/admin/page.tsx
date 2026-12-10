'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  ArrowRight,
  Calendar,
  Check,
  Copy,
  Edit3,
  Eye,
  EyeOff,
  Film,
  ImagePlus,
  Images,
  Instagram,
  MapPin,
  MessageCircle,
  Package,
  Phone,
  Play,
  Plus,
  RotateCcw,
  Settings as SettingsIcon,
  ShieldCheck,
  Star,
  Trash2,
  UserPlus,
  X,
} from 'lucide-react';
import { useStore } from '@/lib/StoreContext';
import { getVideoPosterUrl, isVideoUrl, slugify } from '@/lib/imageUtils';
import {
  CATEGORY_LABELS,
  TECHNIQUE_SUGGESTIONS,
} from '@/lib/seedData';
import { ModalDialog } from '@/components/ModalDialog';
import type {
  BrandEvent,
  Category,
  EventMediaItem,
  EventStatus,
  Order,
  OrderStatus,
  Product,
} from '@/lib/types';

const TECHNIQUE_PREFS_KEY = 'cutthrd_technique_prefs_v1';

interface TechniquePrefs {
  presets: string[];
  hidden: string[];
}

type AdminTab =
  | 'products'
  | 'orders'
  | 'gallery'
  | 'events'
  | 'reviews'
  | 'settings';

const EMPTY_FORM = {
  title: '',
  priceRon: '250',
  category: 'tshirts' as Category,
  size: 'M',
  measurements: '',
  material: '100% bumbac upcycled, vopsea textilă rezistentă',
  careInstructions: 'Spălare manuală la max 30°C pe dos.',
  description: '',
  techniques: ['1 of 1'] as string[],
  images: [] as string[],
  stock: 1,
};

export default function AdminPage() {
  const {
    hydrated,
    currentUser,
    supabaseStatus,
    eventsTableReady,
    adminUsers,
    products,
    orders,
    gallery,
    events,
    reviews,
    settings,
    uploadImage,
    uploadMedia,
    addProduct,
    updateProduct,
    deleteProduct,
    toggleProductStock,
    updateOrderStatus,
    deleteOrder,
    addGalleryItem,
    deleteGalleryItem,
    addEvent,
    updateEvent,
    deleteEvent,
    toggleReviewApproval,
    deleteReview,
    updateSettings,
    addAdminUser,
    removeAdminUser,
    resetDemoData,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<AdminTab>('products');
  const [prodSearch, setProdSearch] = useState('');

  // Product modal state
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingProductId, setEditingProductId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [savingProduct, setSavingProduct] = useState(false);

  // Editable technique chips state
  const [techPrefs, setTechPrefs] = useState<TechniquePrefs>({
    presets: [...TECHNIQUE_SUGGESTIONS],
    hidden: [],
  });
  const [customTechInput, setCustomTechInput] = useState('');
  const [manageTechMode, setManageTechMode] = useState(false);
  const [renamingTech, setRenamingTech] = useState<string | null>(null);
  const [renameTechValue, setRenameTechValue] = useState('');

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(TECHNIQUE_PREFS_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<TechniquePrefs>;
      if (Array.isArray(parsed.presets)) {
        setTechPrefs({
          presets: parsed.presets.filter((x): x is string => typeof x === 'string' && x.trim().length > 0),
          hidden: Array.isArray(parsed.hidden)
            ? parsed.hidden.filter((x): x is string => typeof x === 'string')
            : [],
        });
      }
    } catch {
      // Ignore malformed localStorage
    }
  }, []);

  // Gallery upload state
  const [galImage, setGalImage] = useState('');
  const [galCaption, setGalCaption] = useState('');
  const [galTag, setGalTag] = useState('LOOKBOOK');
  const [galProductSlug, setGalProductSlug] = useState('');
  const [uploadingGal, setUploadingGal] = useState(false);

  // Events form state
  const [editingEventId, setEditingEventId] = useState<string | null>(null);
  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState('');
  const [evLocation, setEvLocation] = useState('');
  const [evStatus, setEvStatus] = useState<EventStatus>('upcoming');
  const [evDescription, setEvDescription] = useState('');
  const [evMedia, setEvMedia] = useState<EventMediaItem[]>([]);
  const [uploadingEvMedia, setUploadingEvMedia] = useState(false);
  const [savingEvent, setSavingEvent] = useState(false);

  // Settings & Admin team state
  const [settingsDraft, setSettingsDraft] = useState(settings);
  useEffect(() => {
    setSettingsDraft(settings);
  }, [settings]);
  const [newAdminName, setNewAdminName] = useState('');
  const [newAdminEmail, setNewAdminEmail] = useState('');
  const [adminTeamError, setAdminTeamError] = useState<string | null>(null);

  const isAdmin = currentUser?.role === 'admin';

  const stats = useMemo(() => {
    const available = products.filter((p) => p.stock > 0).length;
    const sold = products.filter((p) => p.stock <= 0).length;
    const revenue = orders.reduce((s, o) => s + o.totalRon, 0);
    return { available, sold, ordersCount: orders.length, revenue };
  }, [products, orders]);

  const filteredProducts = useMemo(() => {
    const q = prodSearch.trim().toLowerCase();
    if (!q) return products;
    return products.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
    );
  }, [products, prodSearch]);

  const availableTechniques = useMemo(() => {
    const result: string[] = [];
    const seen = new Set<string>();
    const hiddenSet = new Set(techPrefs.hidden.map((h) => h.toLowerCase()));

    for (const preset of techPrefs.presets) {
      const clean = preset.trim();
      const key = clean.toLowerCase();
      if (!clean || seen.has(key) || hiddenSet.has(key)) continue;
      seen.add(key);
      result.push(clean);
    }

    for (const prod of products) {
      for (const tech of prod.techniques) {
        const clean = tech.trim();
        const key = clean.toLowerCase();
        if (!clean || seen.has(key) || hiddenSet.has(key)) continue;
        seen.add(key);
        result.push(clean);
      }
    }

    for (const tech of form.techniques) {
      const clean = tech.trim();
      const key = clean.toLowerCase();
      if (!clean || seen.has(key) || hiddenSet.has(key)) continue;
      seen.add(key);
      result.push(clean);
    }

    return result;
  }, [techPrefs, products, form.techniques]);

  const statusBadge =
    supabaseStatus === 'connected' ? (
      <span className="inline-flex items-center gap-1.5 border border-emerald-500/40 bg-emerald-950/30 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-emerald-300">
        ● SUPABASE LIVE
      </span>
    ) : supabaseStatus === 'needs_sql' ? (
      <span className="inline-flex items-center gap-1.5 border border-amber-500/40 bg-amber-950/30 px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-wider text-amber-300">
        ● RULEAZĂ schema.sql ÎN SUPABASE
      </span>
    ) : (
      <span className="inline-flex items-center gap-1.5 border border-[#404040] bg-[#161616] px-2.5 py-1 font-mono text-[10px] uppercase tracking-wider text-[#9ca3af]">
        MOD DEMO LOCAL
      </span>
    );

  if (!hydrated) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-[#737373]">
          Se încarcă...
        </p>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <p className="font-mono text-xs uppercase tracking-widest text-[#737373]">
          404
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold uppercase text-[#f2f0eb]">
          Pagină inexistentă
        </h1>
        <p className="mt-2 text-sm text-[#9ca3af]">
          Pagina pe care o cauți nu există sau a fost mutată.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-12 items-center justify-center border border-[#f2f0eb] bg-[#f2f0eb] px-6 py-3 font-mono text-xs font-bold uppercase tracking-widest text-[#080808] hover:bg-transparent hover:text-[#f2f0eb]"
        >
          Înapoi la magazin
        </Link>
      </div>
    );
  }

  const openNewProductModal = () => {
    setEditingProductId(null);
    setForm(EMPTY_FORM);
    setCustomTechInput('');
    setManageTechMode(false);
    setRenamingTech(null);
    setRenameTechValue('');
    setProductModalOpen(true);
  };

  const openEditProductModal = (p: Product) => {
    setEditingProductId(p.id);
    setForm({
      title: p.title,
      priceRon: String(p.priceRon),
      category: p.category,
      size: p.size,
      measurements: p.measurements,
      material: p.material,
      careInstructions: p.careInstructions,
      description: p.description,
      techniques: p.techniques,
      images: p.images,
      stock: p.stock,
    });
    setCustomTechInput('');
    setManageTechMode(false);
    setRenamingTech(null);
    setRenameTechValue('');
    setProductModalOpen(true);
  };

  const handleProductPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files ?? []);
    if (files.length === 0) return;
    setUploadingPhotos(true);
    try {
      const uploadedUrls = await Promise.all(
        files.map((file) => uploadImage(file, 'products'))
      );
      setForm((prev) => ({
        ...prev,
        images: [...prev.images, ...uploadedUrls],
      }));
      showToast(
        supabaseStatus === 'connected'
          ? 'Pozele au fost încărcate în Supabase Storage!'
          : 'Pozele au fost pregătite.'
      );
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Eroare la încărcarea imaginii.'
      );
    } finally {
      setUploadingPhotos(false);
      e.target.value = '';
    }
  };

  const persistTechPrefs = (next: TechniquePrefs) => {
    setTechPrefs(next);
    try {
      window.localStorage.setItem(TECHNIQUE_PREFS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  };

  const toggleTechnique = (tech: string) => {
    const key = tech.toLowerCase();
    setForm((prev) => ({
      ...prev,
      techniques: prev.techniques.some((t) => t.toLowerCase() === key)
        ? prev.techniques.filter((t) => t.toLowerCase() !== key)
        : [...prev.techniques, tech],
    }));
  };

  const handleAddCustomTechnique = () => {
    const clean = customTechInput.trim();
    if (!clean) return;
    const key = clean.toLowerCase();

    const alreadyInPresets = techPrefs.presets.some(
      (p) => p.toLowerCase() === key
    );
    const nextPresets = alreadyInPresets
      ? techPrefs.presets
      : [...techPrefs.presets, clean];
    const nextHidden = techPrefs.hidden.filter((h) => h.toLowerCase() !== key);

    persistTechPrefs({ presets: nextPresets, hidden: nextHidden });

    setForm((prev) => ({
      ...prev,
      techniques: prev.techniques.some((t) => t.toLowerCase() === key)
        ? prev.techniques
        : [...prev.techniques, clean],
    }));
    setCustomTechInput('');
  };

  const handleRenameTechnique = (oldTech: string, nextRaw: string) => {
    const nextClean = nextRaw.trim();
    setRenamingTech(null);
    setRenameTechValue('');
    if (!nextClean || nextClean === oldTech) return;

    const oldKey = oldTech.toLowerCase();
    const nextKey = nextClean.toLowerCase();

    const baseList = availableTechniques.map((t) =>
      t.toLowerCase() === oldKey ? nextClean : t
    );
    const dedupedPresets: string[] = [];
    const seen = new Set<string>();
    for (const t of baseList) {
      const k = t.toLowerCase();
      if (seen.has(k)) continue;
      seen.add(k);
      dedupedPresets.push(t);
    }

    const nextHidden = techPrefs.hidden.filter((h) => h.toLowerCase() !== nextKey);
    if (oldKey !== nextKey && !nextHidden.includes(oldKey)) {
      nextHidden.push(oldKey);
    }

    persistTechPrefs({ presets: dedupedPresets, hidden: nextHidden });

    setForm((prev) => ({
      ...prev,
      techniques: Array.from(
        new Set(
          prev.techniques.map((t) => (t.toLowerCase() === oldKey ? nextClean : t))
        )
      ),
    }));
  };

  const handleDeleteTechnique = (tech: string) => {
    const key = tech.toLowerCase();
    const nextPresets = techPrefs.presets.filter((p) => p.toLowerCase() !== key);
    const nextHidden = techPrefs.hidden.includes(key)
      ? techPrefs.hidden
      : [...techPrefs.hidden, key];
    persistTechPrefs({ presets: nextPresets, hidden: nextHidden });

    setForm((prev) => ({
      ...prev,
      techniques: prev.techniques.filter((t) => t.toLowerCase() !== key),
    }));
    if (renamingTech?.toLowerCase() === key) {
      setRenamingTech(null);
      setRenameTechValue('');
    }
  };

  const handleResetDefaultTechniques = () => {
    persistTechPrefs({ presets: [...TECHNIQUE_SUGGESTIONS], hidden: [] });
    setRenamingTech(null);
    setRenameTechValue('');
    showToast('Lista de tehnici a revenit la valorile inițiale.');
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    const price = Number(form.priceRon);
    if (!form.title.trim() || Number.isNaN(price) || price <= 0) {
      showToast('Completează numele și un preț valid în RON.');
      return;
    }
    const finalImages =
      form.images.length > 0 ? form.images : ['/images/cutthrd-logo.png'];

    setSavingProduct(true);
    try {
      if (editingProductId) {
        await updateProduct(editingProductId, {
          title: form.title.trim(),
          priceRon: price,
          category: form.category,
          size: form.size.trim(),
          measurements: form.measurements.trim(),
          material: form.material.trim(),
          careInstructions: form.careInstructions.trim(),
          description: form.description.trim(),
          techniques: form.techniques,
          images: finalImages,
          stock: form.stock,
        });
        showToast(`Produs actualizat: ${form.title}`);
      } else {
        const baseSlug = slugify(form.title) || `piece-${Date.now()}`;
        const uniqueSlug = products.some((p) => p.slug === baseSlug)
          ? `${baseSlug}-${Date.now().toString().slice(-4)}`
          : baseSlug;

        const created = await addProduct({
          slug: uniqueSlug,
          title: form.title.trim(),
          priceRon: price,
          category: form.category,
          size: form.size.trim() || 'One Size',
          measurements: form.measurements.trim() || 'Măsurători la cerere',
          material: form.material.trim(),
          careInstructions: form.careInstructions.trim(),
          description:
            form.description.trim() ||
            'Piesă unicat 1 of 1 realizată manual în atelierul CUTTHRD.',
          techniques: form.techniques.length > 0 ? form.techniques : ['1 of 1'],
          images: finalImages,
          stock: form.stock,
          isUnique: true,
          featured: true,
        });
        if (!created) return;
        showToast(`Piesă adăugată pe site: ${form.title}`);
      }
      setProductModalOpen(false);
    } finally {
      setSavingProduct(false);
    }
  };

  const toWhatsAppUrl = (phone: string) => {
    const digits = phone.replace(/\D/g, '');
    const normalized = digits.startsWith('00')
      ? digits.slice(2)
      : digits.startsWith('0')
        ? `4${digits}`
        : digits;
    return `https://wa.me/${normalized}`;
  };

  const handleCopyAwbData = async (o: Order) => {
    const destLine =
      o.deliveryMethod === 'courier_door'
        ? `Livrare la adresă (RO): ${o.deliveryAddress ?? ''}, ${o.deliveryCity ?? ''}, Jud. ${o.deliveryCounty ?? ''}${o.deliveryPostalCode ? `, CP ${o.deliveryPostalCode}` : ''}`
        : `Sameday Easybox: ${o.easyboxName ?? ''} (${o.easyboxCity ?? ''})${o.easyboxAddress ? ` - ${o.easyboxAddress}` : ''}`;

    const contactLine =
      o.contactMethod === 'instagram' && o.instagramHandle
        ? `Contact preferat: Instagram ${o.instagramHandle} | Telefon: ${o.customerPhone}`
        : `Contact preferat: Telefon / WhatsApp ${o.customerPhone}`;

    const text = `Comandă ${o.orderNumber}\nDestinatar: ${o.customerName}\n${contactLine}${o.userEmail ? `\nEmail: ${o.userEmail}` : ''}\n${destLine}`;
    try {
      await navigator.clipboard.writeText(text);
      showToast('Datele pentru Ecolet / Sameday AWB au fost copiate!');
    } catch {
      showToast('Nu s-a putut copia automat în clipboard.');
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#262626] pb-6">
        <div>
          <div className="flex flex-wrap items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
            <ShieldCheck className="h-4 w-4 text-[#f2f0eb]" aria-hidden="true" />
            <span>PANOU ADMIN • {currentUser.email}</span>
            {statusBadge}
          </div>
          <h1 className="mt-1.5 font-display text-3xl font-extrabold uppercase text-[#f2f0eb]">
            CUTTHRD Studio Admin
          </h1>
        </div>
        <button
          type="button"
          onClick={openNewProductModal}
          className="inline-flex min-h-12 items-center gap-2 border border-[#f2f0eb] bg-[#f2f0eb] px-5 py-2.5 font-mono text-xs font-bold uppercase tracking-widest text-[#080808] hover:bg-transparent hover:text-[#f2f0eb]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Adaugă produs nou
        </button>
      </div>

      {/* KPI Cards */}
      <div className="mb-8 grid grid-cols-2 gap-3 lg:grid-cols-4">
        <div className="border border-[#262626] bg-[#0c0c0c] p-4">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#9ca3af]">
            Disponibile (1/1)
          </span>
          <p className="mt-1 font-mono text-2xl font-bold text-[#f2f0eb]">
            {stats.available}
          </p>
        </div>
        <div className="border border-[#262626] bg-[#0c0c0c] p-4">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#9ca3af]">
            Vândute / Arhivă
          </span>
          <p className="mt-1 font-mono text-2xl font-bold text-[#f2f0eb]">
            {stats.sold}
          </p>
        </div>
        <div className="border border-[#262626] bg-[#0c0c0c] p-4">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#9ca3af]">
            Comenzi
          </span>
          <p className="mt-1 font-mono text-2xl font-bold text-[#f2f0eb]">
            {stats.ordersCount}
          </p>
        </div>
        <div className="border border-[#262626] bg-[#0c0c0c] p-4">
          <span className="font-mono text-[11px] uppercase tracking-wider text-[#9ca3af]">
            Venit total
          </span>
          <p className="mt-1 font-mono text-2xl font-bold text-[#f2f0eb]">
            {stats.revenue} RON
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-[#262626] pb-4">
        {[
          { id: 'products', label: `Produse (${products.length})`, icon: Package },
          { id: 'orders', label: `Comenzi (${orders.length})`, icon: Copy },
          { id: 'gallery', label: `Galerie (${gallery.length})`, icon: ImagePlus },
          { id: 'events', label: `Evenimente (${events.length})`, icon: Calendar },
          { id: 'reviews', label: `Reviews (${reviews.length})`, icon: Star },
          { id: 'settings', label: 'Setări Magazin', icon: SettingsIcon },
        ].map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id as AdminTab);
                if (t.id === 'settings') setSettingsDraft(settings);
              }}
              className={`inline-flex min-h-10 items-center gap-2 border px-4 font-mono text-xs uppercase tracking-wider ${
                active
                  ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
                  : 'border-[#2c2c2c] bg-[#0f0f0f] text-[#d1d5db] hover:border-[#737373]'
              }`}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* TAB 1: PRODUCTS */}
      {tab === 'products' && (
        <div>
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <input
              type="search"
              value={prodSearch}
              onChange={(e) => setProdSearch(e.target.value)}
              placeholder="Caută în produsele tale..."
              aria-label="Caută în produse"
              className="min-h-11 w-full border border-[#303030] bg-[#101010] px-3.5 text-sm text-[#f2f0eb] sm:max-w-xs"
            />
            <p className="font-mono text-xs text-[#9ca3af]">
              Click pe status ca să marchezi rapid Sold Out / Disponibil.
            </p>
          </div>

          <div className="space-y-3">
            {filteredProducts.map((p) => (
              <div
                key={p.id}
                className="flex flex-wrap items-center justify-between gap-4 border border-[#262626] bg-[#0c0c0c] p-3.5"
              >
                <div className="flex items-center gap-3.5">
                  <img
                    src={p.images[0] ?? '/images/cutthrd-logo.png'}
                    alt={p.title}
                    className="h-16 w-14 shrink-0 border border-[#262626] object-cover"
                  />
                  <div>
                    <Link
                      href={`/product/${p.slug}`}
                      className="font-sans text-sm font-bold uppercase text-[#f2f0eb] hover:underline"
                    >
                      {p.title}
                    </Link>
                    <p className="mt-0.5 flex flex-wrap items-center gap-2 font-mono text-xs text-[#9ca3af]">
                      <span>
                        {CATEGORY_LABELS[p.category]} • {p.size} •{' '}
                        <strong className="text-[#f2f0eb]">{p.priceRon} RON</strong>
                      </span>
                      <span className="inline-flex items-center gap-1 border border-[#2c2c2c] bg-[#141414] px-1.5 py-0.5 text-[10px] uppercase text-[#d1d5db]">
                        <Images className="h-3 w-3" aria-hidden="true" />
                        {p.images.length} {p.images.length === 1 ? 'poză' : 'poze'}
                      </span>
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleProductStock(p.id)}
                    className={`min-h-9 border px-3 font-mono text-[11px] font-bold uppercase tracking-wider ${
                      p.stock > 0
                        ? 'border-emerald-500/50 bg-emerald-950/40 text-emerald-300'
                        : 'border-[#ef4444]/50 bg-[#ef4444]/10 text-[#fca5a5]'
                    }`}
                  >
                    {p.stock > 0 ? 'Disponibil (1/1)' : 'Sold Out'}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEditProductModal(p)}
                    aria-label={`Editează ${p.title}`}
                    className="inline-flex min-h-9 items-center gap-1.5 border border-[#333333] bg-[#141414] px-3 font-mono text-[11px] uppercase text-[#f2f0eb] hover:border-[#f2f0eb]"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    Editează
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      if (window.confirm(`Ștergi definitiv „${p.title}”?`)) {
                        deleteProduct(p.id);
                        showToast('Produs șters.');
                      }
                    }}
                    aria-label={`Șterge ${p.title}`}
                    className="inline-flex min-h-9 items-center gap-1 border border-[#333333] bg-[#141414] px-2.5 font-mono text-[11px] uppercase text-[#f87171] hover:border-[#ef4444]"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 2: ORDERS */}
      {tab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="border border-[#262626] bg-[#0c0c0c] p-12 text-center font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
              Încă nu au fost plasate comenzi. Fă o comandă de test din Checkout pentru a vedea fluxul complet!
            </div>
          ) : (
            orders.map((o) => (
              <article
                key={o.id}
                className="border border-[#262626] bg-[#0c0c0c] p-5"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#222222] pb-3">
                  <div>
                    <span className="font-mono text-sm font-bold text-[#f2f0eb]">
                      {o.orderNumber}
                    </span>
                    <span className="ml-3 font-mono text-xs text-[#9ca3af]">
                      {new Date(o.createdAt).toLocaleString('ro-RO')}
                    </span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <label htmlFor={`status-${o.id}`} className="sr-only">
                      Status comandă
                    </label>
                    <select
                      id={`status-${o.id}`}
                      value={o.status}
                      onChange={(e) => {
                        updateOrderStatus(o.id, e.target.value as OrderStatus);
                        showToast('Status comandă actualizat.');
                      }}
                      className="min-h-9 border border-[#333333] bg-[#141414] px-3 font-mono text-xs uppercase text-[#f2f0eb]"
                    >
                      <option value="pending_confirmation">În așteptare confirmare</option>
                      <option value="paid">Confirmată</option>
                      <option value="preparing">În pregătire</option>
                      <option value="shipped_easybox">Predată la curier / Easybox</option>
                      <option value="delivered">Livrată</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleCopyAwbData(o)}
                      className="inline-flex min-h-9 items-center gap-1.5 border border-[#f2f0eb] px-3 font-mono text-[11px] font-bold uppercase text-[#f2f0eb] hover:bg-[#f2f0eb] hover:text-[#080808]"
                    >
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copiază pt AWB
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        if (
                          !window.confirm(
                            `Ștergi definitiv comanda ${o.orderNumber} (${o.customerName})?\n\nDacă piesele din această comandă de probă sunt pe Sold Out, le poți marca Disponibil din tab-ul Produse.`
                          )
                        ) {
                          return;
                        }
                        const ok = await deleteOrder(o.id);
                        if (ok) {
                          showToast(`Comanda ${o.orderNumber} a fost ștearsă.`);
                        }
                      }}
                      aria-label={`Șterge comanda ${o.orderNumber}`}
                      className="inline-flex min-h-9 items-center gap-1.5 border border-[#333333] bg-[#141414] px-3 font-mono text-[11px] uppercase text-[#f87171] hover:border-[#ef4444]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      Șterge
                    </button>
                  </div>
                </div>

                <div className="mt-4 grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    {o.items.map((item) => (
                      <div key={item.productId} className="flex items-center gap-3">
                        <img
                          src={item.image}
                          alt={item.title}
                          className="h-12 w-10 border border-[#262626] object-cover"
                        />
                        <div className="text-xs">
                          <p className="font-bold uppercase text-[#f2f0eb]">{item.title}</p>
                          <p className="font-mono text-[#9ca3af]">
                            {item.size} • {item.priceRon} RON
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="font-mono text-xs text-[#d1d5db]">
                    <div className="mb-2.5 flex flex-wrap items-center gap-2">
                      <span
                        className={`inline-flex items-center gap-1.5 border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider ${
                          o.contactMethod === 'instagram'
                            ? 'border-fuchsia-400/50 bg-fuchsia-950/30 text-fuchsia-200'
                            : 'border-emerald-400/50 bg-emerald-950/30 text-emerald-200'
                        }`}
                      >
                        {o.contactMethod === 'instagram' ? (
                          <>
                            <Instagram className="h-3 w-3" aria-hidden="true" />
                            CONTACT PREFERAT: INSTAGRAM
                          </>
                        ) : (
                          <>
                            <Phone className="h-3 w-3" aria-hidden="true" />
                            CONTACT PREFERAT: TELEFON / WHATSAPP
                          </>
                        )}
                      </span>
                    </div>

                    <p>
                      <strong className="text-[#f2f0eb]">Client:</strong> {o.customerName}
                    </p>
                    {o.instagramHandle && (
                      <p className="mt-1">
                        <strong className="text-[#f2f0eb]">Instagram:</strong>{' '}
                        {o.instagramHandle}
                      </p>
                    )}
                    <p className="mt-1">
                      <strong className="text-[#f2f0eb]">Telefon:</strong> {o.customerPhone}
                    </p>
                    {o.userEmail && (
                      <p className="mt-1">
                        <strong className="text-[#f2f0eb]">Email:</strong> {o.userEmail}
                      </p>
                    )}

                    <div className="mt-2.5 flex flex-wrap gap-2">
                      {o.instagramHandle && (
                        <a
                          href={`https://www.instagram.com/${o.instagramHandle.trim().replace(/^@+/, '')}/`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex min-h-8 items-center gap-1.5 border border-[#f2f0eb] bg-[#161616] px-2.5 py-1 text-[11px] font-bold uppercase text-[#f2f0eb] hover:bg-[#f2f0eb] hover:text-[#080808]"
                        >
                          <Instagram className="h-3.5 w-3.5" aria-hidden="true" />
                          Deschide IG @{o.instagramHandle.trim().replace(/^@+/, '')}
                        </a>
                      )}
                      <a
                        href={toWhatsAppUrl(o.customerPhone)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex min-h-8 items-center gap-1.5 border border-emerald-500/50 bg-emerald-950/30 px-2.5 py-1 text-[11px] font-bold uppercase text-emerald-200 hover:bg-emerald-400 hover:text-[#080808]"
                      >
                        <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        WhatsApp
                      </a>
                      <a
                        href={`tel:${o.customerPhone}`}
                        className="inline-flex min-h-8 items-center gap-1.5 border border-[#333333] bg-[#141414] px-2.5 py-1 text-[11px] uppercase text-[#d1d5db] hover:border-[#f2f0eb]"
                      >
                        <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                        Sună
                      </a>
                    </div>

                    {o.deliveryMethod === 'courier_door' ? (
                      <p className="mt-2.5">
                        <strong className="text-[#f2f0eb]">Livrare la adresă (RO):</strong>{' '}
                        {o.deliveryAddress}, {o.deliveryCity}, Jud. {o.deliveryCounty}
                        {o.deliveryPostalCode ? ` (${o.deliveryPostalCode})` : ''}
                      </p>
                    ) : (
                      <p className="mt-2.5">
                        <strong className="text-[#f2f0eb]">Sameday Easybox:</strong>{' '}
                        {o.easyboxName} ({o.easyboxCity})
                        {o.easyboxAddress ? ` — ${o.easyboxAddress}` : ''}
                      </p>
                    )}
                    <p className="mt-2 font-bold text-[#f2f0eb]">
                      Total comandă: {o.totalRon} RON (Transport: {o.shippingRon} RON)
                    </p>
                  </div>
                </div>
              </article>
            ))
          )}
        </div>
      )}

      {/* TAB 3: GALLERY */}
      {tab === 'gallery' && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!galImage || !galCaption.trim()) {
                showToast('Încarcă o poză sau un videoclip și scrie o descriere.');
                return;
              }
              const created = await addGalleryItem({
                image: galImage,
                caption: galCaption.trim(),
                tag: galTag.trim().toUpperCase() || 'LOOKBOOK',
                productSlug: galProductSlug || undefined,
              });
              if (!created) return;
              setGalImage('');
              setGalCaption('');
              setGalProductSlug('');
              showToast('Element adăugat în Galerie!');
            }}
            className="space-y-4 border border-[#262626] bg-[#0c0c0c] p-5 lg:col-span-5"
          >
            <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
              Încarcă poză / videoclip în Galerie
            </h2>

            <div>
              <label
                htmlFor="gal-file"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Selectează poză sau video (MP4/MOV, până la 100 MB ~ 1–2 min)
              </label>
              <input
                id="gal-file"
                type="file"
                accept="image/*,video/mp4,video/webm,video/quicktime,.mov,.mp4,.webm"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  setUploadingGal(true);
                  try {
                    const { url } = await uploadMedia(file, 'gallery');
                    setGalImage(url);
                  } catch (err) {
                    showToast(
                      err instanceof Error ? err.message : 'Eroare upload.'
                    );
                  } finally {
                    setUploadingGal(false);
                    e.target.value = '';
                  }
                }}
                className="w-full text-xs text-[#9ca3af]"
              />
              {uploadingGal && (
                <p className="mt-1 font-mono text-xs text-[#9ca3af]">
                  Se încarcă fișierul... (pentru videoclipuri de ~1 min poate dura 10–30 secunde)
                </p>
              )}
              {galImage &&
                (isVideoUrl(galImage) ? (
                  <video
                    src={galImage}
                    controls
                    muted
                    playsInline
                    className="mt-3 max-h-48 w-full border border-[#333333] bg-[#060606] object-contain"
                  />
                ) : (
                  <img
                    src={galImage}
                    alt="Previzualizare galerie"
                    className="mt-3 h-40 w-full border border-[#333333] object-cover"
                  />
                ))}
            </div>

            <div>
              <label
                htmlFor="gal-tag"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Etichetă (ex: LOOKBOOK, STUDIO, EDITORIAL)
              </label>
              <input
                id="gal-tag"
                type="text"
                value={galTag}
                onChange={(e) => setGalTag(e.target.value)}
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
              />
            </div>

            <div>
              <label
                htmlFor="gal-caption"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Text / Caption
              </label>
              <textarea
                id="gal-caption"
                rows={2}
                required
                value={galCaption}
                onChange={(e) => setGalCaption(e.target.value)}
                placeholder="ex. Backstage shoot — reworked hoodie"
                className="w-full border border-[#303030] bg-[#080808] p-3 text-[#f2f0eb]"
              />
            </div>

            <div>
              <label
                htmlFor="gal-prod"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Leagă de un produs (opțional)
              </label>
              <select
                id="gal-prod"
                value={galProductSlug}
                onChange={(e) => setGalProductSlug(e.target.value)}
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-sm text-[#f2f0eb]"
              >
                <option value="">Fără legătură directă</option>
                {products.map((p) => (
                  <option key={p.id} value={p.slug}>
                    {p.title}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="min-h-11 w-full border border-[#f2f0eb] bg-[#f2f0eb] font-mono text-xs font-bold uppercase tracking-widest text-[#080808]"
            >
              Adaugă în Galerie
            </button>
          </form>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-7">
            {gallery.map((g) => {
              const isVideo = isVideoUrl(g.image);
              return (
                <div
                  key={g.id}
                  className="relative border border-[#262626] bg-[#0c0c0c]"
                >
                  {isVideo ? (
                    <div className="relative">
                      {(() => {
                        const poster = getVideoPosterUrl(g.image);
                        return (
                          <video
                            src={
                              poster || g.image.includes('#')
                                ? g.image
                                : `${g.image}#t=0.001`
                            }
                            poster={poster}
                            muted
                            playsInline
                            preload="metadata"
                            className="aspect-[4/5] w-full bg-[#060606] object-cover"
                          />
                        );
                      })()}
                      <span className="absolute left-2 top-2 inline-flex items-center gap-1 border border-white/25 bg-black/80 px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase text-[#f2f0eb]">
                        <Play className="h-2.5 w-2.5 fill-current" aria-hidden="true" />
                        Video
                      </span>
                    </div>
                  ) : (
                    <img
                      src={g.image}
                      alt={g.caption}
                      className="aspect-[4/5] w-full object-cover"
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => {
                      deleteGalleryItem(g.id);
                      showToast('Element șters din galerie.');
                    }}
                    aria-label={`Șterge ${g.caption}`}
                    className="absolute right-2 top-2 flex h-8 w-8 items-center justify-center border border-[#404040] bg-[#080808]/90 text-[#f87171]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <div className="p-2.5">
                    <span className="font-mono text-[10px] uppercase text-[#9ca3af]">
                      {g.tag}
                    </span>
                    <p className="mt-1 line-clamp-2 text-xs text-[#e5e7eb]">
                      {g.caption}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 3B: EVENTS */}
      {tab === 'events' && (
        <div className="grid gap-8 lg:grid-cols-12">
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              if (!evTitle.trim() || !evDate.trim()) {
                showToast('Completează titlul și data evenimentului.');
                return;
              }
              setSavingEvent(true);
              try {
                const payload = {
                  title: evTitle.trim(),
                  eventDate: evDate.trim(),
                  location: evLocation.trim(),
                  status: evStatus,
                  description: evDescription.trim(),
                  media: evMedia,
                };
                if (editingEventId) {
                  await updateEvent(editingEventId, payload);
                  showToast('Eveniment actualizat!');
                } else {
                  const created = await addEvent(payload);
                  if (!created) return;
                  showToast('Eveniment adăugat în /events!');
                }
                setEditingEventId(null);
                setEvTitle('');
                setEvDate('');
                setEvLocation('');
                setEvStatus('upcoming');
                setEvDescription('');
                setEvMedia([]);
              } finally {
                setSavingEvent(false);
              }
            }}
            className="space-y-4 border border-[#262626] bg-[#0c0c0c] p-5 lg:col-span-5"
          >
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
                {editingEventId ? 'Editează Eveniment' : 'Adaugă Eveniment nou'}
              </h2>
              {editingEventId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingEventId(null);
                    setEvTitle('');
                    setEvDate('');
                    setEvLocation('');
                    setEvStatus('upcoming');
                    setEvDescription('');
                    setEvMedia([]);
                  }}
                  className="font-mono text-[11px] uppercase text-[#9ca3af] underline hover:text-[#f2f0eb]"
                >
                  Anulează editarea
                </button>
              )}
            </div>

            {supabaseStatus === 'connected' && !eventsTableReady && (
              <p className="border border-amber-500/40 bg-amber-950/20 p-3 font-mono text-xs text-amber-200">
                Tabelul <code>events</code> nu există încă în Supabase. Rulează{' '}
                <code>supabase/events_migration.sql</code> în Supabase → SQL Editor ca să poți salva evenimentele permanent.
              </p>
            )}

            <div>
              <label
                htmlFor="ev-title"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Titlu eveniment *
              </label>
              <input
                id="ev-title"
                type="text"
                required
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="ex. Yard Sale / Pop-up CUTTHRD București"
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="ev-date"
                  className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
                >
                  Dată / Perioadă *
                </label>
                <input
                  id="ev-date"
                  type="text"
                  required
                  value={evDate}
                  onChange={(e) => setEvDate(e.target.value)}
                  placeholder="ex. 18–19 Mai 2026"
                  className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
                />
              </div>

              <div>
                <label
                  htmlFor="ev-status"
                  className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
                >
                  Status
                </label>
                <select
                  id="ev-status"
                  value={evStatus}
                  onChange={(e) => setEvStatus(e.target.value as EventStatus)}
                  className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-sm text-[#f2f0eb]"
                >
                  <option value="upcoming">Urmează</option>
                  <option value="past">Trecut / Arhivă</option>
                </select>
              </div>
            </div>

            <div>
              <label
                htmlFor="ev-location"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Locație
              </label>
              <input
                id="ev-location"
                type="text"
                value={evLocation}
                onChange={(e) => setEvLocation(e.target.value)}
                placeholder="ex. București, Târgul Vintage / Str. X"
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
              />
            </div>

            <div>
              <label
                htmlFor="ev-desc"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Descriere (program, ce piese aducem, detalii)
              </label>
              <textarea
                id="ev-desc"
                rows={4}
                value={evDescription}
                onChange={(e) => setEvDescription(e.target.value)}
                placeholder="Scrie detalii despre eveniment, ore, locație exactă, piese 1-of-1 disponibile acolo..."
                className="w-full border border-[#303030] bg-[#080808] p-3 text-[#f2f0eb]"
              />
            </div>

            <div>
              <label
                htmlFor="ev-files"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Poze & Videoclipuri (poți selecta mai multe, video până la 100 MB ~ 1–2 min)
              </label>
              <input
                id="ev-files"
                type="file"
                multiple
                accept="image/*,video/mp4,video/webm,video/quicktime,.mov,.mp4,.webm"
                onChange={async (e) => {
                  const files = Array.from(e.target.files ?? []);
                  if (files.length === 0) return;
                  setUploadingEvMedia(true);
                  try {
                    const uploaded: EventMediaItem[] = [];
                    for (const file of files) {
                      const { url, mediaType } = await uploadMedia(file, 'events');
                      uploaded.push({ url, type: mediaType });
                    }
                    setEvMedia((prev) => [...prev, ...uploaded]);
                  } catch (err) {
                    showToast(
                      err instanceof Error ? err.message : 'Eroare upload media.'
                    );
                  } finally {
                    setUploadingEvMedia(false);
                    e.target.value = '';
                  }
                }}
                className="w-full text-xs text-[#9ca3af]"
              />
              {uploadingEvMedia && (
                <p className="mt-1 font-mono text-xs text-[#9ca3af]">
                  Se încarcă pozele / clipurile... (pentru videoclipuri de ~1 min poate dura 10–30 secunde)
                </p>
              )}

              {evMedia.length > 0 && (
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {evMedia.map((item, idx) => (
                    <div
                      key={`${item.url}-${idx}`}
                      className="group relative border border-[#333333] bg-[#080808]"
                    >
                      {item.type === 'video' ? (
                        (() => {
                          const poster = getVideoPosterUrl(item.url);
                          return (
                            <video
                              src={
                                poster || item.url.includes('#')
                                  ? item.url
                                  : `${item.url}#t=0.001`
                              }
                              poster={poster}
                              muted
                              playsInline
                              preload="metadata"
                              className="aspect-square w-full bg-[#060606] object-cover"
                            />
                          );
                        })()
                      ) : (
                        <img
                          src={item.url}
                          alt={`Media eveniment ${idx + 1}`}
                          className="aspect-square w-full object-cover"
                        />
                      )}
                      <span className="absolute left-1 top-1 border border-white/20 bg-black/80 px-1 py-0.5 font-mono text-[9px] font-bold uppercase text-[#f2f0eb]">
                        {item.type === 'video' ? 'VIDEO' : 'FOTO'}
                      </span>
                      <div className="flex items-center justify-between border-t border-[#262626] bg-[#101010] px-1 py-1">
                        <div className="flex gap-1">
                          {idx > 0 && (
                            <button
                              type="button"
                              aria-label="Mută stânga"
                              onClick={() =>
                                setEvMedia((prev) => {
                                  const next = [...prev];
                                  [next[idx - 1], next[idx]] = [
                                    next[idx],
                                    next[idx - 1],
                                  ];
                                  return next;
                                })
                              }
                              className="p-1 text-[#d1d5db] hover:text-[#f2f0eb]"
                            >
                              <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                          {idx < evMedia.length - 1 && (
                            <button
                              type="button"
                              aria-label="Mută dreapta"
                              onClick={() =>
                                setEvMedia((prev) => {
                                  const next = [...prev];
                                  [next[idx + 1], next[idx]] = [
                                    next[idx],
                                    next[idx + 1],
                                  ];
                                  return next;
                                })
                              }
                              className="p-1 text-[#d1d5db] hover:text-[#f2f0eb]"
                            >
                              <ArrowRight className="h-3 w-3" aria-hidden="true" />
                            </button>
                          )}
                        </div>
                        <button
                          type="button"
                          aria-label={`Șterge fișier ${idx + 1}`}
                          onClick={() =>
                            setEvMedia((prev) => prev.filter((_, i) => i !== idx))
                          }
                          className="p-1 text-[#f87171]"
                        >
                          <Trash2 className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={savingEvent || uploadingEvMedia}
              className="min-h-11 w-full border border-[#f2f0eb] bg-[#f2f0eb] font-mono text-xs font-bold uppercase tracking-widest text-[#080808] disabled:opacity-60"
            >
              {savingEvent
                ? 'Se salvează...'
                : editingEventId
                  ? 'Salvează modificările'
                  : 'Publică Eveniment'}
            </button>
          </form>

          <div className="space-y-3 lg:col-span-7">
            {events.length === 0 ? (
              <div className="border border-[#262626] bg-[#0c0c0c] p-10 text-center font-mono text-xs uppercase tracking-wider text-[#9ca3af]">
                Nu există evenimente publicate încă. Adaugă primul târg sau pop-up în stânga.
              </div>
            ) : (
              events.map((ev: BrandEvent) => {
                const cover = ev.media[0];
                return (
                  <div
                    key={ev.id}
                    className="flex flex-wrap items-start justify-between gap-4 border border-[#262626] bg-[#0c0c0c] p-4"
                  >
                    <div className="flex min-w-0 flex-1 items-start gap-3.5">
                      {cover ? (
                        cover.type === 'video' ? (
                          <div className="relative h-20 w-16 shrink-0 border border-[#262626] bg-[#060606]">
                            {(() => {
                              const poster = getVideoPosterUrl(cover.url);
                              return (
                                <video
                                  src={
                                    poster || cover.url.includes('#')
                                      ? cover.url
                                      : `${cover.url}#t=0.001`
                                  }
                                  poster={poster}
                                  muted
                                  playsInline
                                  preload="metadata"
                                  className="h-full w-full object-cover"
                                />
                              );
                            })()}
                            <Film
                              className="absolute bottom-1 right-1 h-3.5 w-3.5 text-[#f2f0eb]"
                              aria-hidden="true"
                            />
                          </div>
                        ) : (
                          <img
                            src={cover.url}
                            alt={ev.title}
                            className="h-20 w-16 shrink-0 border border-[#262626] object-cover"
                          />
                        )
                      ) : (
                        <div className="flex h-20 w-16 shrink-0 items-center justify-center border border-[#262626] bg-[#121212] text-[#737373]">
                          <Calendar className="h-5 w-5" aria-hidden="true" />
                        </div>
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`border px-2 py-0.5 font-mono text-[10px] font-bold uppercase ${
                              ev.status === 'upcoming'
                                ? 'border-emerald-500/40 bg-emerald-950/30 text-emerald-300'
                                : 'border-[#333333] bg-[#141414] text-[#9ca3af]'
                            }`}
                          >
                            {ev.status === 'upcoming' ? 'URMEAZĂ' : 'TRECUT'}
                          </span>
                          <span className="font-mono text-xs text-[#d1d5db]">
                            {ev.eventDate}
                          </span>
                          {ev.location && (
                            <span className="inline-flex items-center gap-1 font-mono text-xs text-[#9ca3af]">
                              <MapPin className="h-3 w-3" aria-hidden="true" />
                              {ev.location}
                            </span>
                          )}
                        </div>
                        <h3 className="mt-1 font-sans text-sm font-bold uppercase text-[#f2f0eb]">
                          {ev.title}
                        </h3>
                        {ev.description && (
                          <p className="mt-1 line-clamp-2 text-xs text-[#9ca3af]">
                            {ev.description}
                          </p>
                        )}
                        <p className="mt-1.5 font-mono text-[10px] uppercase text-[#737373]">
                          {ev.media.length}{' '}
                          {ev.media.length === 1 ? 'fișier media' : 'fișiere media'}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingEventId(ev.id);
                          setEvTitle(ev.title);
                          setEvDate(ev.eventDate);
                          setEvLocation(ev.location);
                          setEvStatus(ev.status);
                          setEvDescription(ev.description);
                          setEvMedia(ev.media);
                        }}
                        aria-label={`Editează ${ev.title}`}
                        className="flex h-9 w-9 items-center justify-center border border-[#333333] bg-[#141414] text-[#f2f0eb] hover:border-[#f2f0eb]"
                      >
                        <Edit3 className="h-4 w-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (
                            window.confirm(
                              `Ștergi definitiv evenimentul „${ev.title}”?`
                            )
                          ) {
                            void deleteEvent(ev.id);
                            showToast('Eveniment șters.');
                          }
                        }}
                        aria-label={`Șterge ${ev.title}`}
                        className="flex h-9 w-9 items-center justify-center border border-[#333333] bg-[#141414] text-[#f87171] hover:border-[#f87171]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      )}

      {/* TAB 4: REVIEWS */}
      {tab === 'reviews' && (
        <div className="space-y-3">
          {reviews.map((r) => {
            const prod = products.find((p) => p.id === r.productId);
            return (
              <div
                key={r.id}
                className="flex flex-wrap items-center justify-between gap-4 border border-[#262626] bg-[#0c0c0c] p-4"
              >
                <div className="max-w-2xl">
                  <p className="font-mono text-xs uppercase text-[#f2f0eb]">
                    {r.authorName} • {r.rating}/5 ★ •{' '}
                    <span className="text-[#9ca3af]">
                      {prod?.title ?? 'Produs șters'}
                    </span>
                  </p>
                  <p className="mt-1.5 text-sm text-[#d1d5db]">{r.comment}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => toggleReviewApproval(r.id)}
                    className={`inline-flex min-h-9 items-center gap-1.5 border px-3 font-mono text-[11px] uppercase ${
                      r.approved
                        ? 'border-emerald-500/50 bg-emerald-950/30 text-emerald-300'
                        : 'border-amber-500/50 bg-amber-950/30 text-amber-300'
                    }`}
                  >
                    {r.approved ? (
                      <>
                        <Eye className="h-3.5 w-3.5" aria-hidden="true" /> Aprobat
                      </>
                    ) : (
                      <>
                        <EyeOff className="h-3.5 w-3.5" aria-hidden="true" /> Ascuns
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteReview(r.id)}
                    aria-label="Șterge recenzia"
                    className="flex h-9 w-9 items-center justify-center border border-[#333333] text-[#f87171]"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* TAB 5: SETTINGS & ADMIN TEAM */}
      {tab === 'settings' && (
        <div className="grid gap-8 lg:grid-cols-12">
          <div className="border border-[#262626] bg-[#0c0c0c] p-6 lg:col-span-7">
            <h2 className="mb-4 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
              Setări Magazin & Livrare
            </h2>
            <form
              onSubmit={async (e) => {
                e.preventDefault();
                await updateSettings(settingsDraft);
                showToast('Setările magazinului au fost salvate!');
              }}
              className="space-y-4"
            >
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="set-ship"
                  className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
                >
                  Taxă Easybox (RON)
                </label>
                <input
                  id="set-ship"
                  type="number"
                  min={0}
                  value={settingsDraft.shippingFeeRon}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      shippingFeeRon: Number(e.target.value),
                    }))
                  }
                  className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
                />
              </div>
              <div>
                <label
                  htmlFor="set-courier"
                  className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
                >
                  Taxă livrare la adresă (RON)
                </label>
                <input
                  id="set-courier"
                  type="number"
                  min={0}
                  value={settingsDraft.courierFeeRon}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      courierFeeRon: Number(e.target.value),
                    }))
                  }
                  className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
                />
              </div>
              <div>
                <label
                  htmlFor="set-free"
                  className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
                >
                  Transport gratuit peste (RON)
                </label>
                <input
                  id="set-free"
                  type="number"
                  min={0}
                  value={settingsDraft.freeShippingThresholdRon}
                  onChange={(e) =>
                    setSettingsDraft((s) => ({
                      ...s,
                      freeShippingThresholdRon: Number(e.target.value),
                    }))
                  }
                  className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="set-marquee"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Bandă anunț sus (Marquee)
              </label>
              <input
                id="set-marquee"
                type="text"
                value={settingsDraft.announcementText}
                onChange={(e) =>
                  setSettingsDraft((s) => ({
                    ...s,
                    announcementText: e.target.value,
                  }))
                }
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
              />
            </div>

            <div>
              <label
                htmlFor="set-ig"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Link Instagram
              </label>
              <input
                id="set-ig"
                type="url"
                value={settingsDraft.instagramUrl}
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, instagramUrl: e.target.value }))
                }
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
              />
            </div>

            <div>
              <label
                htmlFor="set-tt"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Link TikTok
              </label>
              <input
                id="set-tt"
                type="url"
                value={settingsDraft.tiktokUrl}
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, tiktokUrl: e.target.value }))
                }
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
              />
            </div>

            <div>
              <label
                htmlFor="set-email"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Email contact (opțional — lasă gol dacă nu folosiți email)
              </label>
              <input
                id="set-email"
                type="email"
                value={settingsDraft.contactEmail}
                placeholder="Opțional (dacă e gol, nu apare pe site)"
                onChange={(e) =>
                  setSettingsDraft((s) => ({ ...s, contactEmail: e.target.value }))
                }
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb] placeholder:text-[#525252]"
              />
            </div>

            <label className="flex items-center gap-2.5 pt-2 text-sm text-[#d1d5db]">
              <input
                type="checkbox"
                checked={settingsDraft.requireReviewApproval}
                onChange={(e) =>
                  setSettingsDraft((s) => ({
                    ...s,
                    requireReviewApproval: e.target.checked,
                  }))
                }
                className="h-4 w-4"
              />
              <span>Recenziile noi necesită aprobare din Admin înainte de afișare</span>
            </label>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
              <button
                type="submit"
                className="inline-flex min-h-11 items-center gap-2 border border-[#f2f0eb] bg-[#f2f0eb] px-5 font-mono text-xs font-bold uppercase tracking-widest text-[#080808]"
              >
                <Check className="h-4 w-4" aria-hidden="true" />
                Salvează setările
              </button>

              {supabaseStatus !== 'connected' && (
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm('Resetezi toate produsele și comenzile demo la starea inițială?')) {
                      resetDemoData();
                    }
                  }}
                  className="inline-flex min-h-11 items-center gap-2 border border-[#333333] px-4 font-mono text-xs uppercase text-[#9ca3af] hover:border-[#f87171] hover:text-[#f87171]"
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Resetează demo
                </button>
              )}
            </div>
          </form>
          </div>

          {/* Admin Team Manager */}
          <div className="border border-[#262626] bg-[#0c0c0c] p-6 lg:col-span-5">
            <h2 className="inline-flex items-center gap-2 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
              Echipă Admin (cine poate edita site-ul)
            </h2>
            <p className="mt-2 text-xs leading-relaxed text-[#9ca3af]">
              Doar emailurile autorizate din această listă pot adăuga/edita produse, poze și comenzi.
            </p>

            <ul className="mt-4 space-y-2">
              {adminUsers.map((adm) => (
                <li
                  key={adm.email}
                  className="flex items-center justify-between gap-2 border border-[#242424] bg-[#121212] px-3 py-2.5 font-mono text-xs"
                >
                  <div>
                    <span className="block font-bold text-[#f2f0eb]">{adm.displayName}</span>
                    <span className="text-[11px] text-[#9ca3af]">{adm.email}</span>
                  </div>
                  {adm.email.toLowerCase() !== currentUser.email.toLowerCase() && (
                    <button
                      type="button"
                      onClick={() => removeAdminUser(adm.email)}
                      aria-label={`Elimină admin ${adm.email}`}
                      className="p-1.5 text-[#f87171] hover:bg-[#1e1e1e]"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  )}
                </li>
              ))}
            </ul>

            <form
              onSubmit={async (e) => {
                e.preventDefault();
                setAdminTeamError(null);
                const res = await addAdminUser(newAdminEmail, newAdminName);
                if (!res.ok) {
                  setAdminTeamError(res.error ?? 'Eroare la adăugare.');
                  return;
                }
                setNewAdminEmail('');
                setNewAdminName('');
                showToast('Administrator nou adăugat!');
              }}
              className="mt-5 space-y-3 border-t border-[#222222] pt-4"
            >
              <div>
                <label
                  htmlFor="new-adm-name"
                  className="mb-1 block font-mono text-[11px] uppercase text-[#d1d5db]"
                >
                  Nume membru
                </label>
                <input
                  id="new-adm-name"
                  type="text"
                  required
                  value={newAdminName}
                  onChange={(e) => setNewAdminName(e.target.value)}
                  placeholder="ex. Studio Admin"
                  className="min-h-10 w-full border border-[#303030] bg-[#080808] px-3 text-sm text-[#f2f0eb]"
                />
              </div>
              <div>
                <label
                  htmlFor="new-adm-email"
                  className="mb-1 block font-mono text-[11px] uppercase text-[#d1d5db]"
                >
                  Email autorizat
                </label>
                <input
                  id="new-adm-email"
                  type="email"
                  required
                  value={newAdminEmail}
                  onChange={(e) => setNewAdminEmail(e.target.value)}
                  placeholder="email@gmail.com"
                  className="min-h-10 w-full border border-[#303030] bg-[#080808] px-3 text-sm text-[#f2f0eb]"
                />
              </div>
              {adminTeamError && (
                <p role="alert" className="font-mono text-xs text-[#f87171]">
                  {adminTeamError}
                </p>
              )}
              <button
                type="submit"
                className="min-h-10 w-full border border-[#f2f0eb] bg-[#f2f0eb] font-mono text-xs font-bold uppercase tracking-widest text-[#080808]"
              >
                + Adaugă Admin
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      <ModalDialog
        open={productModalOpen}
        onClose={() => setProductModalOpen(false)}
        labelledBy="prod-modal-title"
        variant="center"
        className="w-[min(96vw,42rem)]"
      >
        <div className="flex items-center justify-between border-b border-[#262626] px-6 py-4">
          <h1
            id="prod-modal-title"
            className="font-mono text-sm font-bold uppercase tracking-widest text-[#f2f0eb]"
          >
            {editingProductId ? 'Editează piesa' : 'Adaugă piesă nouă (1 of 1)'}
          </h1>
          <button
            type="button"
            onClick={() => setProductModalOpen(false)}
            aria-label="Închide formularul de produs"
            className="flex h-9 w-9 items-center justify-center border border-[#262626] text-[#f2f0eb]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSaveProduct} className="max-h-[78dvh] space-y-4 overflow-y-auto p-6">
          {/* Photos */}
          <div>
            <label
              htmlFor="p-photos"
              className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
            >
              Poze produs (poți selecta mai multe odată din telefon)
            </label>
            <input
              id="p-photos"
              type="file"
              accept="image/*"
              multiple
              onChange={handleProductPhotoUpload}
              className="w-full text-xs text-[#9ca3af]"
            />
            {uploadingPhotos && (
              <p className="mt-1 font-mono text-xs text-[#9ca3af]">Se procesează pozele...</p>
            )}
            {form.images.length > 0 && (
              <div className="mt-3 flex flex-wrap gap-3">
                {form.images.map((src, idx) => (
                  <div key={idx} className="relative flex flex-col border border-[#333333] bg-[#080808]">
                    <div className="relative h-24 w-20">
                      <img src={src} alt={`Poză ${idx + 1}`} className="h-full w-full object-cover" />
                      {idx === 0 && (
                        <span className="absolute bottom-1 left-1 bg-[#f2f0eb] px-1 py-0.5 font-mono text-[9px] font-bold uppercase text-[#080808]">
                          COPERTĂ
                        </span>
                      )}
                      <button
                        type="button"
                        aria-label={`Șterge poza ${idx + 1}`}
                        onClick={() =>
                          setForm((prev) => ({
                            ...prev,
                            images: prev.images.filter((_, i) => i !== idx),
                          }))
                        }
                        className="absolute -right-1.5 -top-1.5 flex h-5 w-5 items-center justify-center bg-[#ef4444] text-white"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                    {form.images.length > 1 && (
                      <div className="grid grid-cols-2 border-t border-[#262626]">
                        <button
                          type="button"
                          disabled={idx === 0}
                          aria-label={`Mută poza ${idx + 1} la stânga`}
                          onClick={() =>
                            setForm((prev) => {
                              const next = [...prev.images];
                              [next[idx - 1], next[idx]] = [next[idx], next[idx - 1]];
                              return { ...prev, images: next };
                            })
                          }
                          className="flex h-6 items-center justify-center text-[#d1d5db] hover:bg-[#1a1a1a] disabled:opacity-30"
                        >
                          <ArrowLeft className="h-3 w-3" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === form.images.length - 1}
                          aria-label={`Mută poza ${idx + 1} la dreapta`}
                          onClick={() =>
                            setForm((prev) => {
                              const next = [...prev.images];
                              [next[idx], next[idx + 1]] = [next[idx + 1], next[idx]];
                              return { ...prev, images: next };
                            })
                          }
                          className="flex h-6 items-center justify-center border-l border-[#262626] text-[#d1d5db] hover:bg-[#1a1a1a] disabled:opacity-30"
                        >
                          <ArrowRight className="h-3 w-3" aria-hidden="true" />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="p-title"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Denumire produs <span aria-hidden="true">*</span>
              </label>
              <input
                id="p-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="ex. cyber skull hoodie"
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
              />
            </div>

            <div>
              <label
                htmlFor="p-price"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Preț (RON) <span aria-hidden="true">*</span>
              </label>
              <input
                id="p-price"
                type="number"
                min={1}
                required
                value={form.priceRon}
                onChange={(e) => setForm((f) => ({ ...f, priceRon: e.target.value }))}
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
              />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label
                htmlFor="p-cat"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Categorie
              </label>
              <select
                id="p-cat"
                value={form.category}
                onChange={(e) =>
                  setForm((f) => ({ ...f, category: e.target.value as Category }))
                }
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-sm text-[#f2f0eb]"
              >
                <option value="hoodies">Hoodies</option>
                <option value="tshirts">T-Shirts & Tops</option>
                <option value="pants">Pants & Jeans</option>
                <option value="accessories">Accessories & Caps</option>
              </select>
            </div>

            <div>
              <label
                htmlFor="p-size"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Mărime
              </label>
              <input
                id="p-size"
                type="text"
                value={form.size}
                onChange={(e) => setForm((f) => ({ ...f, size: e.target.value }))}
                placeholder="ex. S/M, Oversized L"
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
              />
            </div>

            <div>
              <label
                htmlFor="p-stock"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Status stoc
              </label>
              <select
                id="p-stock"
                value={form.stock > 0 ? '1' : '0'}
                onChange={(e) =>
                  setForm((f) => ({ ...f, stock: Number(e.target.value) }))
                }
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-sm text-[#f2f0eb]"
              >
                <option value="1">Disponibil (1 of 1)</option>
                <option value="0">Sold Out (Arhivă)</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="p-meas"
              className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
            >
              Măsurători exacte (cm)
            </label>
            <input
              id="p-meas"
              type="text"
              value={form.measurements}
              onChange={(e) => setForm((f) => ({ ...f, measurements: e.target.value }))}
              placeholder="ex. Piept: 58 cm • Lungime: 68 cm"
              className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
            />
          </div>

          <div>
            <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-xs uppercase text-[#d1d5db]">
                Tehnici & detalii (apasă pentru selectare)
              </span>
              <div className="flex items-center gap-2">
                {manageTechMode && (
                  <button
                    type="button"
                    onClick={handleResetDefaultTechniques}
                    className="font-mono text-[10px] uppercase text-[#9ca3af] underline hover:text-[#f2f0eb]"
                  >
                    Resetează implicite
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setManageTechMode((prev) => !prev);
                    setRenamingTech(null);
                    setRenameTechValue('');
                  }}
                  className={`inline-flex items-center gap-1 border px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider ${
                    manageTechMode
                      ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
                      : 'border-[#333333] bg-[#141414] text-[#d1d5db] hover:border-[#f2f0eb]'
                  }`}
                >
                  <Edit3 className="h-3 w-3" aria-hidden="true" />
                  {manageTechMode ? 'Gata' : 'Editează lista'}
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {availableTechniques.map((tech) => {
                const active = form.techniques.some(
                  (t) => t.toLowerCase() === tech.toLowerCase()
                );
                const isRenamingThis = renamingTech === tech;

                if (manageTechMode && isRenamingThis) {
                  return (
                    <div
                      key={tech}
                      className="inline-flex items-center border border-[#f2f0eb] bg-[#080808]"
                    >
                      <input
                        type="text"
                        autoFocus
                        value={renameTechValue}
                        onChange={(e) => setRenameTechValue(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleRenameTechnique(tech, renameTechValue);
                          } else if (e.key === 'Escape') {
                            setRenamingTech(null);
                            setRenameTechValue('');
                          }
                        }}
                        aria-label={`Redenumește ${tech}`}
                        className="w-32 bg-transparent px-2 py-1 font-mono text-[11px] uppercase text-[#f2f0eb] focus:outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => handleRenameTechnique(tech, renameTechValue)}
                        aria-label="Salvează denumirea"
                        className="flex h-7 w-7 items-center justify-center border-l border-[#303030] bg-[#f2f0eb] text-[#080808]"
                      >
                        <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </div>
                  );
                }

                if (manageTechMode) {
                  return (
                    <div
                      key={tech}
                      className={`inline-flex items-center border font-mono text-[11px] uppercase ${
                        active
                          ? 'border-[#f2f0eb] bg-[#1f1f1f] text-[#f2f0eb]'
                          : 'border-[#303030] bg-[#141414] text-[#d1d5db]'
                      }`}
                    >
                      <span className="px-2.5 py-1">{tech}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setRenamingTech(tech);
                          setRenameTechValue(tech);
                        }}
                        aria-label={`Redenumește ${tech}`}
                        className="border-l border-[#303030] p-1.5 text-[#d1d5db] hover:text-[#f2f0eb]"
                      >
                        <Edit3 className="h-3 w-3" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteTechnique(tech)}
                        aria-label={`Șterge ${tech}`}
                        className="border-l border-[#303030] p-1.5 text-[#f87171] hover:bg-[#2a1212]"
                      >
                        <X className="h-3 w-3" aria-hidden="true" />
                      </button>
                    </div>
                  );
                }

                return (
                  <button
                    key={tech}
                    type="button"
                    onClick={() => toggleTechnique(tech)}
                    className={`border px-2.5 py-1 font-mono text-[11px] uppercase ${
                      active
                        ? 'border-[#f2f0eb] bg-[#f2f0eb] font-bold text-[#080808]'
                        : 'border-[#303030] bg-[#141414] text-[#d1d5db]'
                    }`}
                  >
                    {tech}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={customTechInput}
                onChange={(e) => setCustomTechInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddCustomTechnique();
                  }
                }}
                placeholder="Adaugă tehnică nouă (ex. bleached, lace-up, studded)..."
                aria-label="Adaugă tehnică nouă"
                className="min-h-9 flex-1 border border-[#303030] bg-[#080808] px-3 font-mono text-xs text-[#f2f0eb] placeholder:text-[#6b7280]"
              />
              <button
                type="button"
                onClick={handleAddCustomTechnique}
                className="inline-flex min-h-9 items-center gap-1 border border-[#404040] bg-[#141414] px-3 font-mono text-[11px] font-bold uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Adaugă
              </button>
            </div>
          </div>

          <div>
            <label
              htmlFor="p-desc"
              className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
            >
              Descriere piesă
            </label>
            <textarea
              id="p-desc"
              rows={3}
              value={form.description}
              onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
              placeholder="Descrie povestea piesei, culorile, tăieturile sau cum vine pe corp..."
              className="w-full border border-[#303030] bg-[#080808] p-3 text-[#f2f0eb]"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="p-mat"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Material
              </label>
              <input
                id="p-mat"
                type="text"
                value={form.material}
                onChange={(e) => setForm((f) => ({ ...f, material: e.target.value }))}
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
              />
            </div>
            <div>
              <label
                htmlFor="p-care"
                className="mb-1.5 block font-mono text-xs uppercase text-[#d1d5db]"
              >
                Instrucțiuni spălare
              </label>
              <input
                id="p-care"
                type="text"
                value={form.careInstructions}
                onChange={(e) =>
                  setForm((f) => ({ ...f, careInstructions: e.target.value }))
                }
                className="min-h-11 w-full border border-[#303030] bg-[#080808] px-3 text-[#f2f0eb]"
              />
            </div>
          </div>

          <div className="flex justify-end gap-3 border-t border-[#262626] pt-4">
            <button
              type="button"
              onClick={() => setProductModalOpen(false)}
              className="min-h-11 border border-[#333333] px-5 font-mono text-xs uppercase text-[#d1d5db]"
            >
              Anulează
            </button>
            <button
              type="submit"
              disabled={savingProduct || uploadingPhotos}
              className="min-h-11 border border-[#f2f0eb] bg-[#f2f0eb] px-6 font-mono text-xs font-bold uppercase tracking-widest text-[#080808] disabled:opacity-60"
            >
              {savingProduct
                ? 'Se salvează...'
                : editingProductId
                  ? 'Salvează modificările'
                  : 'Publică pe site'}
            </button>
          </div>
        </form>
      </ModalDialog>
    </div>
  );
}
