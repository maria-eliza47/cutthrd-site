import type { Metadata, Viewport } from 'next';
import './globals.css';
import { StoreProvider } from '@/lib/StoreContext';
import { Navbar } from '@/components/Navbar';
import { Footer } from '@/components/Footer';
import { CartDrawer } from '@/components/CartDrawer';
import { AuthModal } from '@/components/AuthModal';
import { MenuDrawer } from '@/components/MenuDrawer';
import { Toast } from '@/components/Toast';

export const viewport: Viewport = {
  themeColor: '#080808',
  colorScheme: 'dark',
};

const SITE_URL = (
  process.env.NEXT_PUBLIC_SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL
    ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}`
    : 'https://cutthrd-site.vercel.app')
).replace(/\/$/, '');

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: 'CUTTHRD® — 1 of 1 Handmade & Reworked Streetwear',
  description:
    'Haine custom-made 1 of 1 realizate manual. Pictate, tăiate și reconstruite fără producție în serie. Livrare rapidă Sameday Easybox în toată România.',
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
      </head>
      <body className="flex min-h-dvh flex-col bg-[#080808] text-[#f2f0eb] antialiased">
        <StoreProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
          <CartDrawer />
          <MenuDrawer />
          <AuthModal />
          <Toast />
        </StoreProvider>
      </body>
    </html>
  );
}
