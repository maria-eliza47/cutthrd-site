import React from 'react';

function ChainSvg({ idPrefix, mirrored = false }: { idPrefix: string; mirrored?: boolean }) {
  const gradMetalId = `${idPrefix}-metal`;
  const gradEdgeId = `${idPrefix}-edge`;
  const patternId = `${idPrefix}-pattern`;

  return (
    <svg
      viewBox="0 0 64 1200"
      preserveAspectRatio="xMidYMin slice"
      className={`h-full w-full ${mirrored ? '-scale-x-100' : ''}`}
      fill="none"
    >
      <defs>
        <linearGradient id={gradMetalId} x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#f5f5f2" />
          <stop offset="28%" stopColor="#9ea3ab" />
          <stop offset="52%" stopColor="#26272b" />
          <stop offset="76%" stopColor="#d4d4d0" />
          <stop offset="100%" stopColor="#141416" />
        </linearGradient>

        <linearGradient id={gradEdgeId} x1="100%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.9" />
          <stop offset="45%" stopColor="#71717a" stopOpacity="0.45" />
          <stop offset="100%" stopColor="#080808" stopOpacity="0.95" />
        </linearGradient>

        {/* Repeating heavy industrial curb chain links (seamless 80px vertical tile) */}
        <pattern
          id={patternId}
          width="64"
          height="80"
          patternUnits="userSpaceOnUse"
        >
          {/* Back angled interlocking link */}
          <g transform="translate(32 40) rotate(-14)">
            <rect
              x="-16"
              y="-31"
              width="32"
              height="62"
              rx="16"
              fill="#0c0c0e"
              stroke={`url(#${gradMetalId})`}
              strokeWidth="8.5"
            />
            <rect
              x="-16"
              y="-31"
              width="32"
              height="62"
              rx="16"
              stroke={`url(#${gradEdgeId})`}
              strokeWidth="1.4"
            />
          </g>

          {/* Front lower interlocking link (offset by half tile, repeats across y=0/80 boundary) */}
          <g transform="translate(32 80) rotate(14)">
            <rect
              x="-15"
              y="-29"
              width="30"
              height="58"
              rx="15"
              fill="none"
              stroke={`url(#${gradMetalId})`}
              strokeWidth="8.5"
            />
            <rect
              x="-15"
              y="-29"
              width="30"
              height="58"
              rx="15"
              stroke={`url(#${gradEdgeId})`}
              strokeWidth="1.2"
            />
            <path
              d="M -9 -18 C -9 -24, 9 -24, 9 -18"
              stroke="#ffffff"
              strokeOpacity="0.7"
              strokeWidth="1.8"
              strokeLinecap="round"
            />
          </g>

          {/* Top counterpart half of the front interlocking link */}
          <g transform="translate(32 0) rotate(14)">
            <rect
              x="-15"
              y="-29"
              width="30"
              height="58"
              rx="15"
              fill="none"
              stroke={`url(#${gradMetalId})`}
              strokeWidth="8.5"
            />
            <rect
              x="-15"
              y="-29"
              width="30"
              height="58"
              rx="15"
              stroke={`url(#${gradEdgeId})`}
              strokeWidth="1.2"
            />
            <path
              d="M -9 18 C -9 24, 9 24, 9 18"
              stroke="#ffffff"
              strokeOpacity="0.45"
              strokeWidth="1.5"
              strokeLinecap="round"
            />
          </g>
        </pattern>
      </defs>

      <rect width="64" height="1200" fill={`url(#${patternId})`} />
    </svg>
  );
}

export function SideChains() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-16 bottom-0 z-10 hidden md:block"
    >
      {/* Left black-margin chrome chain */}
      <div className="absolute inset-y-0 left-0 w-5 opacity-25 [mask-image:linear-gradient(to_bottom,transparent_0%,black_7%,black_93%,transparent_100%)] lg:left-0.5 lg:w-7 lg:opacity-45 xl:left-2 xl:w-11 xl:opacity-70 2xl:left-4 2xl:w-14 2xl:opacity-85">
        <ChainSvg idPrefix="cutthrd-chain-left" />
      </div>

      {/* Right black-margin chrome chain */}
      <div className="absolute inset-y-0 right-0 w-5 opacity-25 [mask-image:linear-gradient(to_bottom,transparent_0%,black_7%,black_93%,transparent_100%)] lg:right-0.5 lg:w-7 lg:opacity-45 xl:right-2 xl:w-11 xl:opacity-70 2xl:right-4 2xl:w-14 2xl:opacity-85">
        <ChainSvg idPrefix="cutthrd-chain-right" mirrored />
      </div>
    </div>
  );
}
