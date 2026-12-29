import { upload } from '@vercel/blob/client';
import type { portfolioData } from '@/data/portfolio';
import type { PortfolioRevision } from './supabase';

export type PortfolioData = typeof portfolioData;

export const inputCls =
  'w-full rounded-lg border border-white/10 bg-[#0A0A0B] px-3 py-2 text-sm text-white placeholder:text-zinc-500 focus:border-[#FF7A1A] focus:outline-none focus:ring-1 focus:ring-[#FF7A1A]/40 transition-colors';

export const textareaCls = `${inputCls} min-h-[84px] resize-y leading-relaxed`;

export function moveArrayItem<T>(arr: T[], idx: number, dir: -1 | 1): T[] {
  const nextIdx = idx + dir;
  if (nextIdx < 0 || nextIdx >= arr.length) return arr;
  const copy = [...arr];
  [copy[idx], copy[nextIdx]] = [copy[nextIdx], copy[idx]];
  return copy;
}

export interface AuthSessionStatus {
  authenticated: boolean;
  user: string | null;
  csrfToken: string | null;
}

function extractUsername(rawUser: unknown): string | null {
  if (typeof rawUser === 'string' && rawUser.trim()) {
    return rawUser.trim();
  }
  if (rawUser && typeof rawUser === 'object' && 'username' in rawUser) {
    const uname = (rawUser as { username?: unknown }).username;
    if (typeof uname === 'string' && uname.trim()) {
      return uname.trim();
    }
  }
  return null;
}

export interface ApiResumeStatus {
  url: string;
  downloadUrl?: string;
  filename: string;
  size: number | null;
  uploadedAt: string | null;
  exists?: boolean;
  isFallback: boolean;
}

function buildHeaders(csrfToken?: string | null, includeJson = true): Record<string, string> {
  const headers: Record<string, string> = {
    'X-Requested-With': 'XMLHttpRequest',
  };
  if (includeJson) {
    headers['Content-Type'] = 'application/json';
  }
  if (csrfToken) {
    headers['X-CSRF-Token'] = csrfToken;
  }
  return headers;
}

export async function getAuthStatus(): Promise<AuthSessionStatus> {
  try {
    const res = await fetch('/api/auth/me', {
      method: 'GET',
      credentials: 'include',
      headers: buildHeaders(null, false),
    });
    if (!res.ok) {
      return { authenticated: false, user: null, csrfToken: null };
    }
    const json = (await res.json()) as {
      authenticated?: unknown;
      user?: unknown;
      csrfToken?: string | null;
    };
    return {
      authenticated: Boolean(json.authenticated),
      user: extractUsername(json.user),
      csrfToken: json.csrfToken ?? null,
    };
  } catch {
    return { authenticated: false, user: null, csrfToken: null };
  }
}

export async function loginAdmin(
  username: string,
  password: string,
  csrfToken?: string | null
): Promise<{ success: boolean; user?: string; csrfToken?: string; error?: string }> {
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(csrfToken, true),
      body: JSON.stringify({ username, password }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      user?: unknown;
      csrfToken?: string;
      error?: string;
    };
    if (!res.ok || !json.success) {
      return {
        success: false,
        error: json.error || `Login failed (${res.status})`,
      };
    }
    return {
      success: true,
      user: extractUsername(json.user) ?? undefined,
      csrfToken: json.csrfToken,
    };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Network error during login',
    };
  }
}

export async function logoutAdmin(csrfToken?: string | null): Promise<boolean> {
  try {
    const res = await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(csrfToken, false),
    });
    return res.ok;
  } catch {
    return false;
  }
}

export async function publishPortfolioServer(
  data: PortfolioData,
  csrfToken: string | null,
  label = 'Admin Publish'
): Promise<{
  success: boolean;
  fallbackToClient?: boolean;
  updatedAt?: string;
  error?: string;
}> {
  try {
    const res = await fetch('/api/portfolio', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(csrfToken, true),
      body: JSON.stringify({ data, label }),
    });
    const json = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      fallbackToClient?: boolean;
      updatedAt?: string;
      error?: string;
    };
    if (json.fallbackToClient) {
      return { success: false, fallbackToClient: true };
    }
    if (!res.ok) {
      return {
        success: false,
        error: json.error || `Publish failed (${res.status})`,
      };
    }
    return {
      success: Boolean(json.success),
      updatedAt: json.updatedAt,
    };
  } catch (err) {
    return {
      success: false,
      fallbackToClient: true,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export async function fetchPortfolioRevisionsServer(): Promise<{
  revisions: PortfolioRevision[];
  fallbackToClient?: boolean;
  error?: string;
}> {
  try {
    const res = await fetch('/api/portfolio?action=revisions', {
      method: 'GET',
      credentials: 'include',
      headers: buildHeaders(null, false),
    });
    const json = (await res.json().catch(() => ({}))) as {
      revisions?: PortfolioRevision[];
      fallbackToClient?: boolean;
      error?: string;
    };
    if (!res.ok) {
      return { revisions: [], error: json.error || `Failed (${res.status})` };
    }
    return {
      revisions: json.revisions || [],
      fallbackToClient: json.fallbackToClient,
    };
  } catch (err) {
    return {
      revisions: [],
      fallbackToClient: true,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}

export async function getResumeStatus(): Promise<ApiResumeStatus | null> {
  try {
    const res = await fetch('/api/resume', {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });
    if (!res.ok) return null;
    return (await res.json()) as ApiResumeStatus;
  } catch {
    return null;
  }
}

export async function uploadResumeViaBlob(
  file: File,
  csrfToken: string | null,
  onProgress?: (pct: number) => void
): Promise<{
  success: boolean;
  url?: string;
  filename?: string;
  fallbackToSupabase?: boolean;
  error?: string;
}> {
  try {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const stagingPath = `staging/${Date.now()}-${safeName}`;
    const blob = await upload(stagingPath, file, {
      access: 'public',
      handleUploadUrl: '/api/resume/upload-token',
      headers: buildHeaders(csrfToken, false),
      onUploadProgress: (progress) => {
        if (onProgress && typeof progress.percentage === 'number') {
          onProgress(Math.round(progress.percentage));
        }
      },
    });

    const finalizeRes = await fetch('/api/resume/finalize', {
      method: 'POST',
      credentials: 'include',
      headers: buildHeaders(csrfToken, true),
      body: JSON.stringify({
        stagingUrl: blob.url,
        filename: file.name,
      }),
    });
    const finalizeJson = (await finalizeRes.json().catch(() => ({}))) as {
      success?: boolean;
      url?: string;
      filename?: string;
      error?: string;
    };
    if (!finalizeRes.ok || !finalizeJson.success) {
      return {
        success: false,
        error: finalizeJson.error || `Finalize failed (${finalizeRes.status})`,
      };
    }

    return {
      success: true,
      url: finalizeJson.url,
      filename: finalizeJson.filename || file.name,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Blob upload unavailable';
    return {
      success: false,
      fallbackToSupabase: true,
      error: message,
    };
  }
}

export async function revertDynamicResume(
  csrfToken: string | null
): Promise<{ success: boolean; error?: string }> {
  try {
    const res = await fetch('/api/resume', {
      method: 'DELETE',
      credentials: 'include',
      headers: buildHeaders(csrfToken, false),
    });
    const json = (await res.json().catch(() => ({}))) as {
      success?: boolean;
      error?: string;
    };
    if (!res.ok) {
      return { success: false, error: json.error || `Revert failed (${res.status})` };
    }
    return { success: true };
  } catch (err) {
    return {
      success: false,
      error: err instanceof Error ? err.message : 'Network error',
    };
  }
}
