import { afterEach, describe, expect, it, vi } from 'vitest';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { portfolioData } from '@/data/portfolio';
import {
  DEFAULT_THEME_SETTINGS,
  PORTFOLIO_THEMES,
  mergeThemeSettings,
  resolveThemeTokens,
} from '@/config/themes';
import {
  getAuthStatus,
  getResumeStatus,
  loginAdmin,
  publishPortfolioServer,
} from '@/lib/adminApi';
import portfolioHandler from '../../api/portfolio';
import * as authModule from '../../api/auth';

function createMockRes() {
  let statusCode = 200;
  let jsonBody: unknown = null;
  const headers: Record<string, string> = {};

  const res = {
    setHeader(name: string, value: string) {
      headers[name.toLowerCase()] = value;
    },
    status(code: number) {
      statusCode = code;
      return res;
    },
    json(data: unknown) {
      jsonBody = data;
      return res;
    },
    end(chunk?: string) {
      if (chunk) {
        try {
          jsonBody = JSON.parse(chunk);
        } catch {
          jsonBody = chunk;
        }
      }
      return res;
    },
  } as unknown as VercelResponse;

  return {
    res,
    get statusCode() {
      return statusCode;
    },
    get body() {
      return jsonBody as Record<string, unknown>;
    },
    headers,
  };
}

describe('Portfolio CMS schema defaults', () => {
  it('exposes complete sectionVisibility and visible navbar items by default', () => {
    expect(portfolioData.sectionVisibility).toMatchObject({
      about: true,
      skills: true,
      projects: true,
      experience: true,
      education: true,
      certifications: true,
      contact: true,
    });
    expect(portfolioData.navbar.items.length).toBeGreaterThan(0);
    expect(portfolioData.navbar.items.every((i) => i.visible !== false)).toBe(true);
    expect(portfolioData.footer?.copyrightText).toBeTruthy();
    expect(portfolioData.hero.cvCtaText).toBe('View CV');
    expect(portfolioData.hero.cvCtaLink).toBe('/resume');
  });
});

describe('/api/portfolio security & fallback handler', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('rejects unauthenticated GET revisions with 401', async () => {
    vi.spyOn(authModule, 'authenticateRequest').mockResolvedValue(null);
    const req = {
      method: 'GET',
      url: '/api/portfolio?action=revisions',
      query: { action: 'revisions' },
      headers: {},
    } as unknown as VercelRequest;
    const mock = createMockRes();

    await portfolioHandler(req, mock.res);
    expect(mock.statusCode).toBe(401);
  });

  it('rejects authenticated POST without valid CSRF with 403', async () => {
    vi.spyOn(authModule, 'authenticateRequest').mockResolvedValue({
      username: 'admin',
    });
    vi.spyOn(authModule, 'verifyCsrf').mockReturnValue(false);

    const req = {
      method: 'POST',
      url: '/api/portfolio',
      headers: {},
      body: { data: portfolioData },
    } as unknown as VercelRequest;
    const mock = createMockRes();

    await portfolioHandler(req, mock.res);
    expect(mock.statusCode).toBe(403);
  });

  it('returns fallbackToClient: true when SERVICE_ROLE_KEY is unset', async () => {
    vi.spyOn(authModule, 'authenticateRequest').mockResolvedValue({
      username: 'admin',
    });
    vi.spyOn(authModule, 'verifyCsrf').mockReturnValue(true);

    const prevServiceKey = process.env.SERVICE_ROLE_KEY;
    const prevSupaKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
    delete process.env.SERVICE_ROLE_KEY;
    delete process.env.SUPABASE_SERVICE_ROLE_KEY;

    try {
      const req = {
        method: 'POST',
        url: '/api/portfolio',
        headers: {},
        body: { data: portfolioData, label: 'Test Publish' },
      } as unknown as VercelRequest;
      const mock = createMockRes();

      await portfolioHandler(req, mock.res);
      expect(mock.statusCode).toBe(200);
      expect(mock.body.fallbackToClient).toBe(true);
    } finally {
      if (prevServiceKey) process.env.SERVICE_ROLE_KEY = prevServiceKey;
      if (prevSupaKey) process.env.SUPABASE_SERVICE_ROLE_KEY = prevSupaKey;
    }
  });

  it('rejects oversized POST payloads with 413', async () => {
    vi.spyOn(authModule, 'authenticateRequest').mockResolvedValue({
      username: 'admin',
    });
    vi.spyOn(authModule, 'verifyCsrf').mockReturnValue(true);

    const req = {
      method: 'POST',
      url: '/api/portfolio',
      headers: {},
      body: 'x'.repeat(2 * 1024 * 1024 + 64),
    } as unknown as VercelRequest;
    const mock = createMockRes();

    await portfolioHandler(req, mock.res);
    expect(mock.statusCode).toBe(413);
  });
});

describe('adminApi client helpers', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('sends CSRF and X-Requested-With headers on publish and login', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({ authenticated: true, user: 'admin', csrfToken: 'tok-1', success: true }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const auth = await getAuthStatus();
    expect(auth.authenticated).toBe(true);
    expect(auth.csrfToken).toBe('tok-1');

    await loginAdmin('admin', 'secret', 'tok-1');
    const loginInit = fetchMock.mock.calls[1][1] as RequestInit;
    expect((loginInit.headers as Record<string, string>)['X-CSRF-Token']).toBe('tok-1');
    expect((loginInit.headers as Record<string, string>)['X-Requested-With']).toBe('XMLHttpRequest');

    await publishPortfolioServer(portfolioData, 'tok-1', 'Unit test');
    const publishInit = fetchMock.mock.calls[2][1] as RequestInit;
    expect(publishInit.credentials).toBe('include');
    expect((publishInit.headers as Record<string, string>)['X-CSRF-Token']).toBe('tok-1');
  });

  it('parses /api/resume status contract with isFallback', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        url: 'https://blob.example/resume.pdf',
        filename: 'resume.pdf',
        size: 1024,
        uploadedAt: '2026-12-02T00:00:00.000Z',
        isFallback: false,
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const status = await getResumeStatus();
    expect(status?.isFallback).toBe(false);
    expect(status?.url).toBe('https://blob.example/resume.pdf');
  });

  it('normalizes legacy { username } object responses from auth endpoints to a string', async () => {
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      json: async () => ({
        authenticated: true,
        success: true,
        user: { username: 'UMESH' },
        csrfToken: 'tok-obj',
      }),
    });
    vi.stubGlobal('fetch', fetchMock);

    const auth = await getAuthStatus();
    expect(auth.user).toBe('UMESH');

    const login = await loginAdmin('UMESH', '08092002', 'tok-obj');
    expect(login.user).toBe('UMESH');
  });
});

describe('Multi-theme & UI layout configuration', () => {
  it('provides 9 built-in themes including OLED black, dark, and light modes with valid tokens', () => {
    expect(PORTFOLIO_THEMES.length).toBe(9);
    expect(PORTFOLIO_THEMES.some((t) => t.tokens.base === '#000000')).toBe(true);
    expect(PORTFOLIO_THEMES.some((t) => t.mode === 'dark')).toBe(true);
    expect(PORTFOLIO_THEMES.some((t) => t.mode === 'light')).toBe(true);
    expect(portfolioData.themeSettings).toMatchObject(DEFAULT_THEME_SETTINGS);
    expect(portfolioData.themeSettings.allowVisitorThemeSwitch).toBe(false);
  });

  it('merges partial theme settings safely and resolves custom accent overrides', () => {
    const merged = mergeThemeSettings({
      activeThemeId: 'midnight-sapphire',
      activeLayout: 'executive-bento',
      customAccent: '#22C55E',
    });
    expect(merged.activeThemeId).toBe('midnight-sapphire');
    expect(merged.activeLayout).toBe('executive-bento');

    const resolved = resolveThemeTokens(merged);
    expect(resolved.theme.id).toBe('midnight-sapphire');
    expect(resolved.tokens.accent).toBe('#22C55E');
    expect(resolved.accentRgb).toBe('34, 197, 94');
  });
});
