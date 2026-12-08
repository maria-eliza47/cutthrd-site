'use client';

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import {
  ADMIN_EMAILS,
  DEFAULT_ACCOUNTS,
  DEFAULT_SETTINGS,
  INITIAL_GALLERY,
  INITIAL_PRODUCTS,
  INITIAL_REVIEWS,
} from './seedData';
import type {
  Category,
  CategoryFilter,
  DeliveryMethod,
  GalleryItem,
  Order,
  OrderStatus,
  Product,
  Review,
  SortOption,
  StoreSettings,
  StoredAccount,
  User,
} from './types';

const STORAGE_KEY = 'cutthrd_store_v2';

interface PersistedState {
  products: Product[];
  reviews: Review[];
  gallery: GalleryItem[];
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

interface PlaceOrderInput {
  customerName: string;
  customerEmail: string;
  customerPhone: string;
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
  products: Product[];
  reviews: Review[];
  gallery: GalleryItem[];
  orders: Order[];
  cart: string[];
  cartProducts: Product[];
  favorites: string[];
  currentUser: User | null;
  settings: StoreSettings;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  menuDrawerOpen: boolean;
  setMenuDrawerOpen: (open: boolean) => void;
  selectedCategory: CategoryFilter;
  setSelectedCategory: (cat: CategoryFilter) => void;
  priceMin: number;
  setPriceMin: (val: number) => void;
  priceMax: number;
  setPriceMax: (val: number) => void;
  onlyAvailable: boolean;
  setOnlyAvailable: (val: boolean) => void;
  sortBy: SortOption;
  setSortBy: (val: SortOption) => void;
  searchTerm: string;
  setSearchTerm: (val: string) => void;
  maxCatalogPrice: number;
  activeFilterCount: number;
  resetFilters: () => void;
  toastMessage: string | null;
  showToast: (msg: string) => void;
  addToCart: (productId: string) => boolean;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
  toggleFavorite: (productId: string) => void;
  addProduct: (input: Omit<Product, 'id' | 'createdAt'>) => Product;
  updateProduct: (id: string, patch: Partial<Product>) => void;
  deleteProduct: (id: string) => void;
  toggleProductStock: (id: string) => void;
  addReview: (input: {
    productId: string;
    authorName: string;
    rating: 1 | 2 | 3 | 4 | 5;
    comment: string;
  }) => Review;
  toggleReviewApproval: (id: string) => void;
  deleteReview: (id: string) => void;
  addGalleryItem: (input: Omit<GalleryItem, 'id' | 'createdAt'>) => GalleryItem;
  deleteGalleryItem: (id: string) => void;
  placeOrder: (
    input: PlaceOrderInput
  ) => { ok: true; order: Order } | { ok: false; error: string };
  updateOrderStatus: (orderId: string, status: OrderStatus) => void;
  updateSettings: (patch: Partial<StoreSettings>) => void;
  signIn: (
    email: string,
    password: string
  ) => { ok: true; user: User } | { ok: false; error: string };
  signUp: (
    name: string,
    email: string,
    password: string
  ) => { ok: true; user: User } | { ok: false; error: string };
  signOut: () => void;
  loginAsDemoAdmin: (who: 'alina' | 'maria') => void;
  resetDemoData: () => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(DEFAULT_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [menuDrawerOpen, setMenuDrawerOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Global storefront filter state (synced between left MenuDrawer & Home page)
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [priceMin, setPriceMin] = useState<number>(0);
  const [priceMax, setPriceMax] = useState<number>(500);
  const [onlyAvailable, setOnlyAvailable] = useState<boolean>(false);
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [searchTerm, setSearchTerm] = useState<string>('');

  useEffect(() => {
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
          orders: Array.isArray(parsed.orders) ? parsed.orders : [],
          cart: Array.isArray(parsed.cart) ? parsed.cart : [],
          favorites: Array.isArray(parsed.favorites) ? parsed.favorites : [],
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
      }
    } catch {
      // Fallback to default seed state if localStorage is malformed
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota exceeded errors gracefully
    }
  }, [state, hydrated]);

  const maxCatalogPrice = useMemo(() => {
    const highest = state.products.reduce(
      (max, p) => Math.max(max, p.priceRon),
      0
    );
    return Math.max(500, Math.ceil(highest / 50) * 50);
  }, [state.products]);

  useEffect(() => {
    setPriceMax((prev) => (prev === 500 && maxCatalogPrice > 500 ? maxCatalogPrice : prev));
  }, [maxCatalogPrice]);

  const activeFilterCount = useMemo(() => {
    let count = 0;
    if (selectedCategory !== 'all') count += 1;
    if (priceMin > 0 || priceMax < maxCatalogPrice) count += 1;
    if (onlyAvailable) count += 1;
    if (sortBy !== 'newest') count += 1;
    return count;
  }, [selectedCategory, priceMin, priceMax, maxCatalogPrice, onlyAvailable, sortBy]);

  const resetFilters = useCallback(() => {
    setSelectedCategory('all');
    setPriceMin(0);
    setPriceMax(maxCatalogPrice);
    setOnlyAvailable(false);
    setSortBy('newest');
    setSearchTerm('');
  }, [maxCatalogPrice]);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const t = window.setTimeout(() => setToastMessage(null), 3200);
    return () => window.clearTimeout(t);
  }, [toastMessage]);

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
    (productId: string) => {
      const exists = state.favorites.includes(productId);
      setState((prev) => {
        const nextFavs = prev.favorites.includes(productId)
          ? prev.favorites.filter((id) => id !== productId)
          : [...prev.favorites, productId];
        return { ...prev, favorites: nextFavs };
      });
      showToast(exists ? 'Scos de la favorite.' : 'Salvat la favorite.');
    },
    [state.favorites, showToast]
  );

  const addProduct = useCallback((input: Omit<Product, 'id' | 'createdAt'>) => {
    const newProduct: Product = {
      ...input,
      id: `prod-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      products: [newProduct, ...prev.products],
    }));
    return newProduct;
  }, []);

  const updateProduct = useCallback((id: string, patch: Partial<Product>) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));
  }, []);

  const deleteProduct = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.filter((p) => p.id !== id),
      cart: prev.cart.filter((cid) => cid !== id),
      favorites: prev.favorites.filter((fid) => fid !== id),
    }));
  }, []);

  const toggleProductStock = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      products: prev.products.map((p) =>
        p.id === id ? { ...p, stock: p.stock > 0 ? 0 : 1 } : p
      ),
    }));
  }, []);

  const addReview = useCallback(
    (input: {
      productId: string;
      authorName: string;
      rating: 1 | 2 | 3 | 4 | 5;
      comment: string;
    }) => {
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
      setState((prev) => ({
        ...prev,
        reviews: [review, ...prev.reviews],
      }));
      return review;
    },
    [state.currentUser?.email, state.settings.requireReviewApproval]
  );

  const toggleReviewApproval = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.map((r) => (r.id === id ? { ...r, approved: !r.approved } : r)),
    }));
  }, []);

  const deleteReview = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      reviews: prev.reviews.filter((r) => r.id !== id),
    }));
  }, []);

  const addGalleryItem = useCallback((input: Omit<GalleryItem, 'id' | 'createdAt'>) => {
    const item: GalleryItem = {
      ...input,
      id: `gal-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      gallery: [item, ...prev.gallery],
    }));
    return item;
  }, []);

  const deleteGalleryItem = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      gallery: prev.gallery.filter((g) => g.id !== id),
    }));
  }, []);

  const placeOrder = useCallback(
    (input: PlaceOrderInput): { ok: true; order: Order } | { ok: false; error: string } => {
      const itemsInCart = state.cart
        .map((id) => state.products.find((p) => p.id === id))
        .filter((p): p is Product => Boolean(p));

      if (itemsInCart.length === 0) {
        return { ok: false, error: 'Coșul este gol.' };
      }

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
        paymentMethod: 'card_online',
        status: 'paid',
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
    [state.cart, state.products, state.settings]
  );

  const updateOrderStatus = useCallback((orderId: string, status: OrderStatus) => {
    setState((prev) => ({
      ...prev,
      orders: prev.orders.map((o) => (o.id === orderId ? { ...o, status } : o)),
    }));
  }, []);

  const updateSettings = useCallback((patch: Partial<StoreSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...patch },
    }));
  }, []);

  const signIn = useCallback(
    (email: string, password: string): { ok: true; user: User } | { ok: false; error: string } => {
      const normalized = email.trim().toLowerCase();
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
    [state.accounts, showToast]
  );

  const signUp = useCallback(
    (
      name: string,
      email: string,
      password: string
    ): { ok: true; user: User } | { ok: false; error: string } => {
      const normalized = email.trim().toLowerCase();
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
    [state.accounts, showToast]
  );

  const signOut = useCallback(() => {
    setState((prev) => ({ ...prev, currentUser: null }));
    showToast('Te-ai deconectat.');
  }, [showToast]);

  const loginAsDemoAdmin = useCallback(
    (who: 'alina' | 'maria') => {
      const targetEmail = who === 'alina' ? 'alina@cutthrd.com' : 'maria@cutthrd.com';
      const acc = state.accounts.find((a) => a.email === targetEmail) ?? DEFAULT_ACCOUNTS[0];
      const user: User = {
        id: acc.id,
        name: acc.name,
        email: acc.email,
        role: 'admin',
      };
      setState((prev) => ({ ...prev, currentUser: user }));
      setAuthModalOpen(false);
      showToast(`Conectată ca Admin: ${user.name}`);
    },
    [state.accounts, showToast]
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
        products: state.products,
        reviews: state.reviews,
        gallery: state.gallery,
        orders: state.orders,
        cart: state.cart,
        cartProducts,
        favorites: state.favorites,
        currentUser: state.currentUser,
        settings: state.settings,
        cartOpen,
        setCartOpen,
        authModalOpen,
        setAuthModalOpen,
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
        setSearchTerm,
        maxCatalogPrice,
        activeFilterCount,
        resetFilters,
        toastMessage,
        showToast,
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
        placeOrder,
        updateOrderStatus,
        updateSettings,
        signIn,
        signUp,
        signOut,
        loginAsDemoAdmin,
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
