'use client';

import { useEffect } from 'react';

export type ToastKind = 'warning' | 'error' | 'success';
export interface ToastData {
  kind: ToastKind;
  title: string;
  message: string;
}

const styles: Record<ToastKind, { box: string; icon: string; glyph: string }> = {
  warning: { box: 'bg-amber-50 border-amber-300 text-amber-900', icon: 'bg-amber-400 text-white', glyph: '!' },
  error: { box: 'bg-rose-50 border-rose-300 text-rose-900', icon: 'bg-rose-500 text-white', glyph: '✕' },
  success: { box: 'bg-emerald-50 border-emerald-300 text-emerald-900', icon: 'bg-emerald-500 text-white', glyph: '✓' },
};

// Notifikasi melayang di pojok kanan atas. autoHideMs = 0 -> tidak hilang otomatis.
export default function Toast({
  toast,
  onClose,
  autoHideMs = 6000,
}: {
  toast: ToastData | null;
  onClose: () => void;
  autoHideMs?: number;
}) {
  useEffect(() => {
    if (!toast || !autoHideMs) return;
    const t = setTimeout(onClose, autoHideMs);
    return () => clearTimeout(t);
  }, [toast, autoHideMs, onClose]);

  if (!toast) return null;
  const s = styles[toast.kind];
  return (
    <div role="alert" aria-live="assertive" className="fixed top-4 right-4 z-50 w-[calc(100%-2rem)] max-w-sm animate-fadeIn">
      <div className={`flex items-start gap-3 rounded-2xl border p-4 shadow-xl backdrop-blur ${s.box}`}>
        <span className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-xs font-bold ${s.icon}`}>
          {s.glyph}
        </span>
        <div className="flex-1 text-sm">
          <p className="font-semibold">{toast.title}</p>
          <p className="mt-0.5 text-xs leading-relaxed opacity-90">{toast.message}</p>
        </div>
        <button onClick={onClose} aria-label="Tutup notifikasi" className="text-lg leading-none opacity-50 hover:opacity-100">
          ×
        </button>
      </div>
    </div>
  );
}
