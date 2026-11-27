// Fungsi autentikasi & profil: login, register, lupa/reset kata sandi, /api/me
import { useEffect } from 'react';
import { usePipelineStore } from '@/store/usePipelineStore';
import { API_BASE, authHeaders, getToken, readError, redirectToLogin, clearSession } from '@/lib/api';
import { RateLimitError, RATE_WINDOW_MS } from '@/lib/rateLimit';

const json = { 'Content-Type': 'application/json' };

// Backend membalas 429 (Too Many Requests) -> ubah jadi RateLimitError agar UI bisa menampilkan hitung mundur
async function throwIfRateLimited(res: Response, what: string): Promise<void> {
  if (res.status !== 429) return;
  const ra = Number(res.headers.get('Retry-After'));
  const retryAfterMs = Number.isFinite(ra) && ra > 0 ? ra * 1000 : RATE_WINDOW_MS;
  throw new RateLimitError(`Terlalu banyak percobaan ${what}. Silakan coba lagi nanti.`, retryAfterMs);
}

export interface MeProfile {
  fullName: string;
  username: string;
  email: string;
  institution: string;
  bio: string;
}

// Bentuk respons backend bisa berbeda penamaan; baca beberapa kemungkinan
export function normalizeUser(u: any): MeProfile {
  const user = u?.user ?? u ?? {};
  const email = String(user.email ?? '');
  return {
    fullName: String(user.full_name ?? user.fullName ?? user.name ?? ''),
    username: String(user.username ?? (email ? email.split('@')[0] : '')),
    email,
    institution: String(user.institution ?? user.institusi ?? ''),
    bio: String(user.bio ?? ''),
  };
}

export async function loginRequest(identifier: string, password: string): Promise<void> {
  const body = new URLSearchParams();
  body.append('username', identifier);
  body.append('password', password);
  const res = await fetch(`${API_BASE}/api/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });
  await throwIfRateLimited(res, 'masuk');
  if (!res.ok) throw new Error(await readError(res, 'Email atau kata sandi salah'));
  const data = await res.json();
  const token = data.access_token ?? data.token;
  if (!token) throw new Error('Server tidak mengembalikan token login.');
  localStorage.setItem('token', token);
}

export interface RegisterInput {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  username?: string;
  institution?: string;
}

export interface RegisterSchema {
  props: string[];
  required: string[];
}

// Baca skema RegisterRequest langsung dari backend (/openapi.json) agar nama field selalu cocok.
let registerSchemaCache: RegisterSchema | null = null;
export async function fetchRegisterSchema(): Promise<RegisterSchema | null> {
  if (registerSchemaCache) return registerSchemaCache;
  try {
    const res = await fetch(`${API_BASE}/openapi.json`);
    if (!res.ok) return null;
    const spec = await res.json();
    const sch = spec?.components?.schemas?.RegisterRequest;
    if (!sch) return null;
    registerSchemaCache = { props: Object.keys(sch.properties ?? {}), required: sch.required ?? [] };
    return registerSchemaCache;
  } catch {
    return null;
  }
}

// Petakan nama field backend -> isian formulir
const mapField = (prop: string): keyof RegisterInput | 'bio' | null => {
  const p = prop.toLowerCase();
  if (/^(full_?name|name|nama|nama_?lengkap)$/.test(p)) return 'fullName';
  if (p === 'email') return 'email';
  if (p === 'username') return 'username';
  if (/^(password|kata_?sandi)$/.test(p)) return 'password';
  if (/^(confirm_?password|password_?confirm(ation)?|konfirmasi_?(kata_?sandi|password))$/.test(p)) return 'confirmPassword';
  if (/^(institution|institusi|organization|affiliation)$/.test(p)) return 'institution';
  if (p === 'bio') return 'bio';
  return null;
};

export const deriveUsername = (email: string): string =>
  email.split('@')[0].toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 30) || 'user';

export async function registerRequest(input: RegisterInput): Promise<void> {
  const schema = await fetchRegisterSchema();
  let body: Record<string, any>;

  if (schema) {
    body = {};
    const unknownRequired: string[] = [];
    for (const prop of schema.props) {
      const field = mapField(prop);
      let value: string | undefined;
      if (field === 'bio') value = undefined;
      else if (field) value = (input as any)[field];
      if (field === 'username' && !value) value = deriveUsername(input.email);
      if (value !== undefined && value !== '') body[prop] = value;
      else if (!field && schema.required.includes(prop)) unknownRequired.push(prop);
    }
    if (unknownRequired.length) {
      throw new Error(`Backend meminta isian "${unknownRequired.join(', ')}" yang belum tersedia di formulir pendaftaran.`);
    }
  } else {
    // Skema tidak terbaca: pakai bentuk umum (field ekstra diabaikan backend)
    body = {
      full_name: input.fullName,
      name: input.fullName,
      email: input.email,
      password: input.password,
      confirm_password: input.confirmPassword,
    };
    if (input.username) body.username = input.username;
    if (input.institution) body.institution = input.institution;
  }

  const res = await fetch(`${API_BASE}/api/register`, {
    method: 'POST',
    headers: json,
    body: JSON.stringify(body),
  });
  await throwIfRateLimited(res, 'pendaftaran');
  if (!res.ok) throw new Error(await readError(res, 'Pendaftaran gagal'));
}

export async function fetchMe(): Promise<MeProfile> {
  const res = await fetch(`${API_BASE}/api/me`, { headers: authHeaders() });
  if (res.status === 401) {
    redirectToLogin();
    throw new Error('Sesi berakhir. Silakan masuk kembali.');
  }
  if (!res.ok) throw new Error(await readError(res, 'Gagal memuat profil'));
  return normalizeUser(await res.json());
}

export async function updateMe(patch: { fullName?: string; institution?: string; bio?: string }): Promise<MeProfile> {
  const body: Record<string, string> = {};
  if (patch.fullName !== undefined) { body.full_name = patch.fullName; body.name = patch.fullName; }
  if (patch.institution !== undefined) body.institution = patch.institution;
  if (patch.bio !== undefined) body.bio = patch.bio;
  const res = await fetch(`${API_BASE}/api/me`, {
    method: 'PATCH',
    headers: authHeaders(true),
    body: JSON.stringify(body),
  });
  if (res.status === 401) {
    redirectToLogin();
    throw new Error('Sesi berakhir. Silakan masuk kembali.');
  }
  if (!res.ok) throw new Error(await readError(res, 'Gagal menyimpan profil'));
  return normalizeUser(await res.json());
}

// Selalu dianggap berhasil kecuali server/jaringan error (tidak membocorkan apakah email terdaftar)
export async function forgotPasswordRequest(email: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/forgot-password`, {
    method: 'POST',
    headers: json,
    body: JSON.stringify({ email }),
  });
  if (res.ok || res.status === 404) return;
  throw new Error(await readError(res, 'Gagal mengirim tautan pemulihan'));
}

export async function resetPasswordRequest(token: string, password: string, confirmPassword: string): Promise<void> {
  const res = await fetch(`${API_BASE}/api/reset-password`, {
    method: 'POST',
    headers: json,
    body: JSON.stringify({ token, password, new_password: password, confirm_password: confirmPassword }),
  });
  if (!res.ok) throw new Error(await readError(res, 'Tautan pemulihan tidak valid atau sudah kedaluwarsa'));
}

export function logout(): void {
  clearSession();
  window.location.href = '/login';
}

// Pasang di halaman yang butuh login: cek token, muat profil asli ke store.
export function useAuthProfile(): void {
  const updateUserProfile = usePipelineStore((s) => s.updateUserProfile);
  useEffect(() => {
    if (!getToken()) {
      redirectToLogin();
      return;
    }
    fetchMe()
      .then((p) => updateUserProfile(p))
      .catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
