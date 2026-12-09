import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';

const LEGAL_CONTENT: Record<
  string,
  { title: string; updated: string; sections: { heading: string; body: string }[] }
> = {
  termeni: {
    title: 'Termeni și Condiții — CUTTHRD',
    updated: '2026',
    sections: [
      {
        heading: '1. Datele Operatorului Comercial',
        body: 'Site-ul cutthrd.com este operat de [DENUMIRE OPERATOR COMERCIAL CUTTHRD], CUI [COMPLETAȚI CUI], Registrul Comerțului [J../.../....], sediu social [ADRESĂ], contact: Instagram DM @cutthrd (sau adresa oficială de contact a operatorului la lansare).',
      },
      {
        heading: '2. Produse Unicat (1 of 1)',
        body: 'Toate articolele vestimentare CUTTHRD sunt realizate și personalizate manual în exemplar unic (1 of 1). Odată trimisă o rezervare pe site pentru o piesă, stocul acesteia devine automat 0 (SOLD OUT) pentru a preveni rezervările duble.',
      },
      {
        heading: '3. Prețuri și Confirmare Comandă',
        body: 'Prețurile sunt exprimate în RON. După rezervarea piesei pe site, confirmarea finală și detaliile de plată și expediere se stabilesc direct cu echipa CUTTHRD prin Instagram DM (@cutthrd) sau pe Telefon / WhatsApp.',
      },
    ],
  },
  'livrare-retur': {
    title: 'Livrare în România (Easybox & Curier) & Retur',
    updated: '2026',
    sections: [
      {
        heading: '1. Livrarea exclusiv în România (Sameday Easybox sau Curier la ușă)',
        body: 'Expediem comenzile în 1–2 zile lucrătoare exclusiv pe teritoriul României, la alegere către orice locker Sameday Easybox (cod PIN + QR prin SMS) sau prin curier rapid direct la adresa ta.',
      },
      {
        heading: '2. Costuri de Transport',
        body: 'Taxa standard de livrare Easybox este afișată transparent în coș și la checkout înainte de plată. Comenzile care depășesc pragul de transport gratuit beneficiază de 0 RON taxă de livrare.',
      },
      {
        heading: '3. Politica de Retur (OUG 34/2014)',
        body: 'Pentru produsele gata realizate din stoc, clienții beneficiază de drept de retur în termen de 14 zile calendaristice de la ridicarea din Easybox, cu condiția ca piesa să nu fie purtată, spălată sau deteriorată și să aibă eticheta CUTTHRD atașată. Articolele realizate pe comandă personalizată (după specificațiile clientului) nu fac obiectul returului conform art. 16 lit. c) din OUG 34/2014.',
      },
    ],
  },
  confidentialitate: {
    title: 'Politica de Confidențialitate (GDPR)',
    updated: '2026',
    sections: [
      {
        heading: '1. Ce date colectăm',
        body: 'Colectăm strict datele necesare confirmării rezervării și livrării prin curier: nume complet, username Instagram (sau număr de telefon / WhatsApp pentru confirmare), număr de telefon pentru curier / cod PIN Sameday Easybox, adresă / punct Easybox și opțional email.',
      },
      {
        heading: '2. Securitatea datelor',
        body: 'Nu solicităm și nu stocăm date de card bancar pe site; confirmarea finală a comenzii se face direct între client și echipa CUTTHRD pe canalul ales (Instagram DM sau WhatsApp/SMS).',
      },
      {
        heading: '3. Drepturile tale',
        body: 'Poți solicita oricând accesul, rectificarea sau ștergerea datelor tale prin Instagram DM @cutthrd (sau adresa oficială de contact a operatorului la lansare).',
      },
    ],
  },
  cookies: {
    title: 'Politica Cookies',
    updated: '2026',
    sections: [
      {
        heading: '1. Ce stocăm în browser',
        body: 'Folosim stocare locală strict necesară pentru funcționarea coșului de cumpărături, a listei de favorite și a sesiunii de autentificare.',
      },
    ],
  },
};

export default async function LegalPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const doc = LEGAL_CONTENT[slug] ?? LEGAL_CONTENT.termeni;

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6">
      <Link
        href="/"
        className="inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-widest text-[#9ca3af] hover:text-[#f2f0eb]"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        Înapoi la site
      </Link>

      <div className="mt-6 border border-[#262626] bg-[#0c0c0c] p-6 sm:p-10">
        <p className="font-mono text-xs uppercase tracking-widest text-[#9ca3af]">
          DOCUMENT LEGAL • ACTUALIZAT {doc.updated}
        </p>
        <h1 className="mt-2 font-display text-2xl font-extrabold uppercase text-[#f2f0eb] sm:text-3xl">
          {doc.title}
        </h1>

        <div className="mt-8 space-y-6">
          {doc.sections.map((s) => (
            <section key={s.heading}>
              <h2 className="font-mono text-xs font-bold uppercase tracking-wider text-[#f2f0eb]">
                {s.heading}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#d1d5db]">{s.body}</p>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
