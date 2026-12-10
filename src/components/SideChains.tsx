import React from 'react';

export function SideChains() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none fixed inset-x-0 top-16 bottom-0 z-10 hidden lg:block"
    >
      {/* Left black-margin dark-chrome chain */}
      <div
        className="absolute inset-y-0 left-1.5 w-7 opacity-50 drop-shadow-[0_0_14px_rgba(0,0,0,0.95)] [mask-image:linear-gradient(to_bottom,transparent_0%,black_12%,black_86%,transparent_100%)] xl:left-3.5 xl:w-8 xl:opacity-65 2xl:left-6 2xl:w-9 2xl:opacity-75"
        style={{
          backgroundImage: "url('/images/side-chain.png')",
          backgroundRepeat: 'repeat-y',
          backgroundSize: '100% auto',
          backgroundPosition: 'center top',
        }}
      />

      {/* Right black-margin dark-chrome chain (mirrored + offset for organic symmetry) */}
      <div
        className="absolute inset-y-0 right-1.5 w-7 -scale-x-100 opacity-50 drop-shadow-[0_0_14px_rgba(0,0,0,0.95)] [mask-image:linear-gradient(to_bottom,transparent_0%,black_12%,black_86%,transparent_100%)] xl:right-3.5 xl:w-8 xl:opacity-65 2xl:right-6 2xl:w-9 2xl:opacity-75"
        style={{
          backgroundImage: "url('/images/side-chain.png')",
          backgroundRepeat: 'repeat-y',
          backgroundSize: '100% auto',
          backgroundPosition: 'center 90px',
        }}
      />
    </div>
  );
}
