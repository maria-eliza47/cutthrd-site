'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  ADMIN_EMAILS,
  DEFAULT_ACCOUNTS,
  DEFAULT_SETTINGS,
  INITIAL_EVENTS,
  INITIAL_GALLERY,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
} from './seedData';
import {
  isSupabaseConfigured,
  supabase,
  uploadMediaAsset,
  uploadMediaImage,
} from './supabaseClient';
import { isVideoUrl } from './imageUtils';
import type {
  BrandEvent,
  Category,
  CategoryFilter,
  ContactMethod,
  DeliveryMethod,
  EventMediaItem,
  EventStatus,
  GalleryItem,
  Order,
  OrderItem,
  OrderStatus,
  Product,
  Review,
  StoreSettings,
  StoredAccount,
  User,
} from './types';

const STORAGE_KEY = 'cutthrd_store_v2';
const CART_KEY = 'cutthrd_cart_v2';
const FAVS_KEY = 'cutthrd_favs_v2';

export type SupabaseStatus = 'connected' | 'needs_sql' | 'demo';

export interface AdminUserEntry {
  email: string;
  displayName: string;
}

interface PersistedState {
  products: Product[];
  reviews: Review[];
  gallery: GalleryItem[];
  events: BrandEvent[];
  orders: Order[];
  cart: string[];
  favorites: string[];
  accounts: StoredAccount[];
  currentUser: User | null;
  settings: StoreSettings;
}

const DEFAULT_STATE: PersistedState = {
  products: INITIAL_PRODUCTS,
  reviews: INITIAL_REVIEWS,
  gallery: INITIAL_GALLERY,
  events: INITIAL_EVENTS,
  orders: [],
  cart: [],
  favorites: [],
  accounts: DEFAULT_ACCOUNTS,
  currentUser: null,
  settings: DEFAULT_SETTINGS,
};

function migrateCategory(rawCat: string): Category {
  if (rawCat === 'tops') return 'tshirts';
  if (rawCat === 'caps') return 'accessories';
  if (
    rawCat === 'hoodies' ||
    rawCat === 'tshirts' ||
    rawCat === 'pants' ||
    rawCat === 'accessories'
  ) {
    return rawCat;
  }
  return 'tshirts';
}

/* Row mappers between snake_case Supabase columns and camelCase TS interfaces */
function mapProductRow(row: Record<string, unknown>): Product {
  return {
    id: String(row.id),
    slug: String(row.slug),
    title: String(row.title),
    priceRon: Number(row.price_ron),
    category: migrateCategory(String(row.category)),
    size: String(row.size),
    measurements: String(row.measurements ?? ''),
    material: String(row.material ?? ''),
    careInstructions: String(row.care_instructions ?? ''),
    description: String(row.description ?? ''),
    techniques: Array.isArray(row.techniques) ? (row.techniques as string[]) : [],
    images: Array.isArray(row.images) ? (row.images as string[]) : [],
    stock: Number(row.stock ?? 0),
    isUnique: Boolean(row.is_unique ?? true),
    featured: Boolean(row.featured ?? false),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapGalleryRow(row: Record<string, unknown>): GalleryItem {
  return {
    id: String(row.id),
    image: String(row.image),
    caption: String(row.caption),
    tag: String(row.tag ?? 'LOOKBOOK'),
    productSlug: row.product_slug ? String(row.product_slug) : undefined,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapEventRow(row: Record<string, unknown>): BrandEvent {
  const rawMedia = Array.isArray(row.media) ? row.media : [];
  const media: EventMediaItem[] = rawMedia
    .filter(
      (m): m is Record<string, unknown> =>
        Boolean(m && typeof m === 'object' && 'url' in m)
    )
    .map((m) => {
      const url = String(m.url ?? '');
      const rawType = m.type;
      const type: 'image' | 'video' =
        rawType === 'video' || rawType === 'image'
          ? rawType
          : isVideoUrl(url)
            ? 'video'
            : 'image';
      return {
        url,
        type,
        caption: m.caption ? String(m.caption) : undefined,
      };
    })
    .filter((m) => m.url.length > 0);

  const status: EventStatus = row.status === 'past' ? 'past' : 'upcoming';
  return {
    id: String(row.id),
    title: String(row.title ?? ''),
    eventDate: String(row.event_date ?? ''),
    location: String(row.location ?? ''),
    status,
    description: String(row.description ?? ''),
    media,
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapReviewRow(row: Record<string, unknown>): Review {
  const rawRating = Number(row.rating ?? 5);
  const clampedRating = Math.min(5, Math.max(1, rawRating)) as 1 | 2 | 3 | 4 | 5;
  return {
    id: String(row.id),
    productId: String(row.product_id),
    authorName: String(row.author_name),
    rating: clampedRating,
    comment: String(row.comment),
    approved: Boolean(row.approved ?? true),
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapOrderRow(row: Record<string, unknown>): Order {
  return {
    id: String(row.id),
    orderNumber: String(row.order_number),
    userEmail: String(row.user_email ?? ''),
    customerName: String(row.customer_name),
    customerPhone: String(row.customer_phone),
    contactMethod: row.contact_method === 'phone' ? 'phone' : 'instagram',
    instagramHandle: row.instagram_handle ? String(row.instagram_handle) : undefined,
    deliveryMethod:
      row.delivery_method === 'courier_door' ? 'courier_door' : 'easybox',
    easyboxCity: row.easybox_city ? String(row.easybox_city) : undefined,
    easyboxName: row.easybox_name ? String(row.easybox_name) : undefined,
    easyboxAddress: row.easybox_address ? String(row.easybox_address) : undefined,
    deliveryCounty: row.delivery_county ? String(row.delivery_county) : undefined,
    deliveryCity: row.delivery_city ? String(row.delivery_city) : undefined,
    deliveryAddress: row.delivery_address ? String(row.delivery_address) : undefined,
    deliveryPostalCode: row.delivery_postal_code
      ? String(row.delivery_postal_code)
      : undefined,
    items: Array.isArray(row.items) ? (row.items as OrderItem[]) : [],
    subtotalRon: Number(row.subtotal_ron ?? 0),
    shippingRon: Number(row.shipping_ron ?? 0),
    totalRon: Number(row.total_ron ?? 0),
    paymentMethod: 'direct_confirmation',
    status: (row.status as OrderStatus) ?? 'pending_confirmation',
    createdAt: String(row.created_at ?? new Date().toISOString()),
  };
}

function mapSettingsRow(row: Record<string, unknown>): StoreSettings {
  return {
    shippingFeeRon: Number(row.shipping_fee_ron ?? DEFAULT_SETTINGS.shippingFeeRon),
    courierFeeRon: Number(row.courier_fee_ron ?? DEFAULT_SETTINGS.courierFeeRon),
    freeShippingThresholdRon: Number(
      row.free_shipping_threshold_ron ?? DEFAULT_SETTINGS.freeShippingThresholdRon
    ),
    announcementText: String(
      row.announcement_text ?? DEFAULT_SETTINGS.announcementText
    ),
    instagramUrl: String(row.instagram_url ?? DEFAULT_SETTINGS.instagramUrl),
    tiktokUrl: String(row.tiktok_url ?? DEFAULT_SETTINGS.tiktokUrl),
    contactEmail: String(row.contact_email ?? ''),
    requireReviewApproval: Boolean(row.require_review_approval ?? false),
  };
}

interface PlaceOrderInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  contactMethod: ContactMethod;
  instagramHandle?: string;
  deliveryMethod: DeliveryMethod;
  easyboxCity?: string;
  easyboxName?: string;
  easyboxAddress?: string;
  deliveryCounty?: string;
  deliveryCity?: string;
  deliveryAddress?: string;
  deliveryPostalCode?: string;
}

interface StoreContextValue {
  hydrated: boolean;
  supabaseStatus: SupabaseStatus;
  eventsTableReady: boolean;
  products: Product[];
  reviews: Review[];
  gallery: GalleryItem[];
  events: BrandEvent[];
  orders: Order[];
  cart: string[];
  cartProducts: Product[];
  favorites: string[];
  currentUser: User | null;
  adminUsers: AdminUserEntry[];
  settings: StoreSettings;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  menuDrawerOpen: boolean;
  setMenuDrawerOpen: (open: boolean) => void;
  selectedCategory: CategoryFilter;
  setSelectedCategory: (cat: CategoryFilter) => void;
  onlyAvailable: boolean;
  setOnlyAvailable: (val: boolean) => void;
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  activeFilterCount: number;
  resetFilters: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  uploadImage: (file: File, folder: 'products' | 'gallery') => Promise<string>;
  uploadMedia: (
    file: File,
    folder: 'products' | 'gallery' | 'events'
  ) => Promise<{ url: string; mediaType: 'image' | 'video' }>;
  addToCart: (productId: string) => boolean;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => Promise<void>;
  addProduct: (input: Omit<Product, 'id' | 'createdAt'>) => Promise<Product | null>;
  updateProduct: (id: string, patch: Partial<Product>) => Promise<void>;
  deleteProduct: (id: string) => Promise<void>;
  toggleProductStock: (id: string) => Promise<void>;
  addReview: (input: {
    productId: string;
    authorName: string;
    rating: 1 | 2 | 3 | 4 | 5;
    comment: string;
  }) => Promise<Review | null>;
  toggleReviewApproval: (id: string) => Promise<void>;
  deleteReview: (id: string) => Promise<void>;
  addGalleryItem: (
    input: Omit<GalleryItem, 'id' | 'createdAt'>
  ) => Promise<GalleryItem | null>;
  deleteGalleryItem: (id: string) => Promise<void>;
  addEvent: (
    input: Omit<BrandEvent, 'id' | 'createdAt'>
  ) => Promise<BrandEvent | null>;
  updateEvent: (id: string, patch: Partial<BrandEvent>) => Promise<void>;
  deleteEvent: (id: string) => Promise<void>;
  placeOrder: (
    input: PlaceOrderInput
  ) => Promise<{ ok: true; order: Order } | { ok: false; error: string }>;
  updateOrderStatus: (orderId: string, status: OrderStatus) => Promise<void>;
  deleteOrder: (orderId: string) => Promise<boolean>;
  updateSettings: (patch: Partial<StoreSettings>) => Promise<void>;
  signIn: (
    email: string,
    password: string
  ) => Promise<{ ok: true; user: User } | { ok: false; error: string }>;
  signUp: (
    name: string,
    email: string,
    password: string
  ) => Promise<
    | { ok: true; user?: User; needsEmailConfirmation?: boolean }
    | { ok: false; error: string }
  >;
  signOut: () => Promise<void>;
  loginAsDemoAdmin: (who: 'alina' | 'maria') => void;
  addAdminUser: (
    email: string,
    displayName: string
  ) => Promise<{ ok: boolean; error?: string }>;
  removeAdminUser: (email: string) => Promise<void>;
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [supabaseStatus, setSupabaseStatus] = useState<SupabaseStatus>(
    isSupabaseConfigured ? 'needs_sql' : 'demo'
  );
  const [eventsTableReady, setEventsTableReady] = useState(true);
  const [adminUsers, setAdminUsers] = useState<AdminUserEntry[]>([
    { email: 'blapivus@gmail.com', displayName: 'Maria' },
    { email: 'calinoiualina9@gmail.com', displayName: 'Alina' },
  ]);

  const [cartOpen, setCartOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);
  const [searchTerm, setSearchTerm] = useState<string>('');

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3400);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

  const syncUserFromSupabaseSession = useCallback(
    async (
      sessionUser: { id: string; email?: string; user_metadata?: Record<string, unknown> } | null
    ) => {
      if (!supabase || !sessionUser) {
        setState((prev) => ({ ...prev, currentUser: null, orders: [] }));
        return;
      }

      const email = (sessionUser.email ?? '').toLowerCase();
      const { data: adminRow } = await supabase
        .from('admin_users')
        .select('email, display_name')
        .ilike('email', email)
        .maybeSingle();

      const isAdmin = Boolean(adminRow);
      const user: User = {
        id: sessionUser.id,
        name: String(
          sessionUser.user_metadata?.full_name ??
            adminRow?.display_name ??
            email.split('@')[0]
        ),
        email,
        role: isAdmin ? 'admin' : 'customer',
      };

      const [ordersRes, favsRes, adminsRes] = await Promise.all([
        supabase
          .from('orders')
          .select('*')
          .order('created_at', { ascending: false }),
        supabase
          .from('favorites')
          .select('product_id')
          .eq('user_id', sessionUser.id),
        isAdmin
          ? supabase
              .from('admin_users')
              .select('email, display_name')
              .order('created_at', { ascending: true })
          : Promise.resolve({ data: null }),
      ]);

      if (adminsRes.data) {
        setAdminUsers(
          adminsRes.data.map((r: Record<string, unknown>) => ({
            email: String(r.email),
            displayName: String(r.display_name),
          }))
        );
      }

      setState((prev) => ({
        ...prev,
        currentUser: user,
        orders: ordersRes.data
          ? ordersRes.data.map((r) => mapOrderRow(r as Record<string, unknown>))
          : prev.orders,
        favorites: favsRes.data
          ? Array.from(
              new Set([
                ...prev.favorites,
                ...favsRes.data.map((f: Record<string, unknown>) =>
                  String(f.product_id)
                ),
              ])
            )
          : prev.favorites,
      }));
    },
    []
  );

  // Initial load (Supabase when ready, otherwise localStorage demo)
  useEffect(() => {
    let active = true;

    const loadInitial = async () => {
      // Load local cart & favorites first
      let localCart: string[] = [];
      let localFavs: string[] = [];
      try {
        const cRaw = window.localStorage.getItem(CART_KEY);
        if (cRaw) localCart = JSON.parse(cRaw) as string[];
        const fRaw = window.localStorage.getItem(FAVS_KEY);
        if (fRaw) localFavs = JSON.parse(fRaw) as string[];
      } catch {
        // Ignore malformed localStorage
      }

      if (isSupabaseConfigured && supabase) {
        const [prodRes, galRes, evRes, revRes, setRes, sessRes] = await Promise.all([
          supabase
            .from('products')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('gallery_items')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('events')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase
            .from('reviews')
            .select('*')
            .order('created_at', { ascending: false }),
          supabase.from('store_settings').select('*').eq('id', 1).maybeSingle(),
          supabase.auth.getSession(),
        ]);

        if (!active) return;

        if (!prodRes.error) {
          setSupabaseStatus('connected');
          setEventsTableReady(!evRes.error);
          setState((prev) => ({
            ...prev,
            products: (prodRes.data ?? []).map((r) =>
              mapProductRow(r as Record<string, unknown>)
            ),
            gallery: (galRes.data ?? []).map((r) =>
              mapGalleryRow(r as Record<string, unknown>)
            ),
            events: !evRes.error
              ? (evRes.data ?? []).map((r) =>
                  mapEventRow(r as Record<string, unknown>)
                )
              : prev.events,
            reviews: (revRes.data ?? []).map((r) =>
              mapReviewRow(r as Record<string, unknown>)
            ),
            settings: setRes.data
              ? mapSettingsRow(setRes.data as Record<string, unknown>)
              : DEFAULT_SETTINGS,
            cart: Array.isArray(localCart) ? localCart : [],
            favorites: Array.isArray(localFavs) ? localFavs : [],
          }));

          await syncUserFromSupabaseSession(sessRes.data.session?.user ?? null);
          setHydrated(true);
          return;
        } else {
          // Supabase keys exist, but schema.sql hasn't been executed yet
          setSupabaseStatus('needs_sql');
        }
      } else {
        setSupabaseStatus('demo');
      }

      // Fallback to localStorage demo data
      try {
        const raw = window.localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw) as Partial<PersistedState>;
          const loadedProducts =
            Array.isArray(parsed.products) && parsed.products.length > 0
              ? parsed.products.map((p) => ({
                  ...p,
                  category: migrateCategory(p.category as string),
                }))
              : INITIAL_PRODUCTS;
          setState({
            products: loadedProducts,
            reviews: Array.isArray(parsed.reviews) ? parsed.reviews : INITIAL_REVIEWS,
            gallery:
              Array.isArray(parsed.gallery) && parsed.gallery.length > 0
                ? parsed.gallery
                : INITIAL_GALLERY,
            events: Array.isArray(parsed.events) ? parsed.events : INITIAL_EVENTS,
            orders: Array.isArray(parsed.orders) ? parsed.orders : [],
            cart: Array.isArray(parsed.cart) ? parsed.cart : localCart,
            favorites: Array.isArray(parsed.favorites) ? parsed.favorites : localFavs,
            accounts:
              Array.isArray(parsed.accounts) && parsed.accounts.length > 0
                ? parsed.accounts
                : DEFAULT_ACCOUNTS,
            currentUser: parsed.currentUser ?? null,
            settings: parsed.settings
              ? {
                  ...DEFAULT_SETTINGS,
                  ...parsed.settings,
                  contactEmail:
                    parsed.settings.contactEmail === 'contact@cutthrd.com'
                      ? ''
                      : (parsed.settings.contactEmail ?? ''),
                }
              : DEFAULT_SETTINGS,
          });
        } else {
          setState((prev) => ({ ...prev, cart: localCart, favorites: localFavs }));
        }
      } catch {
        // Fallback default
      } finally {
        if (active) setHydrated(true);
      }
    };

    void loadInitial();

    if (isSupabaseConfigured && supabase) {
      const {
        data: { subscription },
      } = supabase.auth.onAuthStateChange((_event, session) => {
        void syncUserFromSupabaseSession(session?.user ?? null);
      });
      return () => {
        active = false;
        subscription.unsubscribe();
      };
    }

    return () => {
      active = false;
    };
  }, [syncUserFromSupabaseSession]);

  // Persist cart & favorites always; persist full state in non-connected demo mode
  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(CART_KEY, JSON.stringify(state.cart));
      window.localStorage.setItem(FAVS_KEY, JSON.stringify(state.favorites));
      if (supabaseStatus !== 'connected') {
        window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
      }
    } catch {
      // Ignore quota exceeded errors
    }
  }, [state, hydrated, supabaseStatus]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedCategory !== 'all') count += 1;
    if (onlyAvailable) count += 1;
    return count;
  }, [selectedCategory, onlyAvailable]);

  const resetFilters = useCallback(() => {
    setSelectedCategory('all');
    setOnlyAvailable(false);
    setSearchTerm('');
  }, []);

  const uploadImage = useCallback(
    async (file: File, folder: 'products' | 'gallery') => {
      return uploadMediaImage(file, folder, supabaseStatus === 'connected');
    },
    [supabaseStatus]
  );

  const uploadMedia = useCallback(
    async (file: File, folder: 'products' | 'gallery' | 'events') => {
      return uploadMediaAsset(file, folder, supabaseStatus === 'connected');
    },
    [supabaseStatus]
  );

  const addToCart = useCallback(
    (productId: string) => {
      const prod = state.products.find((p) => p.id === productId);
      if (!prod || prod.stock <= 0) {
        showToast('Această piesă unicat este deja SOLD OUT.');
        return false;
      }
      if (state.cart.includes(productId)) {
        setCartOpen(true);
        showToast('Piesa este deja în coșul tău (unicat 1 of 1).');
        return true;
      }
      setState((prev) => ({
        ...prev,
        cart: [...prev.cart, productId],
      }));
      setCartOpen(true);
      showToast(`Adăugat în coș: ${prod.title}`);
      return true;
    },
    [state.products, state.cart, showToast]
  );

  const removeFromCart = useCallback((productId: string) => {
    setState((prev) => ({
      ...prev,
      cart: prev.cart.filter((id) => id !== productId),
    }));
  }, []);

  const clearCart = useCallback(() => {
    setState((prev) => ({ ...prev, cart: [] }));
  }, []);

  const toggleFavorite = useCallback(
    async (productId: string) => {
      const exists = state.favorites.includes(productId);
      setState((prev) => ({
        ...prev,
        favorites: exists
          ? prev.favorites.filter((id) => id !== productId)
          : [...prev.favorites, productId],
      }));
      showToast(exists ? 'Scos de la favorite.' : 'Salvat la favorite.');

      if (supabaseStatus === 'connected' && supabase && state.currentUser) {
        if (exists) {
          await supabase
            .from('favorites')
            .delete()
            .eq('user_id', state.currentUser.id)
            .eq('product_id', productId);
        } else {
          await supabase.from('favorites').upsert({
            user_id: state.currentUser.id,
            product_id: productId,
          });
        }
      }
    },
    [state.favorites, state.currentUser, supabaseStatus, showToast]
  );

  const addProduct = useCallback(
    async (input: Omit<Product, 'id' | 'createdAt'>): Promise<Product | null> => {
      if (supabaseStatus === 'connected' && supabase) {
        const { data, error } = await supabase
          .from('products')
          .insert({
            slug: input.slug,
            title: input.title,
            price_ron: input.priceRon,
            category: input.category,
            size: input.size,
            measurements: input.measurements,
            material: input.material,
            care_instructions: input.careInstructions,
            description: input.description,
            techniques: input.techniques,
            images: input.images,
            stock: input.stock,
            is_unique: input.isUnique,
            featured: input.featured ?? false,
          })
          .select('*')
          .single();

        if (error || !data) {
          showToast(`Eroare Supabase: ${error?.message ?? 'nu s-a putut salva'}`);
          return null;
        }
        const created = mapProductRow(data as Record<string, unknown>);
        setState((prev) => ({ ...prev, products: [created, ...prev.products] }));
        return created;
      }

      const newProduct: Product = {
        ...input,
        id: `prod-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, products: [newProduct, ...prev.products] }));
      return newProduct;
    },
    [supabaseStatus, showToast]
  );

  const updateProduct = useCallback(
    async (id: string, patch: Partial<Product>) => {
      if (supabaseStatus === 'connected' && supabase) {
        const dbPatch: Record<string, unknown> = {};
        if (patch.title !== undefined) dbPatch.title = patch.title;
        if (patch.priceRon !== undefined) dbPatch.price_ron = patch.priceRon;
        if (patch.category !== undefined) dbPatch.category = patch.category;
        if (patch.size !== undefined) dbPatch.size = patch.size;
        if (patch.measurements !== undefined) dbPatch.measurements = patch.measurements;
        if (patch.material !== undefined) dbPatch.material = patch.material;
        if (patch.careInstructions !== undefined)
          dbPatch.care_instructions = patch.careInstructions;
        if (patch.description !== undefined) dbPatch.description = patch.description;
        if (patch.techniques !== undefined) dbPatch.techniques = patch.techniques;
        if (patch.images !== undefined) dbPatch.images = patch.images;
        if (patch.stock !== undefined) dbPatch.stock = patch.stock;

        const { error } = await supabase.from('products').update(dbPatch).eq('id', id);
        if (error) {
          showToast(`Eroare Supabase: ${error.message}`);
          return;
        }
      }

      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      }));
    },
    [supabaseStatus, showToast]
  );

  const deleteProduct = useCallback(
    async (id: string) => {
      if (supabaseStatus === 'connected' && supabase) {
        const { error } = await supabase.from('products').delete().eq('id', id);
        if (error) {
          showToast(`Eroare Supabase: ${error.message}`);
          return;
        }
      }
      setState((prev) => ({
        ...prev,
        products: prev.products.filter((p) => p.id !== id),
        cart: prev.cart.filter((cid) => cid !== id),
        favorites: prev.favorites.filter((fid) => fid !== id),
      }));
    },
    [supabaseStatus, showToast]
  );

  const toggleProductStock = useCallback(
    async (id: string) => {
      const target = state.products.find((p) => p.id === id);
      if (!target) return;
      const nextStock = target.stock > 0 ? 0 : 1;
      await updateProduct(id, { stock: nextStock });
    },
    [state.products, updateProduct]
  );

  const addReview = useCallback(
    async (input: {
      productId: string;
      authorName: string;
      rating: 1 | 2 | 3 | 4 | 5;
      comment: string;
    }): Promise<Review | null> => {
      if (supabaseStatus === 'connected' && supabase) {
        const { data, error } = await supabase
          .from('reviews')
          .insert({
            product_id: input.productId,
            user_id: state.currentUser?.id ?? null,
            author_name: input.authorName.trim(),
            rating: input.rating,
            comment: input.comment.trim(),
            approved: !state.settings.requireReviewApproval,
          })
          .select('*')
          .single();

        if (error || !data) {
          showToast(`Eroare la trimiterea recenziei: ${error?.message ?? ''}`);
          return null;
        }
        const created = mapReviewRow(data as Record<string, unknown>);
        setState((prev) => ({ ...prev, reviews: [created, ...prev.reviews] }));
        return created;
      }

      const review: Review = {
        id: `rev-${Date.now()}`,
        productId: input.productId,
        authorName: input.authorName.trim(),
        authorEmail: state.currentUser?.email,
        rating: input.rating,
        comment: input.comment.trim(),
        approved: !state.settings.requireReviewApproval,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, reviews: [review, ...prev.reviews] }));
      return review;
    },
    [supabaseStatus, state.currentUser, state.settings.requireReviewApproval, showToast]
  );

  const toggleReviewApproval = useCallback(
    async (id: string) => {
      const target = state.reviews.find((r) => r.id === id);
      if (!target) return;
      const nextApproved = !target.approved;

      if (supabaseStatus === 'connected' && supabase) {
        const { error } = await supabase
          .from('reviews')
          .update({ approved: nextApproved })
          .eq('id', id);
        if (error) {
          showToast(`Eroare Supabase: ${error.message}`);
          return;
        }
      }

      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.map((r) =>
          r.id === id ? { ...r, approved: nextApproved } : r
        ),
      }));
    },
    [state.reviews, supabaseStatus, showToast]
  );

  const deleteReview = useCallback(
    async (id: string) => {
      if (supabaseStatus === 'connected' && supabase) {
        const { error } = await supabase.from('reviews').delete().eq('id', id);
        if (error) {
          showToast(`Eroare Supabase: ${error.message}`);
          return;
        }
      }
      setState((prev) => ({
        ...prev,
        reviews: prev.reviews.filter((r) => r.id !== id),
      }));
    },
    [supabaseStatus, showToast]
  );

  const addGalleryItem = useCallback(
    async (
      input: Omit<GalleryItem, 'id' | 'createdAt'>
    ): Promise<GalleryItem | null> => {
      if (supabaseStatus === 'connected' && supabase) {
        const { data, error } = await supabase
          .from('gallery_items')
          .insert({
            image: input.image,
            caption: input.caption,
            tag: input.tag,
            product_slug: input.productSlug ?? null,
          })
          .select('*')
          .single();

        if (error || !data) {
          showToast(`Eroare Supabase: ${error?.message ?? 'upload galerie eșuat'}`);
          return null;
        }
        const created = mapGalleryRow(data as Record<string, unknown>);
        setState((prev) => ({ ...prev, gallery: [created, ...prev.gallery] }));
        return created;
      }

      const item: GalleryItem = {
        ...input,
        id: `gal-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, gallery: [item, ...prev.gallery] }));
      return item;
    },
    [supabaseStatus, showToast]
  );

  const deleteGalleryItem = useCallback(
    async (id: string) => {
      if (supabaseStatus === 'connected' && supabase) {
        const { error } = await supabase.from('gallery_items').delete().eq('id', id);
        if (error) {
          showToast(`Eroare Supabase: ${error.message}`);
          return;
        }
      }
      setState((prev) => ({
        ...prev,
        gallery: prev.gallery.filter((g) => g.id !== id),
      }));
    },
    [supabaseStatus, showToast]
  );

  const addEvent = useCallback(
    async (
      input: Omit<BrandEvent, 'id' | 'createdAt'>
    ): Promise<BrandEvent | null> => {
      if (supabaseStatus === 'connected' && supabase) {
        if (!eventsTableReady) {
          showToast(
            'Rulează mai întâi supabase/events_migration.sql în Supabase SQL Editor.'
          );
          return null;
        }
        const { data, error } = await supabase
          .from('events')
          .insert({
            title: input.title,
            event_date: input.eventDate,
            location: input.location,
            status: input.status,
            description: input.description,
            media: input.media,
          })
          .select('*')
          .single();

        if (error || !data) {
          showToast(`Eroare Supabase: ${error?.message ?? 'salvare eveniment eșuată'}`);
          return null;
        }
        const created = mapEventRow(data as Record<string, unknown>);
        setState((prev) => ({ ...prev, events: [created, ...prev.events] }));
        return created;
      }

      const ev: BrandEvent = {
        ...input,
        id: `ev-${Date.now()}`,
        createdAt: new Date().toISOString(),
      };
      setState((prev) => ({ ...prev, events: [ev, ...prev.events] }));
      return ev;
    },
    [supabaseStatus, eventsTableReady, showToast]
  );

  const updateEvent = useCallback(
    async (id: string, patch: Partial<BrandEvent>) => {
      if (supabaseStatus === 'connected' && supabase) {
        if (!eventsTableReady) {
          showToast(
            'Rulează mai întâi supabase/events_migration.sql în Supabase SQL Editor.'
          );
          return;
        }
        const dbPatch: Record<string, unknown> = {};
        if (patch.title !== undefined) dbPatch.title = patch.title;
        if (patch.eventDate !== undefined) dbPatch.event_date = patch.eventDate;
        if (patch.location !== undefined) dbPatch.location = patch.location;
        if (patch.status !== undefined) dbPatch.status = patch.status;
        if (patch.description !== undefined) dbPatch.description = patch.description;
        if (patch.media !== undefined) dbPatch.media = patch.media;

        const { error } = await supabase.from('events').update(dbPatch).eq('id', id);
        if (error) {
          showToast(`Eroare Supabase: ${error.message}`);
          return;
        }
      }

      setState((prev) => ({
        ...prev,
        events: prev.events.map((ev) => (ev.id === id ? { ...ev, ...patch } : ev)),
      }));
    },
    [supabaseStatus, eventsTableReady, showToast]
  );

  const deleteEvent = useCallback(
    async (id: string) => {
      if (supabaseStatus === 'connected' && supabase) {
        if (!eventsTableReady) {
          showToast(
            'Rulează mai întâi supabase/events_migration.sql în Supabase SQL Editor.'
          );
          return;
        }
        const { error } = await supabase.from('events').delete().eq('id', id);
        if (error) {
          showToast(`Eroare Supabase: ${error.message}`);
          return;
        }
      }
      setState((prev) => ({
        ...prev,
        events: prev.events.filter((ev) => ev.id !== id),
      }));
    },
    [supabaseStatus, eventsTableReady, showToast]
  );

  const placeOrder = useCallback(
    async (
      input: PlaceOrderInput
    ): Promise<{ ok: true; order: Order } | { ok: false; error: string }> => {
      const itemsInCart = state.cart
        .map((id) => state.products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p));

      if (itemsInCart.length === 0) {
        return { ok: false, error: 'Coșul este gol.' };
      }

      if (supabaseStatus === 'connected' && supabase) {
        const { data, error } = await supabase.rpc('place_cutthrd_order', {
          p_customer_name: input.customerName,
          p_customer_email: input.customerEmail,
          p_customer_phone: input.customerPhone,
          p_delivery_method: input.deliveryMethod,
          p_easybox_city: input.easyboxCity ?? null,
          p_easybox_name: input.easyboxName ?? null,
          p_easybox_address: input.easyboxAddress ?? null,
          p_delivery_county: input.deliveryCounty ?? null,
          p_delivery_city: input.deliveryCity ?? null,
          p_delivery_address: input.deliveryAddress ?? null,
          p_delivery_postal_code: input.deliveryPostalCode ?? null,
          p_product_ids: itemsInCart.map((i) => i.id),
          p_contact_method: input.contactMethod,
          p_instagram_handle: input.instagramHandle ?? null,
        });

        if (error || !data) {
          return {
            ok: false,
            error: error?.message ?? 'Nu am putut finaliza comanda.',
          };
        }

        const order = mapOrderRow(data as Record<string, unknown>);
        const soldIds = new Set(itemsInCart.map((i) => i.id));

        setState((prev) => ({
          ...prev,
          products: prev.products.map((p) =>
            soldIds.has(p.id) ? { ...p, stock: Math.max(0, p.stock - 1) } : p
          ),
          orders: [order, ...prev.orders],
          cart: [],
        }));
        return { ok: true, order };
      }

      // Local demo fallback
      const unavailable = itemsInCart.find((p) => p.stock <= 0);
      if (unavailable) {
        return {
          ok: false,
          error: `Piesa „${unavailable.title}” tocmai a fost vândută (1 of 1).`,
        };
      }

      const subtotalRon = itemsInCart.reduce((sum, p) => sum + p.priceRon, 0);
      const baseFee =
        input.deliveryMethod === 'courier_door'
          ? state.settings.courierFeeRon
          : state.settings.shippingFeeRon;
      const shippingRon =
        subtotalRon >= state.settings.freeShippingThresholdRon ? 0 : baseFee;
      const totalRon = subtotalRon + shippingRon;

      const order: Order = {
        id: `ord-${Date.now()}`,
        orderNumber: `CT-${Math.floor(100000 + Math.random() * 900000)}`,
        userEmail: input.customerEmail.trim().toLowerCase(),
        customerName: input.customerName.trim(),
        customerPhone: input.customerPhone.trim(),
        contactMethod: input.contactMethod,
        instagramHandle: input.instagramHandle?.trim() || undefined,
        deliveryMethod: input.deliveryMethod,
        easyboxCity: input.easyboxCity?.trim(),
        easyboxName: input.easyboxName?.trim(),
        easyboxAddress: input.easyboxAddress?.trim(),
        deliveryCounty: input.deliveryCounty?.trim(),
        deliveryCity: input.deliveryCity?.trim(),
        deliveryAddress: input.deliveryAddress?.trim(),
        deliveryPostalCode: input.deliveryPostalCode?.trim(),
        items: itemsInCart.map((p) => ({
          productId: p.id,
          slug: p.slug,
          title: p.title,
          priceRon: p.priceRon,
          image: p.images[0] ?? '/images/cutthrd-logo.png',
          size: p.size,
        })),
        subtotalRon,
        shippingRon,
        totalRon,
        paymentMethod: 'direct_confirmation',
        status: 'pending_confirmation',
        createdAt: new Date().toISOString(),
      };

      const soldIds = new Set(itemsInCart.map((i) => i.id));
      setState((prev) => ({
        ...prev,
        products: prev.products.map((p) =>
          soldIds.has(p.id) ? { ...p, stock: Math.max(0, p.stock - 1) } : p
        ),
        orders: [order, ...prev.orders],
        cart: [],
      }));

      return { ok: true, order };
    },
    [state.cart, state.products, state.settings, supabaseStatus]
  );

  const updateOrderStatus = useCallback(
    async (orderId: string, status: OrderStatus) => {
      if (supabaseStatus === 'connected' && supabase) {
        const { error } = await supabase
          .from('orders')
          .update({ status })
          .eq('id', orderId);
        if (error) {
          showToast(`Eroare Supabase: ${error.message}`);
          return;
        }
      }
      setState((prev) => ({
        ...prev,
        orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
      }));
    },
    [supabaseStatus, showToast]
  );

  const deleteOrder = useCallback(
    async (orderId: string): Promise<boolean> => {
      if (supabaseStatus === 'connected' && supabase) {
        const { error } = await supabase
          .from('orders')
          .delete()
          .eq('id', orderId);
        if (error) {
          showToast(`Eroare Supabase: ${error.message}`);
          return false;
        }
      }
      setState((prev) => ({
        ...prev,
        orders: prev.orders.filter((o) => o.id !== orderId),
      }));
      return true;
    },
    [supabaseStatus, showToast]
  );

  const updateSettings = useCallback(
    async (patch: Partial<StoreSettings>) => {
      const merged = { ...state.settings, ...patch };
      if (supabaseStatus === 'connected' && supabase) {
        const { error } = await supabase.from('store_settings').upsert({
          id: 1,
          shipping_fee_ron: merged.shippingFeeRon,
          courier_fee_ron: merged.courierFeeRon,
          free_shipping_threshold_ron: merged.freeShippingThresholdRon,
          announcement_text: merged.announcementText,
          instagram_url: merged.instagramUrl,
          tiktok_url: merged.tiktokUrl,
          contact_email: merged.contactEmail,
          require_review_approval: merged.requireReviewApproval,
        });
        if (error) {
          showToast(`Eroare Supabase: ${error.message}`);
          return;
        }
      }
      setState((prev) => ({ ...prev, settings: merged }));
    },
    [state.settings, supabaseStatus, showToast]
  );

  const signIn = useCallback(
    async (
      email: string,
      password: string
    ): Promise<{ ok: true; user: User } | { ok: false; error: string }> => {
      const normalized = email.trim().toLowerCase();

      if (supabaseStatus === 'connected' && supabase) {
        const { data, error } = await supabase.auth.signInWithPassword({
          email: normalized,
          password,
        });
        if (error || !data.user) {
          return {
            ok: false,
            error:
              error?.message === 'Invalid login credentials'
                ? 'Email sau parolă incorectă (sau contul nu este încă creat).'
                : error?.message ?? 'Nu ne-am putut conecta.',
          };
        }

        const { data: adminRow } = await supabase
          .from('admin_users')
          .select('email, display_name')
          .ilike('email', normalized)
          .maybeSingle();

        const user: User = {
          id: data.user.id,
          name: String(
            data.user.user_metadata?.full_name ??
              adminRow?.display_name ??
              normalized.split('@')[0]
          ),
          email: normalized,
          role: adminRow ? 'admin' : 'customer',
        };
        await syncUserFromSupabaseSession(data.user);
        setAuthModalOpen(false);
        showToast(`Bine ai revenit, ${user.name}!`);
        return { ok: true, user };
      }

      const found = state.accounts.find((a) => a.email.toLowerCase() === normalized);
      if (!found || found.password !== password) {
        return { ok: false, error: 'Email sau parolă incorectă.' };
      }
      const user: User = {
        id: found.id,
        name: found.name,
        email: found.email,
        role: ADMIN_EMAILS.includes(found.email.toLowerCase()) ? 'admin' : 'customer',
      };
      setState((prev) => ({ ...prev, currentUser: user }));
      setAuthModalOpen(false);
      showToast(`Bine ai revenit, ${user.name}!`);
      return { ok: true, user };
    },
    [supabaseStatus, state.accounts, syncUserFromSupabaseSession, showToast]
  );

  const signUp = useCallback(
    async (
      name: string,
      email: string,
      password: string
    ): Promise<
      | { ok: true; user?: User; needsEmailConfirmation?: boolean }
      | { ok: false; error: string }
    > => {
      const normalized = email.trim().toLowerCase();

      if (supabaseStatus === 'connected' && supabase) {
        const { data, error } = await supabase.auth.signUp({
          email: normalized,
          password,
          options: {
            data: { full_name: name.trim() },
          },
        });
        if (error) {
          return { ok: false, error: error.message };
        }
        if (!data.session && data.user) {
          return { ok: true, needsEmailConfirmation: true };
        }
        if (data.user) {
          await syncUserFromSupabaseSession(data.user);
          setAuthModalOpen(false);
          showToast(`Cont creat! Bine ai venit la CUTTHRD, ${name.trim()}.`);
          return { ok: true };
        }
        return { ok: false, error: 'Nu am putut crea contul.' };
      }

      if (state.accounts.some((a) => a.email.toLowerCase() === normalized)) {
        return { ok: false, error: 'Există deja un cont cu acest email.' };
      }
      const role: 'admin' | 'customer' = ADMIN_EMAILS.includes(normalized)
        ? 'admin'
        : 'customer';
      const newAccount: StoredAccount = {
        id: `usr-${Date.now()}`,
        name: name.trim(),
        email: normalized,
        password,
        role,
      };
      const user: User = {
        id: newAccount.id,
        name: newAccount.name,
        email: newAccount.email,
        role,
      };
      setState((prev) => ({
        ...prev,
        accounts: [...prev.accounts, newAccount],
        currentUser: user,
      }));
      setAuthModalOpen(false);
      showToast(`Cont creat! Bine ai venit la CUTTHRD, ${user.name}.`);
      return { ok: true, user };
    },
    [supabaseStatus, state.accounts, syncUserFromSupabaseSession, showToast]
  );

  const signOut = useCallback(async () => {
    if (supabaseStatus === 'connected' && supabase) {
      await supabase.auth.signOut();
    }
    setState((prev) => ({ ...prev, currentUser: null }));
    showToast('Te-ai deconectat.');
  }, [supabaseStatus, showToast]);

  const loginAsDemoAdmin = useCallback(
    (who: 'alina' | 'maria') => {
      const targetEmail =
        who === 'alina' ? 'calinoiualina9@gmail.com' : 'maria@cutthrd.com';
      const acc = state.accounts.find((a) => a.email === targetEmail) ?? DEFAULT_ACCOUNTS[0];
      const user: User = {
        id: acc.id,
        name: acc.name,
        email: acc.email,
        role: 'admin',
      };
      setState((prev) => ({ ...prev, currentUser: user }));
      setAuthModalOpen(false);
      showToast(`Conectată ca Admin (Demo): ${user.name}`);
    },
    [state.accounts, showToast]
  );

  const addAdminUser = useCallback(
    async (email: string, displayName: string) => {
      const cleanEmail = email.trim().toLowerCase();
      const cleanName = displayName.trim() || cleanEmail.split('@')[0];
      if (!cleanEmail.includes('@')) {
        return { ok: false, error: 'Introdu un email valid.' };
      }

      if (supabaseStatus === 'connected' && supabase) {
        const { error } = await supabase
          .from('admin_users')
          .upsert({ email: cleanEmail, display_name: cleanName });
        if (error) {
          return { ok: false, error: error.message };
        }
      }

      setAdminUsers((prev) => {
        if (prev.some((a) => a.email.toLowerCase() === cleanEmail)) return prev;
        return [...prev, { email: cleanEmail, displayName: cleanName }];
      });
      return { ok: true };
    },
    [supabaseStatus]
  );

  const removeAdminUser = useCallback(
    async (email: string) => {
      const clean = email.trim().toLowerCase();
      if (state.currentUser?.email.toLowerCase() === clean) {
        showToast('Nu îți poți șterge propriul email cât ești conectată.');
        return;
      }
      if (supabaseStatus === 'connected' && supabase) {
        const { error } = await supabase
          .from('admin_users')
          .delete()
          .ilike('email', clean);
        if (error) {
          showToast(`Eroare Supabase: ${error.message}`);
          return;
        }
      }
      setAdminUsers((prev) => prev.filter((a) => a.email.toLowerCase() !== clean));
      showToast('Admin eliminat.');
    },
    [state.currentUser?.email, supabaseStatus, showToast]
  );

  const resetDemoData = useCallback(() => {
    setState(DEFAULT_STATE);
    showToast('Datele demo au fost resetate la starea inițială.');
  }, [showToast]);

  const cartProducts = state.cart
    .map((id) => state.products.find((p) => p.id === id))
    .filter((p): p is Product => Boolean(p));

  return (
    <StoreContext.Provider
      value={{
        hydrated,
        supabaseStatus,
        eventsTableReady,
        products: state.products,
        reviews: state.reviews,
        gallery: state.gallery,
        events: state.events,
        orders: state.orders,
        cart: state.cart,
        cartProducts,
        favorites: state.favorites,
        currentUser: state.currentUser,
        adminUsers,
        settings: state.settings,
        cartOpen,
        setCartOpen,
        authModalOpen,
        setAuthModalOpen,
        menuDrawerOpen,
        setMenuDrawerOpen,
        selectedCategory,
        setSelectedCategory,
        onlyAvailable,
        setOnlyAvailable,
        searchTerm,
        setSearchTerm,
        activeFilterCount,
        resetFilters,
        toastMessage,
        showToast,
        uploadImage,
        uploadMedia,
        addToCart,
        removeFromCart,
        clearCart,
        toggleFavorite,
        addProduct,
        updateProduct,
        deleteProduct,
        toggleProductStock,
        addReview,
        toggleReviewApproval,
        deleteReview,
        addGalleryItem,
        deleteGalleryItem,
        addEvent,
        updateEvent,
        deleteEvent,
        placeOrder,
        updateOrderStatus,
        deleteOrder,
        updateSettings,
        signIn,
        signUp,
        signOut,
        loginAsDemoAdmin,
        addAdminUser,
        removeAdminUser,
        resetDemoData,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used within a StoreProvider');
  }
  return ctx;
}
