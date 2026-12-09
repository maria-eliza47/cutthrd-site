'use client';

import Link from 'next/link';
import { ExternalLink, Instagram, Mail } from 'lucide-react';
import { useStore } from '@/lib/StoreContext';

export function Footer() {
  const { settings } = useStore();

  return (
    <footer className="border-t border-[#262626] bg-[#060606] text-[#d1d5db]">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-12 sm:px-6 md:grid-cols-4">
        {/* Brand */}
        <div className="md:col-span-2">
          <div className="flex items-center gap-3">
            <img
              src="/images/cutthrd-logo.png"
              alt="CUTTHRD emblemă"
              loading="lazy"
              className="h-12 w-12 rounded-full border border-[#333333] object-cover"
            />
            <div>
              <p className="font-display text-xl font-extrabold tracking-tight text-[#f2f0eb]">
                _CUTTHRD®_
              </p>
              <p className="font-mono text-[11px] uppercase tracking-widest text-[#9ca3af]">
                DESTROY THE BASIC • REWORKED FOR IMPACT
              </p>
            </div>
          </div>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-[#9ca3af]">
            Haine custom-made 1 of 1, pictate și reconstruite manual. Fără producție în serie, fără copy+paste. Livrare rapidă în toată România prin Sameday Easybox.
          </p>

          <div className="mt-5 flex flex-wrap gap-3">
            <a
              href={settings.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-2 border border-[#333333] bg-[#111111] px-4 py-2 font-mono text-xs uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              <Instagram className="h-4 w-4" aria-hidden="true" />
              @cutthrd
              <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
            </a>
            <a
              href={settings.tiktokUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-10 items-center gap-2 border border-[#333333] bg-[#111111] px-4 py-2 font-mono text-xs uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              <span className="font-bold">TT</span>
              TikTok @cutthrd
              <ExternalLink className="h-3 w-3 opacity-60" aria-hidden="true" />
            </a>
            {settings.contactEmail.trim() && (
              <a
                href={`mailto:${settings.contactEmail.trim()}`}
                className="inline-flex min-h-10 items-center gap-2 border border-[#333333] bg-[#111111] px-4 py-2 font-mono text-xs uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
              >
                <Mail className="h-4 w-4" aria-hidden="true" />
                {settings.contactEmail.trim()}
              </a>
            )}
          </div>
        </div>

        {/* Shop Links */}
        <div>
          <h2 className="mb-3 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
            Categorii
          </h2>
          <ul className="space-y-2 font-mono text-xs uppercase tracking-wider text-[#9ca3af]">
            <li>
              <Link href="/?cat=hoodies#shop" className="hover:text-[#f2f0eb]">
                Hoodies
              </Link>
            </li>
            <li>
              <Link href="/?cat=tshirts#shop" className="hover:text-[#f2f0eb]">
                T-Shirts & Tops
              </Link>
            </li>
            <li>
              <Link href="/?cat=pants#shop" className="hover:text-[#f2f0eb]">
                Pants & Jeans
              </Link>
            </li>
            <li>
              <Link href="/?cat=accessories#shop" className="hover:text-[#f2f0eb]">
                Accessories & Caps
              </Link>
            </li>
            <li>
              <Link href="/gallery" className="hover:text-[#f2f0eb]">
                Lookbook / Gallery
              </Link>
            </li>
            <li>
              <Link href="/?cat=archive#shop" className="hover:text-[#f2f0eb]">
                Archive (Sold Out)
              </Link>
            </li>
          </ul>
        </div>

        {/* Legal & ANPC */}
        <div>
          <h2 className="mb-3 font-mono text-xs font-bold uppercase tracking-widest text-[#f2f0eb]">
            Informații & Legal
          </h2>
          <ul className="space-y-2 font-mono text-xs uppercase tracking-wider text-[#9ca3af]">
            <li>
              <Link href="/legal/termeni" className="hover:text-[#f2f0eb]">
                Termeni și Condiții
              </Link>
            </li>
            <li>
              <Link href="/legal/livrare-retur" className="hover:text-[#f2f0eb]">
                Livrare Easybox & Retur
              </Link>
            </li>
            <li>
              <Link href="/legal/confidentialitate" className="hover:text-[#f2f0eb]">
                Confidențialitate (GDPR)
              </Link>
            </li>
            <li>
              <Link href="/legal/cookies" className="hover:text-[#f2f0eb]">
                Politica Cookies
              </Link>
            </li>
            <li>
              <Link href="/admin" className="text-[#f2f0eb] underline">
                Admin Portal (Echipă)
              </Link>
            </li>
          </ul>

          {/* Mandatory Romanian ANPC links */}
          <div className="mt-5 flex flex-col gap-2">
            <a
              href="https://anpc.ro/ce-este-sal/"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-between border border-[#333333] bg-[#111111] px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              <span>ANPC — Soluționarea Alternativă a Litigiilor (SAL)</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
            <a
              href="https://ec.europa.eu/consumers/odr"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-between border border-[#333333] bg-[#111111] px-3 py-2 font-mono text-[10px] uppercase tracking-wider text-[#f2f0eb] hover:border-[#f2f0eb]"
            >
              <span>Soluționarea Online a Litigiilor (SOL)</span>
              <ExternalLink className="h-3 w-3 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>

      <div className="border-t border-[#1e1e1e] px-4 py-4 text-center font-mono text-[11px] uppercase tracking-widest text-[#737373]">
        © {new Date().getFullYear()} CUTTHRD • NOT MADE FOR EVERYONE • 1 OF 1 HANDMADE
      </div>
    </footer>
  );
}
