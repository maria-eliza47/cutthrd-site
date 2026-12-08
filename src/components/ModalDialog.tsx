'use client';

import React, { useEffect, useRef } from 'react';

interface ModalDialogProps {
  open: boolean;
  onClose: () => void;
  labelledBy?: string;
  ariaLabel?: string;
  variant?: 'center' | 'drawer-right' | 'drawer-left' | 'lightbox';
  className?: string;
  children: React.ReactNode;
}

export function ModalDialog({
  open,
  onClose,
  labelledBy,
  ariaLabel,
  variant = 'center',
  className = '',
  children,
}: ModalDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open) {
      if (!dialog.open) {
        dialog.showModal();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    const handleClose = () => {
      dialog.returnValue = '';
      onClose();
    };

    dialog.addEventListener('close', handleClose);

    // Light-dismiss fallback for browsers without native dialog closedby="any" (e.g. Safari)
    let pressedOutside = false;
    const isOutside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    const handlePointerDown = (e: PointerEvent) => {
      pressedOutside = isOutside(e);
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (pressedOutside && isOutside(e) && !('closedBy' in HTMLDialogElement.prototype)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', handlePointerDown);
    dialog.addEventListener('pointerup', handlePointerUp);

    return () => {
      dialog.removeEventListener('close', handleClose);
      dialog.removeEventListener('pointerdown', handlePointerDown);
      dialog.removeEventListener('pointerup', handlePointerUp);
    };
  }, [onClose]);

  const variantClasses =
    variant === 'drawer-right'
      ? 'm-0 ml-auto h-dvh max-h-dvh w-full max-w-md border-l border-[#262626] bg-[#0c0c0c] text-[#f2f0eb] p-0 open:flex open:flex-col'
      : variant === 'drawer-left'
        ? 'm-0 mr-auto h-dvh max-h-dvh w-full max-w-xs border-r border-[#262626] bg-[#0c0c0c] text-[#f2f0eb] p-0 open:flex open:flex-col'
        : variant === 'lightbox'
          ? 'm-auto max-h-[92dvh] w-[min(94vw,56rem)] border border-[#262626] bg-[#0a0a0a] text-[#f2f0eb] p-0'
          : 'm-auto max-h-[90dvh] w-[min(94vw,32rem)] border border-[#303030] bg-[#0e0e0e] text-[#f2f0eb] p-0';

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      aria-label={!labelledBy ? ariaLabel : undefined}
      {...({ closedby: 'any' } as Record<string, string>)}
      className={`${variantClasses} shadow-2xl ${className}`}
    >
      {children}
    </dialog>
  );
}
