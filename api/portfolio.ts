import { createClient } from '@supabase/supabase-js';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { authenticateRequest, verifyCsrf } from './auth.js';

function getServerSupabase() {
  const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
  const serviceKey = process.env.SERVICE_ROLE_KEY || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) return null;
  return createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

const MAX_PORTFOLIO_BODY_BYTES = 2 * 1024 * 1024; // 2 MB cap against oversized payload stress

async function parseBody(req: VercelRequest): Promise<Record<string, unknown>> {
  if (req.body && typeof req.body === 'object') {
    const approxLen = JSON.stringify(req.body).length;
    if (approxLen > MAX_PORTFOLIO_BODY_BYTES) return { __tooLarge: true };
    return req.body as Record<string, unknown>;
  }
  if (typeof req.body === 'string') {
    if (req.body.length > MAX_PORTFOLIO_BODY_BYTES) return { __tooLarge: true };
    try {
      return JSON.parse(req.body);
    } catch {
      return {};
    }
  }
  return new Promise((resolve) => {
    let data = '';
    let exceeded = false;
    req.on('data', (chunk: Buffer | string) => {
      if (exceeded) return;
      data += chunk;
      if (data.length > MAX_PORTFOLIO_BODY_BYTES) {
        exceeded = true;
        resolve({ __tooLarge: true });
      }
    });
    req.on('end', () => {
      if (exceeded) return;
      try {
        resolve(JSON.parse(data));
      } catch {
        resolve({});
      }
    });
  });
}

function resolveAction(req: VercelRequest): string {
  if (req.query?.action) return String(req.query.action);
  const url = req.url || '';
  if (url.includes('/revisions')) return 'revisions';
  return '';
}

export default async function handler(req: VercelRequest, res: VercelResponse) {
  if (!res.status) {
    (res as unknown as { status: (code: number) => VercelResponse }).status = (code: number) => {
      res.statusCode = code;
      return res;
    };
  }
  if (!res.json) {
    (res as unknown as { json: (data: unknown) => VercelResponse }).json = (data: unknown) => {
      res.setHeader('Content-Type', 'application/json');
      res.end(JSON.stringify(data));
      return res;
    };
  }

  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Cache-Control', 'no-store');

  try {
    const action = resolveAction(req);
    const adminClient = getServerSupabase();

    // GET /api/portfolio/revisions — list saved CMS snapshots (requires admin session)
    if (req.method === 'GET' && action === 'revisions') {
      const session = await authenticateRequest(req);
      if (!session) {
        return res.status(401).json({ error: 'Unauthorized: Admin session required' });
      }
      if (!adminClient) {
        return res.status(200).json({ revisions: [], fallbackToClient: true });
      }
      const { data, error } = await adminClient
        .from('portfolio_revisions')
        .select('id, label, created_by, data, created_at')
        .order('created_at', { ascending: false })
        .limit(25);
      if (error) {
        return res.status(500).json({ error: error.message });
      }
      return res.status(200).json({ revisions: data || [] });
    }

    // POST /api/portfolio — authenticated save & snapshot publish using SERVICE_ROLE_KEY
    if (req.method === 'POST') {
      const session = await authenticateRequest(req);
      if (!session) {
        return res.status(401).json({ error: 'Unauthorized: Admin session required' });
      }
      if (!verifyCsrf(req)) {
        return res.status(403).json({ error: 'CSRF verification failed' });
      }

      const body = await parseBody(req);
      if ((body as { __tooLarge?: boolean }).__tooLarge) {
        return res.status(413).json({ error: 'Portfolio payload exceeds 2 MB safety limit' });
      }
      const { data, label } = body as { data?: unknown; label?: string };
      if (!data || typeof data !== 'object' || Array.isArray(data)) {
        return res.status(400).json({ error: 'Invalid portfolio data payload' });
      }

      if (!adminClient) {
        return res.status(200).json({
          success: false,
          fallbackToClient: true,
          message: 'Server SERVICE_ROLE_KEY not configured; falling back to client publish.',
        });
      }

      const now = new Date().toISOString();
      const { error: upsertErr } = await adminClient.from('portfolio_content').upsert(
        {
          id: 'main',
          data,
          updated_at: now,
        },
        { onConflict: 'id' }
      );
      if (upsertErr) {
        return res.status(500).json({ error: upsertErr.message });
      }

      // Sync site_theme_settings if present in payload (non-fatal if 1_phase.sql isn't run yet)
      try {
        const ts = (data as { themeSettings?: Record<string, unknown> }).themeSettings;
        if (ts && typeof ts === 'object') {
          await adminClient.from('site_theme_settings').upsert(
            {
              id: 'main',
              active_theme_id: typeof ts.activeThemeId === 'string' ? ts.activeThemeId : 'obsidian-ember',
              active_layout: typeof ts.activeLayout === 'string' ? ts.activeLayout : 'editorial-cinematic',
              custom_accent: typeof ts.customAccent === 'string' && ts.customAccent ? ts.customAccent : null,
              card_style: typeof ts.cardStyle === 'string' ? ts.cardStyle : 'glass',
              border_radius: typeof ts.borderRadius === 'string' ? ts.borderRadius : 'rounded',
              scene_mode: typeof ts.sceneMode === 'string' ? ts.sceneMode : 'full',
              font_scale: typeof ts.fontScale === 'string' ? ts.fontScale : 'standard',
              allow_visitor_switch: false,
              visitor_theme_ids: Array.isArray(ts.visitorThemeIds) ? ts.visitorThemeIds : undefined,
              updated_by: session.username,
              updated_at: now,
            },
            { onConflict: 'id' }
          );
        }
      } catch {
        // ignore missing table until 1_phase.sql is run
      }

      // Snapshot revision (non-fatal if revisions table isn't migrated yet)
      try {
        await adminClient.from('portfolio_revisions').insert({
          label: typeof label === 'string' && label.trim() ? label.trim() : 'Admin Publish',
          created_by: session.username,
          data,
        });
      } catch {
        // ignore missing table until admin_cms_migrations.sql is run
      }

      return res.status(200).json({
        success: true,
        updatedAt: now,
        publishedBy: session.username,
      });
    }

    res.setHeader('Allow', 'GET, POST');
    return res.status(405).json({ error: 'Method Not Allowed' });
  } catch (err: unknown) {
    console.error('Unhandled portfolio handler error:', err);
    return res.status(500).json({
      error: 'An unexpected server error occurred in portfolio CMS endpoint.',
    });
  }
}
