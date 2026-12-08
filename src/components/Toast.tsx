'use client';

import { useStore } from '@/lib/StoreContext';
import { Check } from 'lucide-react';

export function Toast() {
  const { toastMessage } = useStore();

  if (!toastMessage) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-5 right-5 z-50 flex max-w-sm items-center gap-3 border border-[#f2f0eb] bg-[#0a0a0a] px-4 py-3 font-mono text-xs tracking-wider text-[#f2f0eb] shadow-[4px_4px_0px_0px_rgba(242,240,235,0.2)]"
    >
      <Check className="h-4 w-4 shrink-0 text-[#f2f0eb]" aria-hidden="true" />
      <span>{toastMessage}</span>
    </div>
  );
}
