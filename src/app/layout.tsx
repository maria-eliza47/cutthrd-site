import type { Metadata, Viewport } from 'next';
import './globals.css';
import { StoreProvider } from '@/lib/StoreContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { AuthModal } from '@/components/AuthModal';
import { MenuDrawer } from '@/components/MenuDrawer';
import { SideChains } from '@/components/SideChains';
import { Toast } from '@/components/Toast';

export const viewport: Viewport = {
  themeColor: '#080808',
  colorScheme: 'dark',
};

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'https://cutthrd.vercel.app')
).replace(/\/$/, '');

const BRAND_JSON_LD = {
  '@context': 'https://schema.org',
  '@type': 'ClothingStore',
  name: 'CUTTHRD',
  alternateName: 'CUTTHRD®',
  url: SITE_URL,
  logo: `${SITE_URL}/images/cutthrd-logo.png`,
  image: `${SITE_URL}/images/cutthrd-logo-wide.jpg`,
  description:
    'Haine custom-made 1 of 1 realizate manual. Pictate, tăiate și reconstruite fără producție în serie. Livrare rapidă Sameday Easybox în toată România.',
  sameAs: [
    'https://www.instagram.com/cutthrd',
    'https://www.tiktok.com/@cutthrd?_r=1&_t=ZN-9BzMuDINbyo',
  ],
  areaServed: 'RO',
  priceRange: '$$',
};

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'CUTTHRD® — 1 of 1 Handmade & Reworked Streetwear',
  description:
    'Haine custom-made 1 of 1 realizate manual. Pictate, tăiate și reconstruite fără producție în serie. Livrare rapidă Sameday Easybox în toată România.',
  keywords: [
    'CUTTHRD',
    'cutthrd',
    'cutthrd streetwear',
    'haine 1 of 1',
    'reworked streetwear romania',
    'haine custom made romania',
    'upcycled clothing romania',
    'handmade streetwear',
  ],
  alternates: {
    canonical: SITE_URL,
  },
  robots: {
    index: true,
    follow: true,
  },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
  openGraph: {
    title: 'CUTTHRD® — Destroy The Basic. Reworked For Impact.',
    description:
      'Piese vestimentare unicat 1 of 1 — hoodies, tops, jeans & caps realizate manual.',
    url: SITE_URL,
    siteName: 'CUTTHRD',
    type: 'website',
    images: [
      {
        url: '/images/cutthrd-logo-wide.jpg',
        width: 1254,
        height: 1254,
        alt: 'CUTTHRD® — 1 of 1 Handmade & Reworked Streetwear',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CUTTHRD® — 1 of 1 Handmade & Reworked Streetwear',
    description:
      'Piese vestimentare unicat 1 of 1 — hoodies, tops, jeans & caps realizate manual.',
    images: ['/images/cutthrd-logo-wide.jpg'],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ro">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link
          rel="preconnect"
          href="https://fonts.gstatic.com"
          crossOrigin="anonymous"
        />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;700&family=Space+Grotesk:wght@400;500;600;700&family=Syne:wght@600;700;800&display=swap"
        />
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(BRAND_JSON_LD) }}
        />
      </head>
      <body className="flex min-h-dvh flex-col bg-[#080808] text-[#f2f0eb] antialiased">
        <StoreProvider>
          <Navbar />
          <div className="relative flex flex-1 flex-col overflow-x-clip">
            <SideChains />
            <main className="flex-1">{children}</main>
            <Footer />
          </div>
          <CartDrawer />
          <MenuDrawer />
          <AuthModal />
          <Toast />
        </StoreProvider>
      </body>
    </html>
  );
}
