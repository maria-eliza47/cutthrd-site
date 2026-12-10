<div align="center">

<img src="./public/images/cutthrd-logo.png" alt="CUTTHRD Emblem" width="140" />

# CUTTHRD®

**1-of-1 Handmade & Reworked Streetwear Storefront**  
*Destroy The Basic. Reworked For Impact.*

[![Live Site](https://img.shields.io/badge/Live-cutthrd.vercel.app-080808?style=for-the-badge&logo=vercel&logoColor=white)](https://cutthrd.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-15-080808?style=for-the-badge&logo=nextdotjs&logoColor=white)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19-080808?style=for-the-badge&logo=react&logoColor=61DAFB)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-080808?style=for-the-badge&logo=typescript&logoColor=3178C6)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-080808?style=for-the-badge&logo=tailwindcss&logoColor=06B6D4)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-Postgres_%2B_RLS-080808?style=for-the-badge&logo=supabase&logoColor=3ECF8E)](https://supabase.com/)
[![Cloudinary](https://img.shields.io/badge/Cloudinary-Video_CDN-080808?style=for-the-badge&logo=cloudinary&logoColor=3448C5)](https://cloudinary.com/)

[Live Storefront](https://cutthrd.vercel.app) · [Instagram `@cutthrd`](https://www.instagram.com/cutthrd) · [TikTok `@cutthrd`](https://www.tiktok.com/@cutthrd?_r=1&_t=ZN-9BzMuDINbyo)

</div>

---

## Overview

**CUTTHRD** is a full-stack, mobile-first e-commerce platform built for an independent Romanian custom-made and upcycled **1-of-1** streetwear label. Every garment is hand-painted, cut, distressed, studded, or reconstructed as a single unique piece — no factory runs, no restocks.

The storefront combines a dark underground editorial aesthetic (`Syne`, `Space Grotesk`, `JetBrains Mono`) with a stealth, mobile-friendly **Studio Admin** panel so the creative team can publish products, upload studio videos, manage pop-up events, and fulfill reservations directly from a phone or laptop.

---

## Key Features

- **Atomic 1-of-1 Inventory & Automatic Archive:** Every piece has `stock = 1`. Completing checkout executes a row-locked PostgreSQL RPC (`place_cutthrd_order`) that prevents double-booking, transitions sold pieces to `SOLD OUT`, and preserves them in the **Archive**.
- **Underground Dark Editorial UI:**
  - Round emblem hero section (`CUTTHRD®`), dark subtle grid texture, and custom 3D-raymarched layered dark-chrome side chains framing desktop viewports cleanly without cluttering mobile screens.
  - Native top-layer `<dialog>` modals and a CSS scroll-snap swipeable left navigation & category filter drawer (`☰`) synced via `IntersectionObserver`.
- **Rich Product Pages (`/product/[slug]`):**
  - Uncropped `object-contain` gallery framing with arrow navigation, click-to-zoom lightbox, centimeter measurements, material & washing instructions, customer reviews, Wishlist/Favorites, and a direct **„Întreabă pe Instagram @cutthrd”** CTA.
- **Lookbook Gallery & Events (`/gallery`, `/events`):**
  - Dedicated **Lookbook / Gallery** (studio fits + behind-the-scenes clips) and **Events** showcase (upcoming pop-ups, clothing fairs, and past event recaps with multi-media grids).
  - **Signed Cloudinary Video Uploads (`/api/cloudinary-sign`):** Admin-authenticated SHA-1 signed uploads supporting videos up to **100 MB** (~1–2 min HD) with automatic `f_mp4,q_auto` transcoding for universal mobile playback and instant `so_0,f_jpg` JPEG poster thumbnails.
- **Romania-Focused Reservation Checkout (`/checkout`):**
  - Flexible contact preference (**Instagram DM** or **Telefon / WhatsApp**) + dynamic **Sameday Easybox** delivery or doorstep delivery across all 41 Romanian counties and București.
  - Supports both direct locker entry (with Sameday Easybox locator shortcut) and a **dark-themed interactive Leaflet + OpenStreetMap picker** (`/api/easybox-search`).
- **Multi-Channel Order Alerts (`/api/notify-order`):**
  - Sends instant notifications on new reservations via **Resend Email**, **Telegram Bot**, **ntfy.sh / Discord Webhook**, and **Twilio SMS** (zero-config graceful degradation for unset channels).
- **Stealth Role-Gated Studio Admin (`/admin`):**
  - Completely hidden from non-admin visitors (no public footer/modal links; unauthenticated or customer visits to `/admin` render a neutral `404` page, enforced on the backend via Supabase Row Level Security `is_cutthrd_admin()`).
  - Full CRUD for products (multi-photo upload, cover selection, arrow reordering, and **editable/customizable technique tag buttons**), orders (`Copiază pt AWB`, 1-click IG/WhatsApp/Call shortcuts, status tracking, order deletion), gallery media, events, reviews (on both product pages & homepage `#recenzii`), store settings, and admin team management.
- **Technical SEO:**
  - Dynamic `sitemap.xml` pulled live from Supabase products + static routes, `robots.txt` excluding private routes, `ClothingStore` JSON-LD structured data, OpenGraph/Twitter previews, and custom generated app icons.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| **Framework** | Next.js 15 (App Router), React 19, TypeScript 5.8 |
| **Styling & UI** | Tailwind CSS v4, Lucide Icons, native `<dialog>` & CSS scroll-snap |
| **Database & Auth** | Supabase (PostgreSQL, Auth, Storage bucket `cutthrd-media`, RLS & atomic RPC) |
| **Video CDN** | Cloudinary (Signed client-to-cloud video uploads, auto MP4 + JPEG posters) |
| **Maps & Lockers** | Leaflet + OpenStreetMap Overpass API (`/api/easybox-search`) |
| **Notifications** | Resend, Telegram Bot API, ntfy.sh / Webhook, Twilio SMS |
| **Hosting** | Vercel (auto-deploy from `main`) |

---

## Project Structure

```text
src/
├── app/
│   ├── account/                  # Customer profile, order history & favorites
│   ├── admin/                    # Stealth role-gated Studio Admin dashboard
│   ├── api/
│   │   ├── checkout/             # Optional Stripe Checkout route (+ demo fallback)
│   │   ├── cloudinary-sign/      # Admin-verified SHA-1 signature endpoint for video uploads
│   │   ├── easybox-search/       # OpenStreetMap / Overpass locker lookup & county fallback
│   │   └── notify-order/         # Multi-channel order alerts (Email, Telegram, Webhook, SMS)
│   ├── checkout/                 # Reservation checkout (Instagram / Phone + Easybox / Address)
│   ├── events/                   # Upcoming & archived pop-up events showcase (photo + video)
│   ├── favorites/                # Saved 1-of-1 wishlist
│   ├── gallery/                  # Lookbook & atelier process gallery (photo + video)
│   ├── legal/[slug]/             # Romanian legal pages (Termeni, Livrare/Retur, GDPR, Cookies)
│   ├── product/[slug]/           # Uncropped multi-photo product view, zoom, specs & reviews
│   ├── apple-icon.png            # Apple touch icon
│   ├── favicon.ico               # Multi-resolution site favicon
│   ├── globals.css               # Dark editorial design tokens, drawer swipe & dark map styles
│   ├── icon.png                  # App icon
│   ├── layout.tsx                # Root layout, fonts, JSON-LD, SideChains & global providers
│   ├── page.tsx                  # Round-logo hero, catalog grid, lookbook, reviews & socials
│   ├── robots.ts                 # Dynamic robots.txt rules
│   └── sitemap.ts                # Dynamic XML sitemap synced with Supabase products
├── components/
│   ├── AuthModal.tsx             # Accessible Login / Sign Up <dialog>
│   ├── CartDrawer.tsx            # Slide-over shopping bag
│   ├── EasyboxMapPicker.tsx      # Dark interactive Leaflet locker selector
│   ├── Footer.tsx                # Brand links, socials & mandatory ANPC SAL/SOL badges
│   ├── MenuDrawer.tsx            # Swipeable left categories & availability filter drawer
│   ├── ModalDialog.tsx           # Reusable native <dialog> wrapper
│   ├── Navbar.tsx                # Sticky header with marquee, ☰ drawer, search, wishlist & bag
│   ├── ProductCard.tsx           # 4:5 catalog card with multi-photo badge & quick add
│   ├── SideChains.tsx            # 3D dark-chrome curved side chains (desktop margins only)
│   └── Toast.tsx                 # Live status notifications
└── lib/
    ├── StoreContext.tsx          # Store state, Supabase sync & local demo fallback
    ├── imageUtils.ts             # Canvas JPEG compression, video URL/poster & slug helpers
    ├── seedData.ts               # Seeded catalog, lookbook gallery, counties & Easybox lockers
    ├── supabaseClient.ts         # Supabase client + signed Cloudinary / Storage uploaders
    └── types.ts                  # Shared TypeScript interfaces

supabase/
├── schema.sql                    # Full PostgreSQL schema, RLS, Storage policies, RPC & seed data
└── events_migration.sql          # Standalone idempotent migration for the public.events table
```

---

## Environment Variables

Copy `.env.example` to `.env.local` for local development (or set in **Vercel → Settings → Environment Variables** for production). Never commit `.env.local`.

| Variable | Purpose | Required |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | Canonical base URL for SEO & notification links | Yes |
| `NEXT_PUBLIC_SUPABASE_URL` | Supabase project URL | Yes |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabase public anon key | Yes |
| `CLOUDINARY_CLOUD_NAME` | Cloudinary cloud name for video uploads (up to 100 MB) | Optional* |
| `CLOUDINARY_API_KEY` | Cloudinary API key | Optional* |
| `CLOUDINARY_API_SECRET` | Cloudinary server-side API secret (keep private) | Optional* |
| `RESEND_API_KEY` / `ORDER_NOTIFY_EMAIL` | Automated order confirmation emails via Resend | Optional |
| `TELEGRAM_BOT_TOKEN` / `TELEGRAM_CHAT_ID` | Instant Telegram order notifications | Optional |
| `ORDER_NOTIFY_WEBHOOK_URL` | Webhook URL (`ntfy.sh` or Discord) for push alerts | Optional |
| `TWILIO_*` / `ORDER_NOTIFY_SMS_TO` | SMS alerts for new orders | Optional |
| `STRIPE_SECRET_KEY` / `STRIPE_WEBHOOK_SECRET` | Stripe card checkout in RON (when enabled) | Optional |

*\*Without Cloudinary keys, video uploads automatically fall back to Supabase Storage (up to 45 MB per file).*

---

## Getting Started (Local Development)

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Configure environment:**
   ```bash
   cp .env.example .env.local
   ```
   Fill in your Supabase credentials (without Supabase keys, the app runs smoothly in local demo mode with preloaded pieces).
3. **Initialize Supabase (first-time setup):**
   - Run [`supabase/schema.sql`](./supabase/schema.sql) in the **Supabase SQL Editor** (creates tables, RLS policies, `cutthrd-media` storage bucket, `place_cutthrd_order` RPC, and initial seed items).
   - If upgrading an earlier database that didn't have `events` yet, run [`supabase/events_migration.sql`](./supabase/events_migration.sql).
4. **Run the development server:**
   ```bash
   npm run dev
   ```
5. Open [`http://localhost:3000`](http://localhost:3000).
