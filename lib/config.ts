// Alamat backend FastAPI (laptop teman). Ubah di sini saja jika IP berganti,
// atau set NEXT_PUBLIC_API_URL di .env.local (tanpa /api di belakang).
export const API_BASE: string = (
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'
).replace(/\/+$/, '');
