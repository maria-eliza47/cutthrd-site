import React from 'react';

export function SideChains() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-30 hidden lg:block"
    >
      {/* Left flowing layered dark-chrome chain */}
      <div
        className="absolute inset-y-0 left-0.5 w-9 opacity-35 drop-shadow-[0_0_16px_rgba(0,0,0,0.95)] [mask-image:linear-gradient(to_bottom,transparent_0%,black_120px,black_calc(100%-120px),transparent_100%)] xl:left-2 xl:w-14 xl:opacity-75 2xl:left-5 2xl:w-16 2xl:opacity-85"
        style={{
          backgroundImage: "url('/images/side-chain.png')",
          backgroundRepeat: 'repeat-y',
          backgroundSize: '100% auto',
          backgroundPosition: 'center top',
        }}
      />

      {/* Right flowing layered dark-chrome chain (mirrored + offset for organic motion) */}
      <div
        className="absolute inset-y-0 right-0.5 w-9 -scale-x-100 opacity-35 drop-shadow-[0_0_16px_rgba(0,0,0,0.95)] [mask-image:linear-gradient(to_bottom,transparent_0%,black_120px,black_calc(100%-120px),transparent_100%)] xl:right-2 xl:w-14 xl:opacity-75 2xl:right-5 2xl:w-16 2xl:opacity-85"
        style={{
          backgroundImage: "url('/images/side-chain.png')",
          backgroundRepeat: 'repeat-y',
          backgroundSize: '100% auto',
          backgroundPosition: 'center 260px',
        }}
      />
    </div>
  );
}
