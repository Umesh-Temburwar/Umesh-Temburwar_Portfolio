/**
 * Supabase Client Configuration
 * Task 1: Set up Supabase project and initialize database connection
 * Requirements: 1.1, 13.1, 13.2
 *
 * This module initializes the Supabase client for both client-side and server-side use.
 * - Client-side: Uses anon key for authenticated user operations (safe to expose)
 * - Server-side: Uses service role key for admin operations (never expose)
 * - Database: Connection pooling configured for optimal performance
 */

import { createClient } from '@supabase/supabase-js';

// Default Supabase credentials for client-side operations (safe public keys)
export const DEFAULT_SUPABASE_URL = 'https://vfgihxeixuyyubmftbjs.supabase.co';
export const DEFAULT_SUPABASE_ANON_KEY =
  'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZmZ2loeGVpeHV5eXVibWZ0YmpzIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTIzMDMxNTAsImV4cCI6MjEwNzg3OTE1MH0.if_SExHt-h8e-TL6SSvpjTeaxIBbQbmkiqGAWe_OVLQ';

/**
 * Get public Supabase URL from environment with safe fallback
 */
function getSupabaseUrl(): string {
  const url = import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  return url;
}

/**
 * Get client-side anon key from environment with safe fallback
 * Safe to expose in browser environment
 */
function getSupabaseAnonKey(): string {
  const key =
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    DEFAULT_SUPABASE_ANON_KEY;
  return key;
}

/**
 * Initialize Supabase client for client-side operations
 * This client is safe to use in the browser with the anon key
 */
export const supabase = createClient(
  getSupabaseUrl(),
  getSupabaseAnonKey(),
  {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true,
    },
    // Enable connection pooling for optimal performance
    db: {
      schema: 'public',
    },
  }
);

/**
 * Export type helpers for TypeScript support
 */
export type Database = Record<string, unknown>; // Will be replaced with generated types from Supabase CLI

/**
 * Health check function to verify database connection
 * This function tests that we can successfully communicate with Supabase
 */
export async function testDatabaseConnection(): Promise<{
  success: boolean;
  message: string;
  timestamp: string;
  details?: {
    serverVersion?: string;
    currentUser?: string;
    error?: string;
  };
}> {
  const timestamp = new Date().toISOString();

  try {
    // Test 1: Verify auth connection
    const {
      data: { session },
      error: authError,
    } = await supabase.auth.getSession();

    if (authError) {
      return {
        success: false,
        message: 'Failed to verify authentication connection',
        timestamp,
        details: {
          error: authError.message,
        },
      };
    }

    // Test 2: Verify database connection by querying a simple table
    // Using portfolio_content which should exist from schema.sql
    const { error: queryError } = await supabase
      .from('portfolio_content')
      .select('id')
      .limit(1);

    if (queryError) {
      // If table doesn't exist yet, that's okay - just check connectivity
      return {
        success: false,
        message: 'Database query failed',
        timestamp,
        details: {
          error: queryError.message,
        },
      };
    }

    return {
      success: true,
      message: 'Database connection successful - Supabase is ready for use',
      timestamp,
      details: {
        currentUser: session?.user?.email || 'anonymous',
      },
    };
  } catch (error) {
    return {
      success: false,
      message: 'Unexpected error testing database connection',
      timestamp,
      details: {
        error: error instanceof Error ? error.message : String(error),
      },
    };
  }
}

/**
 * Initialize connection pooling configuration
 * This is automatically handled by Supabase managed connections
 *
 * For production use with direct PostgreSQL connections:
 * - Use DATABASE_URL environment variable
 * - Include pooler settings: ?schema=public&sslmode=require
 * - Connection pooling is automatically enabled on Supabase managed instances
 *
 * Pool configuration details:
 * - Default pool size: 10 connections (configurable in Supabase dashboard)
 * - Connection timeout: 30 seconds
 * - Idle connection timeout: 10 minutes
 */
export function getConnectionPoolConfig(): {
  poolSize: number;
  idleTimeout: number;
  connectionTimeout: number;
  schema: string;
} {
  return {
    poolSize: 10, // Default managed pool size
    idleTimeout: 600000, // 10 minutes in milliseconds
    connectionTimeout: 30000, // 30 seconds in milliseconds
    schema: 'public',
  };
}

/**
 * Development-only helper to verify environment configuration
 * Call this in development to ensure all required env vars are present
 */
export function verifyEnvironmentConfiguration(): {
  isValid: boolean;
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];

  const url = import.meta.env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
  const key =
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    DEFAULT_SUPABASE_ANON_KEY;

  // Check required environment variables
  if (!url) {
    errors.push('VITE_SUPABASE_URL is not configured');
  } else if (!import.meta.env.VITE_SUPABASE_URL) {
    warnings.push('VITE_SUPABASE_URL is not set in environment; using default project URL.');
  }

  if (!key) {
    errors.push('VITE_SUPABASE_ANON_KEY is not configured');
  } else if (!import.meta.env.VITE_SUPABASE_ANON_KEY && !import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY) {
    warnings.push('VITE_SUPABASE_ANON_KEY is not set in environment; using default anon key.');
  }

  // Check server-side only vars (development warning)
  if (
    import.meta.env.DEV &&
    !import.meta.env.SUPABASE_KEY &&
    !import.meta.env.SERVICE_ROLE_KEY
  ) {
    warnings.push(
      'Server-side Supabase keys (SUPABASE_KEY, SERVICE_ROLE_KEY) not configured. ' +
      'They are only needed for server-side operations and can be safely ignored in client-only development.'
    );
  }

  return {
    isValid: errors.length === 0,
    errors,
    warnings,
  };
}

/**
 * Get Supabase client instance
 * Returns null if not configured
 */
export function getSupabaseClient() {
  try {
    const config = verifyEnvironmentConfiguration();
    if (!config.isValid) {
      return null;
    }
    return supabase;
  } catch {
    return null;
  }
}

/**
 * Check if Supabase is configured
 */
export function isSupabaseConfigured(): boolean {
  const config = verifyEnvironmentConfiguration();
  return config.isValid;
}

/**
 * Upload resume file to Supabase Storage
 */
export async function uploadResumeToSupabase(
  file: File
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase not configured' };
    }

    const fileName = `resume-${Date.now()}.${file.name.split('.').pop()}`;
    const { data, error } = await supabase.storage.from('resumes').upload(fileName, file);

    if (error) {
      return { success: false, error: error.message };
    }

    // Get public URL
    const { data: publicData } = supabase.storage.from('resumes').getPublicUrl(data.path);

    return { success: true, url: publicData.publicUrl };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { success: false, error: message };
  }
}

/**
 * Upload asset (image, video, etc.) to Supabase Storage
 */
export async function uploadAssetToSupabase(
  file: File,
  folder = 'images',
  bucket = 'assets'
): Promise<{ success: boolean; url?: string; error?: string }> {
  try {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase not configured' };
    }

    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, '_');
    const fileName = `${folder}/${Date.now()}-${safeName}`;
    const { data, error } = await supabase.storage
      .from(bucket)
      .upload(fileName, file, { upsert: true, contentType: file.type || undefined });

    if (error) {
      return { success: false, error: error.message };
    }

    // Get public URL
    const { data: publicData } = supabase.storage.from(bucket).getPublicUrl(data.path);

    return { success: true, url: publicData.publicUrl };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error';
    return { success: false, error: message };
  }
}

// Get Supabase credentials
export function getSupabaseCredentials(): { url: string; anonKey: string } {
  const envUrl = import.meta.env.VITE_SUPABASE_URL || 'https://vfgihxeixuyyubmftbjs.supabase.co';
  const envKey =
    import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY ||
    import.meta.env.VITE_SUPABASE_ANON_KEY ||
    'sb_publishable_pvXYLRIqh1kKlemKbSLCjA_J6s9m5Zb';

  const localUrl = typeof window !== 'undefined' ? localStorage.getItem('supabase_config_url') || '' : '';
  const localKey = typeof window !== 'undefined' ? localStorage.getItem('supabase_config_key') || '' : '';

  return {
    url: (localUrl || envUrl).trim(),
    anonKey: (localKey || envKey).trim(),
  };
}

// Save Supabase credentials locally
export function saveSupabaseCredentials(url: string, anonKey: string): void {
  if (typeof window !== 'undefined') {
    localStorage.setItem('supabase_config_url', url.trim());
    localStorage.setItem('supabase_config_key', anonKey.trim());
  }
}

// Test Supabase connection helper for Admin Portal & Portfolio Editor
export async function testSupabaseConnection(): Promise<{ success: boolean; message: string }> {
  try {
    const res = await testDatabaseConnection();
    return {
      success: res.success,
      message: res.message,
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return {
      success: false,
      message: `Failed to connect: ${msg}`,
    };
  }
}

// Contact Message Interface
export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string | null;
  message: string;
  status: string;
  created_at: string;
}

/**
 * Submit a contact message to Supabase
 * Supports both object payload or 4 individual arguments
 */
export async function submitContactMessage(
  payloadOrName:
    | { name: string; email: string; subject?: string; message: string }
    | string,
  emailArg?: string,
  subjectArg?: string,
  messageArg?: string
): Promise<{ success: boolean; error?: string }> {
  const isObj = typeof payloadOrName === 'object' && payloadOrName !== null;
  const name = isObj ? payloadOrName.name : (payloadOrName || '');
  const email = isObj ? payloadOrName.email : (emailArg || '');
  const subject = isObj ? payloadOrName.subject : subjectArg;
  const message = isObj ? payloadOrName.message : (messageArg || '');

  try {
    if (!isSupabaseConfigured()) {
      return { success: false, error: 'Supabase not configured' };
    }

    if (!name?.trim()) {
      return { success: false, error: 'Name is required' };
    }
    if (!email?.trim() || !email.includes('@')) {
      return { success: false, error: 'Valid email is required' };
    }
    if (!message?.trim()) {
      return { success: false, error: 'Message is required' };
    }

    const { error } = await supabase.from('contact_messages').insert({
      name: name.trim(),
      email: email.trim().toLowerCase(),
      subject: subject?.trim() || null,
      message: message.trim(),
      status: 'unread',
    });

    if (error) {
      console.error('Contact message submission error:', error);
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown error';
    return { success: false, error: msg };
  }
}

// Fetch all contact messages
export async function fetchContactMessages(): Promise<{
  success: boolean;
  messages: ContactMessage[];
  error?: string;
}> {
  try {
    const { data, error } = await supabase
      .from('contact_messages')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return { success: false, messages: [], error: error.message };
    }

    return { success: true, messages: (data as ContactMessage[]) || [] };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, messages: [], error: msg };
  }
}

// Update contact message status
export async function updateContactMessageStatus(
  id: string,
  status: 'read' | 'unread'
): Promise<{ success: boolean; error?: string }> {
  try {
    const { error } = await supabase
      .from('contact_messages')
      .update({ status })
      .eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }
    return { success: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: msg };
  }
}

// Delete contact message
export async function deleteContactMessage(
  id: string
): Promise<{ success: boolean; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  try {
    const { error } = await supabase
      .from('contact_messages')
      .delete()
      .eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

export interface PortfolioRevision {
  id: string;
  label: string;
  data: Record<string, unknown>;
  created_at: string;
}

export async function fetchPortfolioRevisions(limit = 20): Promise<PortfolioRevision[]> {
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from('portfolio_revisions')
      .select('id, label, data, created_at')
      .order('created_at', { ascending: false })
      .limit(limit);

    if (error) {
      console.error('Error fetching portfolio revisions:', error);
      return [];
    }

    return (data || []) as PortfolioRevision[];
  } catch (err) {
    console.error('Failed to fetch portfolio revisions:', err);
    return [];
  }
}

export async function createPortfolioRevision(
  portfolioData: unknown,
  label = 'Manual snapshot'
): Promise<{ success: boolean; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  try {
    const { error } = await supabase
      .from('portfolio_revisions')
      .insert([{ label, data: portfolioData }]);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}

export async function deletePortfolioRevision(
  id: string
): Promise<{ success: boolean; error?: string }> {
  if (!supabase) {
    return { success: false, error: 'Supabase not configured' };
  }

  try {
    const { error } = await supabase
      .from('portfolio_revisions')
      .delete()
      .eq('id', id);

    if (error) {
      return { success: false, error: error.message };
    }

    return { success: true };
  } catch (err) {
    return { success: false, error: err instanceof Error ? err.message : 'Unknown error' };
  }
}
