import React, { createContext, useContext, useState, useEffect, useCallback, useRef, ReactNode } from 'react';
import { portfolioData as defaultPortfolioData } from '../data/portfolio';
import {
  applyThemeToDocument,
  mergeThemeSettings,
  PORTFOLIO_THEMES,
  resolveThemeTokens,
  type PortfolioThemeDefinition,
  type PortfolioThemeSettings,
  type ThemeId,
} from '../config/themes';
import {
  getSupabaseClient,
  isSupabaseConfigured,
  uploadResumeToSupabase,
  uploadAssetToSupabase,
} from '../lib/supabase';

export type PortfolioDataType = typeof defaultPortfolioData;

interface SiteThemeSettingsRow {
  active_theme_id?: string | null;
  active_layout?: string | null;
  custom_accent?: string | null;
  card_style?: string | null;
  border_radius?: string | null;
  scene_mode?: string | null;
  font_scale?: string | null;
  allow_visitor_switch?: boolean | null;
  visitor_theme_ids?: unknown;
}

function rowToThemeSettings(row: SiteThemeSettingsRow): PortfolioThemeSettings {
  return mergeThemeSettings({
    activeThemeId: row.active_theme_id as PortfolioThemeSettings['activeThemeId'],
    activeLayout: row.active_layout as PortfolioThemeSettings['activeLayout'],
    customAccent: row.custom_accent ?? '',
    cardStyle: row.card_style as PortfolioThemeSettings['cardStyle'],
    borderRadius: row.border_radius as PortfolioThemeSettings['borderRadius'],
    sceneMode: row.scene_mode as PortfolioThemeSettings['sceneMode'],
    fontScale: row.font_scale as PortfolioThemeSettings['fontScale'],
    allowVisitorThemeSwitch:
      typeof row.allow_visitor_switch === 'boolean' ? row.allow_visitor_switch : undefined,
    visitorThemeIds: Array.isArray(row.visitor_theme_ids)
      ? (row.visitor_theme_ids as ThemeId[])
      : undefined,
  });
}

function mergePortfolio(cloud: Partial<PortfolioDataType> | null | undefined): PortfolioDataType {
  if (!cloud) return defaultPortfolioData;

  const mergedHero = {
    ...defaultPortfolioData.hero,
    ...cloud.hero,
    idCard: { ...defaultPortfolioData.hero.idCard, ...cloud.hero?.idCard },
  };
  if (mergedHero.profilePhoto === '/umesh.jpg') {
    mergedHero.profilePhoto = '/umesh-cutout.png';
  }

  const mergedNavbar = {
    ...defaultPortfolioData.navbar,
    ...cloud.navbar,
  };
  if (mergedNavbar.avatarUrl === '/umesh.jpg') {
    mergedNavbar.avatarUrl = '/umesh-cutout.png';
  }

  return {
    ...defaultPortfolioData,
    ...cloud,
    header: { ...defaultPortfolioData.header, ...cloud.header },
    navbar: mergedNavbar,
    footer: { ...defaultPortfolioData.footer, ...cloud.footer },
    themeSettings: mergeThemeSettings(cloud.themeSettings),
    sectionOrder: cloud.sectionOrder?.length ? cloud.sectionOrder : defaultPortfolioData.sectionOrder,
    sectionVisibility: { ...defaultPortfolioData.sectionVisibility, ...cloud.sectionVisibility },
    sectionMeta: { ...defaultPortfolioData.sectionMeta, ...cloud.sectionMeta },
    customSections: cloud.customSections ?? defaultPortfolioData.customSections,
    hero: mergedHero,
    about: { ...defaultPortfolioData.about, ...cloud.about },
    skills: { ...defaultPortfolioData.skills, ...cloud.skills },
    resume: { ...defaultPortfolioData.resume, ...cloud.resume },
    contact: { ...defaultPortfolioData.contact, ...cloud.contact },
    projects: cloud.projects ?? defaultPortfolioData.projects,
    experience: cloud.experience ?? defaultPortfolioData.experience,
    education: cloud.education ?? defaultPortfolioData.education,
    certifications: cloud.certifications ?? defaultPortfolioData.certifications,
  };
}

function persistLocal(next: PortfolioDataType) {
  try {
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(next));
  } catch (e) {
    console.warn(e);
  }
}

interface PortfolioContextType {
  data: PortfolioDataType;
  themeSettings: PortfolioThemeSettings;
  activeTheme: PortfolioThemeDefinition;
  availableThemes: PortfolioThemeDefinition[];
  setPreviewThemeSettings: (next: PortfolioThemeSettings | null) => void;
  isLoading: boolean;
  isSaving: boolean;
  isCloudSynced: boolean;
  cloudStatusText: string;
  lastSaved: string | null;
  savePortfolioData: (newData: PortfolioDataType) => Promise<{ success: boolean; error?: string }>;
  uploadResume: (file: File) => Promise<{ success: boolean; url?: string; error?: string }>;
  uploadAsset: (file: File, folder?: string, bucket?: string) => Promise<{ success: boolean; url?: string; error?: string }>;
  resetToDefaultData: () => Promise<void>;
  fetchFromCloud: () => Promise<boolean>;
}

const LOCAL_STORAGE_KEY = 'portfolio_custom_data_v1';
const VISITOR_THEME_KEY = 'portfolio_visitor_theme_v1';
const UPDATE_EVENT_NAME = 'portfolio_data_updated';

const PortfolioContext = createContext<PortfolioContextType | null>(null);

export const PortfolioProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  // Load initially from localStorage if present to ensure 0ms render latency without flicker
  const [data, setData] = useState<PortfolioDataType>(() => {
    if (typeof window !== 'undefined') {
      try {
        const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (saved) {
          const parsed = JSON.parse(saved);
          return mergePortfolio(parsed);
        }
      } catch (e) {
        console.warn('Failed to parse local portfolio data, falling back to defaults:', e);
      }
    }
    return defaultPortfolioData;
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isCloudSynced, setIsCloudSynced] = useState<boolean>(false);
  const [cloudStatusText, setCloudStatusText] = useState<string>('Checking cloud sync...');
  const [lastSaved, setLastSaved] = useState<string | null>(null);
  const [availableThemes, setAvailableThemes] = useState<PortfolioThemeDefinition[]>(PORTFOLIO_THEMES);
  const [previewThemeSettings, setPreviewThemeSettings] = useState<PortfolioThemeSettings | null>(null);

  // Admin-only theme control: clear any legacy visitor theme override in localStorage
  useEffect(() => {
    try {
      localStorage.removeItem(VISITOR_THEME_KEY);
    } catch {
      // ignore storage errors
    }
  }, []);

  const setVisitorThemeIdRef = useRef(0);
  void setVisitorThemeIdRef;

  const dataRef = useRef(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const effectiveThemeSettings = previewThemeSettings ?? mergeThemeSettings(data.themeSettings);
  const effectiveVisitorThemeId: ThemeId | null = null;

  const { theme: activeTheme } = resolveThemeTokens(
    effectiveThemeSettings,
    effectiveVisitorThemeId,
    availableThemes
  );

  useEffect(() => {
    applyThemeToDocument(effectiveThemeSettings, effectiveVisitorThemeId, availableThemes);
  }, [effectiveThemeSettings, effectiveVisitorThemeId, availableThemes]);

  // Fetch data from Supabase cloud
  const fetchFromCloud = useCallback(async (): Promise<boolean> => {
    const client = getSupabaseClient();
    if (!client) {
      setIsCloudSynced(false);
      setCloudStatusText('Local storage mode (Supabase not configured)');
      setIsLoading(false);
      return false;
    }

    try {
      setCloudStatusText('Syncing with Supabase...');
      const { data: row, error } = await client
        .from('portfolio_content')
        .select('data, updated_at')
        .eq('id', 'main')
        .maybeSingle();

      if (error) {
        console.warn('Supabase fetch error:', error.message);
        setIsCloudSynced(false);
        setCloudStatusText(`Cloud fetch error: ${error.message}`);
        setIsLoading(false);
        return false;
      }

      const cloudData = row?.data;
      const hasCloudData =
        cloudData !== null &&
        cloudData !== undefined &&
        typeof cloudData === 'object' &&
        !Array.isArray(cloudData) &&
        Object.keys(cloudData as object).length > 0;

      if (hasCloudData) {
        let mergedData = mergePortfolio(cloudData as Partial<PortfolioDataType>);

        // Also sync dedicated site_theme_settings & portfolio_themes if 1_phase.sql is applied
        try {
          const [themeSettingsRes, themesRes] = await Promise.all([
            client
              .from('site_theme_settings')
              .select(
                'active_theme_id, active_layout, custom_accent, card_style, border_radius, scene_mode, font_scale, allow_visitor_switch, visitor_theme_ids'
              )
              .eq('id', 'main')
              .maybeSingle(),
            client
              .from('portfolio_themes')
              .select('id, name, description, mode, tokens, is_enabled, sort_order')
              .eq('is_enabled', true)
              .order('sort_order', { ascending: true }),
          ]);

          if (!themeSettingsRes.error && themeSettingsRes.data) {
            mergedData = {
              ...mergedData,
              themeSettings: rowToThemeSettings(themeSettingsRes.data as SiteThemeSettingsRow),
            };
          }

          if (!themesRes.error && Array.isArray(themesRes.data) && themesRes.data.length > 0) {
            const loadedThemes: PortfolioThemeDefinition[] = themesRes.data
              .filter((r) => r && typeof r.id === 'string' && r.tokens && typeof r.tokens === 'object')
              .map((r) => {
                const fallback = PORTFOLIO_THEMES.find((t) => t.id === r.id);
                return {
                  id: r.id as ThemeId,
                  name: String(r.name || fallback?.name || r.id),
                  tagline: String(r.description || fallback?.tagline || ''),
                  mode: r.mode === 'light' ? 'light' : 'dark',
                  tokens: {
                    ...(fallback?.tokens || PORTFOLIO_THEMES[0].tokens),
                    ...(r.tokens as Partial<PortfolioThemeDefinition['tokens']>),
                  },
                };
              });
            if (loadedThemes.length > 0) {
              setAvailableThemes(loadedThemes);
            }
          }
        } catch {
          // Non-fatal if 1_phase.sql tables are not yet created
        }

        setData(mergedData);
        persistLocal(mergedData);
        setIsCloudSynced(true);
        setCloudStatusText('Synced with Supabase Cloud');
        if (row?.updated_at) {
          setLastSaved(new Date(row.updated_at).toISOString());
        }
        setIsLoading(false);
        return true;
      }

      const seedPayload: PortfolioDataType = (() => {
        try {
          const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
          if (saved) {
            return mergePortfolio(JSON.parse(saved));
          }
        } catch (e) {
          console.warn(e);
        }
        return defaultPortfolioData;
      })();
      const { error: seedError } = await client.from('portfolio_content').upsert(
        {
          id: 'main',
          data: seedPayload,
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'id' }
      );

      if (seedError) {
        setIsCloudSynced(true);
        setCloudStatusText(`Connected to Supabase (seed pending: ${seedError.message})`);
        setIsLoading(false);
        return false;
      }

      setData(seedPayload);
      persistLocal(seedPayload);
      setIsCloudSynced(true);
      setCloudStatusText('Seeded default portfolio data to Supabase');
      setLastSaved(new Date().toISOString());
      setIsLoading(false);
      return true;
    } catch (err: unknown) {
      console.warn('Failed to sync from cloud:', err);
      setIsCloudSynced(false);
      setCloudStatusText('Could not reach cloud database');
      setIsLoading(false);
      return false;
    }
  }, []);

  // Sync on mount, when the tab is focused, and live via Realtime
  useEffect(() => {
    fetchFromCloud();

    const handleUpdate = () => {
      try {
        const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
        if (saved) {
          setData(mergePortfolio(JSON.parse(saved)));
        }
      } catch (e) {
        console.warn(e);
      }
    };

    const refreshFromCloud = () => {
      if (document.visibilityState !== 'visible') return;
      void fetchFromCloud();
    };

    window.addEventListener(UPDATE_EVENT_NAME, handleUpdate);
    window.addEventListener('storage', handleUpdate);
    window.addEventListener('focus', refreshFromCloud);
    document.addEventListener('visibilitychange', refreshFromCloud);

    const client = getSupabaseClient();
    const channel = client
      ?.channel('portfolio-live')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'portfolio_content', filter: 'id=eq.main' },
        (payload) => {
          const row = payload.new as { data?: Partial<PortfolioDataType>; updated_at?: string } | undefined;
          if (!row?.data) return;
          const merged = mergePortfolio(row.data);
          setData(merged);
          persistLocal(merged);
          setIsCloudSynced(true);
          setCloudStatusText('Live update from Supabase');
          if (row.updated_at) {
            setLastSaved(new Date(row.updated_at).toISOString());
          }
        }
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'site_theme_settings', filter: 'id=eq.main' },
        (payload) => {
          const row = payload.new as SiteThemeSettingsRow | undefined;
          if (!row?.active_theme_id) return;
          const nextThemeSettings = rowToThemeSettings(row);
          setData((prev) => {
            const next = { ...prev, themeSettings: nextThemeSettings };
            persistLocal(next);
            return next;
          });
        }
      )
      .subscribe();

    return () => {
      window.removeEventListener(UPDATE_EVENT_NAME, handleUpdate);
      window.removeEventListener('storage', handleUpdate);
      window.removeEventListener('focus', refreshFromCloud);
      document.removeEventListener('visibilitychange', refreshFromCloud);
      if (client && channel) {
        void client.removeChannel(channel);
      }
    };
  }, [fetchFromCloud]);

  // Save portfolio data (Local + Cloud)
  const savePortfolioData = useCallback(
    async (newData: PortfolioDataType): Promise<{ success: boolean; error?: string }> => {
      setIsSaving(true);

      setData(newData);
      persistLocal(newData);
      setLastSaved(new Date().toISOString());
      window.dispatchEvent(new Event(UPDATE_EVENT_NAME));

      const client = getSupabaseClient();
      if (!client) {
        setIsSaving(false);
        setIsCloudSynced(false);
        setCloudStatusText('Saved locally. Supabase is not connected.');
        return {
          success: false,
          error: 'Saved in this browser only. Connect Supabase to publish to the live website.',
        };
      }

      try {
        const { error } = await client.from('portfolio_content').upsert(
          {
            id: 'main',
            data: newData,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );

        if (error) {
          console.warn('Supabase upsert error:', error);
          setIsSaving(false);
          setIsCloudSynced(false);
          setCloudStatusText(`Saved locally, but Supabase error: ${error.message}`);
          return {
            success: false,
            error: `Not published live: ${error.message}`,
          };
        }

        // Sync site_theme_settings table (non-fatal if 1_phase.sql is not run yet)
        try {
          const ts = mergeThemeSettings(newData.themeSettings);
          await client.from('site_theme_settings').upsert(
            {
              id: 'main',
              active_theme_id: ts.activeThemeId,
              active_layout: ts.activeLayout,
              custom_accent: ts.customAccent || null,
              card_style: ts.cardStyle,
              border_radius: ts.borderRadius,
              scene_mode: ts.sceneMode,
              font_scale: ts.fontScale,
              allow_visitor_switch: false,
              visitor_theme_ids: ts.visitorThemeIds,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'id' }
          );
        } catch {
          // ignore if site_theme_settings table hasn't been created yet
        }

        setIsSaving(false);
        setIsCloudSynced(true);
        setCloudStatusText('Published live to the public website');
        return { success: true };
      } catch (err: unknown) {
        const msg = err instanceof Error ? err.message : String(err);
        setIsSaving(false);
        setIsCloudSynced(false);
        setCloudStatusText(`Saved locally, cloud error: ${msg}`);
        return {
          success: false,
          error: `Not published live: ${msg}`,
        };
      }
    },
    []
  );

  // Upload resume file and update state
  const uploadResume = useCallback(
    async (file: File): Promise<{ success: boolean; url?: string; error?: string }> => {
      setIsSaving(true);

      // Try uploading to Supabase Storage if configured
      if (isSupabaseConfigured()) {
        const uploadRes = await uploadResumeToSupabase(file);
        if (uploadRes.success && uploadRes.url) {
          const updated: PortfolioDataType = {
            ...dataRef.current,
            resume: {
              ...dataRef.current.resume,
              pdfUrl: uploadRes.url,
              exists: true,
            },
          };
          const saved = await savePortfolioData(updated);
          setIsSaving(false);
          return {
            success: saved.success,
            url: uploadRes.url,
            error: saved.error,
          };
        } else {
          console.warn('Supabase storage upload failed:', uploadRes.error);
        }
      }

      // Fallback: If Supabase Storage is not set up or failed, create local object URL / persistent base64
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = async () => {
          const base64Url = reader.result as string;
          const updated: PortfolioDataType = {
            ...dataRef.current,
            resume: {
              ...dataRef.current.resume,
              pdfUrl: base64Url,
              exists: true,
            },
          };
          const saved = await savePortfolioData(updated);
          setIsSaving(false);
          resolve({
            success: saved.success,
            url: base64Url,
            error: saved.error
              || (isSupabaseConfigured()
                ? 'Stored using direct data encoding. Create "resumes" bucket in Supabase for public CDN hosting.'
                : 'Stored in local storage. Connect Supabase Storage for permanent CDN hosting.'),
          });
        };
        reader.onerror = () => {
          setIsSaving(false);
          resolve({ success: false, error: 'Failed to read resume file.' });
        };
        reader.readAsDataURL(file);
      });
    },
    [savePortfolioData]
  );

  // Upload an asset (photo, image, video) to Supabase Storage
  const uploadAsset = useCallback(
    async (
      file: File,
      folder = 'images',
      bucket = 'assets'
    ): Promise<{ success: boolean; url?: string; error?: string }> => {
      if (isSupabaseConfigured()) {
        const res = await uploadAssetToSupabase(file, folder, bucket);
        if (res.success && res.url) {
          return res;
        }
        // Avoid encoding large binaries/videos as base64 inside JSONB when cloud upload fails
        if (file.type.startsWith('video/') || file.size > 1024 * 1024 || bucket === 'portfolio-assets') {
          return {
            success: false,
            error: res.error || `Upload failed for bucket "${bucket}"`,
          };
        }
      }

      if (file.type.startsWith('video/') || file.size > 1024 * 1024) {
        return {
          success: false,
          error: 'Supabase is required to upload videos or files larger than 1MB.',
        };
      }

      // Fallback for small images when offline/unconfigured: Read as base64 data URL
      return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onloadend = () => {
          resolve({ success: true, url: reader.result as string });
        };
        reader.onerror = () => {
          resolve({ success: false, error: 'Failed to read file.' });
        };
        reader.readAsDataURL(file);
      });
    },
    []
  );

  // Reset to default portfolio data
  const resetToDefaultData = useCallback(async () => {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(LOCAL_STORAGE_KEY);
    }
    setData(defaultPortfolioData);
    setLastSaved(null);
    window.dispatchEvent(new Event(UPDATE_EVENT_NAME));

    const client = getSupabaseClient();
    if (client) {
      try {
        await client.from('portfolio_content').upsert(
          {
            id: 'main',
            data: defaultPortfolioData,
            updated_at: new Date().toISOString(),
          },
          { onConflict: 'id' }
        );
        setIsCloudSynced(true);
        setCloudStatusText('Reset to defaults and synced with Supabase');
      } catch (e) {
        console.warn(e);
      }
    }
  }, []);

  return (
    <PortfolioContext.Provider
      value={{
        data,
        themeSettings: effectiveThemeSettings,
        activeTheme,
        availableThemes,
        setPreviewThemeSettings,
        isLoading,
        isSaving,
        isCloudSynced,
        cloudStatusText,
        lastSaved,
        savePortfolioData,
        uploadResume,
        uploadAsset,
        resetToDefaultData,
        fetchFromCloud,
      }}
    >
      {children}
    </PortfolioContext.Provider>
  );
};

export function usePortfolio() {
  const context = useContext(PortfolioContext);
  if (!context) {
    throw new Error('usePortfolio must be used within a PortfolioProvider');
  }
  return context;
}
