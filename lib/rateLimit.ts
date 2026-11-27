// Pembatas percobaan (sliding window) per pengguna, disimpan di localStorage.
// Login : maks 10 percobaan / 15 menit per email/username
// Daftar: maks  3 percobaan / 15 menit per email
// CATATAN: ini hanya perlindungan sisi klien (UX). Pembatasan yang benar-benar
// aman harus tetap diterapkan di backend (balas HTTP 429 + header Retry-After).
import { useEffect, useState } from 'react';

export const RATE_WINDOW_MS = 15 * 60 * 1000;

export const LIMITS = {
  login: { max: 10, windowMs: RATE_WINDOW_MS },
  register: { max: 3, windowMs: RATE_WINDOW_MS },
} as const;

export type RateScope = keyof typeof LIMITS;

export interface RateStatus {
  allowed: boolean;
  used: number;
  remaining: number;
  max: number;
  retryAfterMs: number; // 0 jika masih boleh mencoba
}

const storageKey = (scope: RateScope, id: string) => `rl:${scope}:${id.trim().toLowerCase()}`;

function readStamps(key: string, windowMs: number): number[] {
  try {
    const raw = JSON.parse(localStorage.getItem(key) || '[]');
    const now = Date.now();
    return Array.isArray(raw) ? raw.filter((t) => typeof t === 'number' && now - t < windowMs && t <= now) : [];
  } catch {
    return [];
  }
}

function writeStamps(key: string, stamps: number[]) {
  try {
    if (stamps.length) localStorage.setItem(key, JSON.stringify(stamps));
    else localStorage.removeItem(key);
  } catch {
    /* storage penuh/diblokir: abaikan */
  }
}

function statusFrom(stamps: number[], max: number, windowMs: number): RateStatus {
  const used = stamps.length;
  const allowed = used < max;
  const retryAfterMs = allowed ? 0 : Math.max(0, Math.min(...stamps) + windowMs - Date.now());
  return { allowed, used, remaining: Math.max(0, max - used), max, retryAfterMs };
}

export function getRateStatus(scope: RateScope, id: string): RateStatus {
  const { max, windowMs } = LIMITS[scope];
  if (typeof window === 'undefined' || !id.trim()) return statusFrom([], max, windowMs);
  return statusFrom(readStamps(storageKey(scope, id), windowMs), max, windowMs);
}

// Catat satu percobaan; kembalikan status SETELAH dicatat.
export function recordAttempt(scope: RateScope, id: string): RateStatus {
  const { max, windowMs } = LIMITS[scope];
  if (typeof window === 'undefined' || !id.trim()) return statusFrom([], max, windowMs);
  const key = storageKey(scope, id);
  const stamps = readStamps(key, windowMs);
  stamps.push(Date.now());
  writeStamps(key, stamps);
  return statusFrom(stamps, max, windowMs);
}

export function clearAttempts(scope: RateScope, id: string) {
  if (typeof window === 'undefined' || !id.trim()) return;
  writeStamps(storageKey(scope, id), []);
}

// Dilempar bila backend membalas HTTP 429
export class RateLimitError extends Error {
  retryAfterMs: number;
  constructor(message: string, retryAfterMs: number) {
    super(message);
    this.name = 'RateLimitError';
    this.retryAfterMs = retryAfterMs;
  }
}

export function formatDuration(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

// Hitung mundur sampai waktu `until` (epoch ms). Mengembalikan sisa ms (0 = selesai).
export function useCountdown(until: number | null): number {
  const calc = () => (until ? Math.max(0, until - Date.now()) : 0);
  const [left, setLeft] = useState(calc);
  useEffect(() => {
    setLeft(calc());
    if (!until) return;
    const id = setInterval(() => {
      const l = calc();
      setLeft(l);
      if (l <= 0) clearInterval(id);
    }, 500);
    return () => clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [until]);
  return left;
}
