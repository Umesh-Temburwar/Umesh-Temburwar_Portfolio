import React, { useState } from 'react';
import { Lock, Loader2, ArrowLeft } from 'lucide-react';
import { Link } from 'react-router-dom';
import { loginAdmin } from '@/lib/adminApi';
import { inputCls } from '@/lib/adminApi';

interface AdminLoginCardProps {
  csrfToken: string | null;
  onAuthenticated: (user: string, nextCsrf: string | null) => void;
}

export function AdminLoginCard({ csrfToken, onAuthenticated }: AdminLoginCardProps) {
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!username.trim() || !password) {
      setError('Enter both username and password.');
      return;
    }

    setSubmitting(true);
    setError(null);
    const result = await loginAdmin(username.trim(), password, csrfToken);
    setSubmitting(false);

    if (!result.success) {
      setError(result.error || 'Authentication failed');
      return;
    }

    setPassword('');
    onAuthenticated(result.user || username.trim(), result.csrfToken ?? csrfToken);
  };

  return (
    <div className="min-h-screen bg-[#0A0A0B] text-white flex items-center justify-center p-4">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#111114] p-6 sm:p-8 shadow-2xl space-y-6">
        <div className="flex items-center justify-between">
          <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-[#FF7A1A]/30 bg-[#FF7A1A]/10 text-[#FF7A1A]">
            <Lock className="h-5 w-5" />
          </div>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Back to Portfolio
          </Link>
        </div>

        <div>
          <h1 className="text-xl font-semibold tracking-tight text-white">Portfolio Admin CMS</h1>
          <p className="mt-1 text-xs text-zinc-400">
            Sign in with your administrator credentials configured in Vercel or{' '}
            <code className="text-zinc-300">.env.local</code>.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="admin-username" className="text-xs font-medium text-zinc-300">
              Username
            </label>
            <input
              id="admin-username"
              type="text"
              autoComplete="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className={inputCls}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="admin-password" className="text-xs font-medium text-zinc-300">
              Password
            </label>
            <input
              id="admin-password"
              type="password"
              autoComplete="current-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter admin password"
              className={inputCls}
              required
            />
          </div>

          {error && (
            <div className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#FF7A1A] px-4 py-2.5 text-sm font-semibold text-black hover:bg-[#ff8c38] disabled:opacity-60 transition-colors"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitting ? 'Verifying session...' : 'Unlock CMS'}
          </button>
        </form>
      </div>
    </div>
  );
}
