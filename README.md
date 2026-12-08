# CUTTHRD® — 1-of-1 Handmade Streetwear E-Commerce

Full-stack, mobile-first e-commerce web application built for **CUTTHRD**, an independent Romanian custom-made & upcycled **1-of-1** streetwear brand (*"Destroy the basic. Reworked for impact."*).

Designed with a dark underground editorial aesthetic (`Syne`, `Space Grotesk`, `JetBrains Mono`), seamless mobile browsing, and a no-code Studio Admin dashboard so the brand founder can upload new 1-of-1 pieces directly from her phone.

---

## Tech Stack

- **Framework:** Next.js 15 (App Router) + React 19 + TypeScript
- **Styling:** Tailwind CSS v4 + Modern CSS (`<dialog>` top-layer modals, scroll-snap swipeable drawer, native range sliders)
- **Icons:** Lucide React
- **Database, Auth & Storage (Production Ready):** PostgreSQL + Supabase Auth + Row Level Security (`supabase/schema.sql`)
- **Payments:** Stripe Checkout (`RON` currency) via Next.js Route Handler (`src/app/api/checkout/route.ts`)
- **Deployment Target:** Vercel + Custom Domain (`cutthrd.com`)

---

## Key Features

- **1-of-1 Inventory & Automatic Archive:** Every garment is unique (`stock = 1`). Completing checkout automatically transitions the piece to `SOLD OUT` and preserves it in the **Archive** showcase.
- **Mobile-First Underground UI & Swipeable Filter Drawer:**
  - Always-accessible `☰` left `<dialog>` drawer with native CSS scroll-snap swipe gestures and `IntersectionObserver` state sync.
  - Category filtering (`Hoodies`, `T-Shirts & Tops`, `Pants & Jeans`, `Accessories & Caps`, `Archive`), real-time search, availability toggle, sorting, and dual-thumb price range sliders.
- **Rich Product Experience (`/product/[slug]`):**
  - Multi-photo gallery with `N poze` card badges, interactive arrow navigation, and modal zoom lightbox.
  - Size & exact centimeter measurements, material/care accordions, customer reviews (1–5 stars), Wishlist/Favorites, and a direct **„Întreabă pe Instagram @cutthrd”** inquiry CTA.
- **Romania-Exclusive Dual Delivery Checkout (`/checkout`):**
  - Supports both **Sameday Easybox** (city-filtered locker picker + manual fallback) and **Curier la ușă** (all 41 Romanian counties + București).
  - Real-time shipping fee calculation + free-shipping threshold + Stripe Checkout integration (with local Demo Mode fallback when `STRIPE_SECRET_KEY` is unset).
- **Studio Admin Dashboard (`/admin`):**
  - Strictly role-gated to authorized team emails (`ADMIN_EMAILS` / Supabase `admin_users` RLS).
  - Multi-photo upload with client-side Canvas compression (`src/lib/imageUtils.ts`), cover selection & arrow reordering, instant `Disponibil / Sold Out` toggle, Lookbook gallery manager, review moderation, store settings, and 1-click **„Copiază pt AWB”** order export.

---

## Project Structure

```text
src/
├── app/
│   ├── account/              # Customer profile, order tracking & favorites
│   ├── admin/                # Role-gated Studio Admin dashboard
│   ├── api/checkout/         # Stripe Checkout session API route (+ demo fallback)
│   ├── checkout/             # Romania Easybox & doorstep delivery + payment
│   ├── favorites/            # Saved 1-of-1 wishlist
│   ├── gallery/              # Lookbook & studio process gallery with lightbox
│   ├── legal/[slug]/         # Romanian legal pages (Termeni, GDPR, Livrare/Retur, Cookies)
│   ├── product/[slug]/       # Multi-photo product detail, measurements, IG CTA & reviews
│   ├── globals.css           # Dark underground design tokens, drawer & slider styles
│   ├── layout.tsx            # Root layout, fonts & global providers
│   └── page.tsx              # Storefront hero, live catalog, lookbook strip & socials
├── components/
│   ├── AuthModal.tsx         # Accessible Login / Sign Up <dialog>
│   ├── CartDrawer.tsx        # Slide-over shopping bag
│   ├── Footer.tsx            # Brand links, socials & mandatory ANPC SAL/SOL links
│   ├── MenuDrawer.tsx        # Swipeable left categories & price-range filter drawer
│   ├── ModalDialog.tsx       # Reusable native <dialog> modal wrapper
│   ├── Navbar.tsx            # Sticky header with ☰ trigger, search, wishlist & bag
│   ├── ProductCard.tsx       # 4:5 catalog card with multi-photo badge & quick add
│   └── Toast.tsx             # Live status notifications
└── lib/
    ├── StoreContext.tsx      # Client store & filter state + localStorage persistence
    ├── imageUtils.ts         # Client-side JPEG compression & slug helpers
    ├── seedData.ts           # Initial catalog, lookbook gallery, counties & Easybox lockers
    └── types.ts              # Shared TypeScript interfaces
supabase/
└── schema.sql                # PostgreSQL tables & strict admin-only RLS policies
```

---

## Getting Started (Local Development)

1. Install dependencies:
   ```bash
   npm install
   ```
2. Start the development server:
   ```bash
   npm run dev
   ```
3. Open `http://localhost:3000` in your browser (or `http://localhost:3000/admin` to preview the Admin dashboard).

See `.env.example` for production environment variables (`NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `ADMIN_EMAILS`, `STRIPE_SECRET_KEY`, `STRIPE_WEBHOOK_SECRET`).

---

## Ghid Rapid de Lansare (`cutthrd.com`)

1. **Domeniu & Hosting:** Cumpără domeniul `cutthrd.com` (Cloudflare / Porkbun), conectează repository-ul la **Vercel** și adaugă înregistrările DNS în **Vercel → Settings → Domains**.
2. **Bază de date & Admin (Supabase):** Creează un proiect gratuit pe [supabase.com](https://supabase.com), rulează [`supabase/schema.sql`](./supabase/schema.sql) în **SQL Editor** și creează bucket-ul public `cutthrd-media` în **Storage**. Politicile RLS blochează automat modificările de produse pentru oricine nu este în `admin_users`.
3. **Plăți & Curier:** Adaugă `STRIPE_SECRET_KEY` în Vercel Environment Variables când contul Stripe (PFA/SRL) este activat; pentru livrări poți folosi Ecolet / Colete-Online sau contract direct Sameday Easybox.
