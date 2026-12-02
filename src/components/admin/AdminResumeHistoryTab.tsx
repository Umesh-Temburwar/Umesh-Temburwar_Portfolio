import React, { useCallback, useEffect, useState } from 'react';
import {
  Download,
  ExternalLink,
  FileText,
  History,
  Loader2,
  RotateCcw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  fetchPortfolioRevisionsServer,
  getResumeStatus,
  revertDynamicResume,
  uploadResumeViaBlob,
  type ApiResumeStatus,
  type PortfolioData,
} from '@/lib/adminApi';
import {
  createPortfolioRevision,
  deletePortfolioRevision,
  fetchPortfolioRevisions,
  type PortfolioRevision,
} from '@/lib/supabase';
import { AdminCard } from './AdminPrimitives';

interface Props {
  draft: PortfolioData;
  csrfToken: string | null;
  onReplaceDraft: (next: PortfolioData) => void;
  onUploadResumeFallback: (file: File) => Promise<string | null>;
}

export function AdminResumeHistoryTab({
  draft,
  csrfToken,
  onReplaceDraft,
  onUploadResumeFallback,
}: Props) {
  const [resumeStatus, setResumeStatus] = useState<ApiResumeStatus | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadPct, setUploadPct] = useState<number>(0);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [revisions, setRevisions] = useState<PortfolioRevision[]>([]);
  const [loadingRevisions, setLoadingRevisions] = useState(true);
  const [snapshotLabel, setSnapshotLabel] = useState('');

  const loadResume = useCallback(async () => {
    const res = await getResumeStatus();
    setResumeStatus(res);
  }, []);

  const loadRevisions = useCallback(async () => {
    setLoadingRevisions(true);
    const serverRes = await fetchPortfolioRevisionsServer();
    if (!serverRes.fallbackToClient && !serverRes.error) {
      setRevisions(serverRes.revisions);
      setLoadingRevisions(false);
      return;
    }
    const clientRevs = await fetchPortfolioRevisions();
    setRevisions(clientRevs);
    setLoadingRevisions(false);
  }, []);

  useEffect(() => {
    let active = true;
    getResumeStatus().then((res) => {
      if (active) setResumeStatus(res);
    });
    fetchPortfolioRevisionsServer().then(async (serverRes) => {
      if (!active) return;
      if (!serverRes.fallbackToClient && !serverRes.error) {
        setRevisions(serverRes.revisions);
        setLoadingRevisions(false);
        return;
      }
      const clientRevs = await fetchPortfolioRevisions();
      if (!active) return;
      setRevisions(clientRevs);
      setLoadingRevisions(false);
    });
    return () => {
      active = false;
    };
  }, []);

  const handleResumeUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf')) {
      setStatusMsg('Please select a .pdf file.');
      return;
    }

    setUploading(true);
    setUploadPct(0);
    setStatusMsg('Uploading resume PDF...');

    const blobRes = await uploadResumeViaBlob(file, csrfToken, (pct) => setUploadPct(pct));
    if (blobRes.success && blobRes.url) {
      setStatusMsg(`Active resume updated via Vercel Blob: ${blobRes.filename}`);
      await loadResume();
      setUploading(false);
      return;
    }

    if (blobRes.fallbackToSupabase) {
      const supaUrl = await onUploadResumeFallback(file);
      if (supaUrl) {
        onReplaceDraft({
          ...draft,
          resume: {
            ...draft.resume,
            pdfUrl: supaUrl,
            exists: true,
          },
        });
        setStatusMsg(`Uploaded to Supabase storage fallback (${file.name}).`);
      } else {
        setStatusMsg(blobRes.error || 'Resume upload failed.');
      }
    } else {
      setStatusMsg(blobRes.error || 'Resume finalize failed.');
    }
    setUploading(false);
  };

  const handleRevertStatic = async () => {
    setStatusMsg('Reverting to static fallback PDF...');
    const res = await revertDynamicResume(csrfToken);
    if (res.success) {
      setStatusMsg('Reverted to static bundled resume.');
      await loadResume();
    } else {
      setStatusMsg(res.error || 'Failed to revert resume');
    }
  };

  const handleExportJson = () => {
    const blob = new Blob([JSON.stringify(draft, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportJson = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as PortfolioData;
      if (!parsed || typeof parsed !== 'object' || !parsed.hero || !parsed.projects) {
        setStatusMsg('Invalid portfolio JSON backup file.');
        return;
      }
      onReplaceDraft(parsed);
      setStatusMsg('Imported JSON into draft. Click "Save & Publish" to persist.');
    } catch {
      setStatusMsg('Could not parse JSON file.');
    }
  };

  const handleCreateSnapshot = async () => {
    const label = snapshotLabel.trim() || `Manual snapshot (${new Date().toLocaleTimeString()})`;
    const res = await createPortfolioRevision(draft, label);
    if (res.success) {
      setSnapshotLabel('');
      setStatusMsg(`Saved revision "${label}"`);
      await loadRevisions();
    } else {
      setStatusMsg(res.error || 'Could not save revision (check portfolio_revisions table)');
    }
  };

  const isDynamicResume = Boolean(resumeStatus && !resumeStatus.isFallback);
  const activeResumeUrl = resumeStatus?.url || '/Umesh-Temburwar-OCT.pdf';

  return (
    <div className="space-y-6">
      <AdminCard
        title="Resume / CV Manager"
        description="Upload a new PDF resume via Vercel Blob (with Supabase fallback), preview it live, or revert to static fallback."
      >
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-white/10 bg-[#0A0A0B] p-4">
          <div className="flex items-start gap-3">
            <div className="rounded-lg border border-[#FF7A1A]/30 bg-[#FF7A1A]/10 p-2.5 text-[#FF7A1A]">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-white">
                {resumeStatus?.filename || 'Bundled Static Resume (/Umesh-Temburwar-OCT.pdf)'}
              </p>
              <p className="text-xs text-zinc-400">
                Source: {isDynamicResume ? 'Dynamic Cloud Blob' : 'Static Public File'}
                {resumeStatus?.uploadedAt
                  ? ` · Updated ${new Date(resumeStatus.uploadedAt).toLocaleString()}`
                  : ''}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <a
              href={activeResumeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 px-3 py-2 text-xs font-medium text-zinc-200 hover:bg-white/5"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              Open PDF
            </a>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-[#FF7A1A] px-3 py-2 text-xs font-semibold text-black hover:bg-[#ff8c38]">
              {uploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Upload className="h-3.5 w-3.5" />
              )}
              <span>{uploading ? `Uploading ${uploadPct}%` : 'Upload New PDF'}</span>
              <input
                type="file"
                accept="application/pdf"
                onChange={handleResumeUpload}
                className="hidden"
                disabled={uploading}
              />
            </label>
            {isDynamicResume && (
              <button
                type="button"
                onClick={handleRevertStatic}
                className="inline-flex items-center gap-1.5 rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs font-medium text-red-300 hover:bg-red-500/20"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Revert to Static
              </button>
            )}
          </div>
        </div>

        {statusMsg && (
          <div className="rounded-lg border border-white/10 bg-[#0A0A0B] px-3 py-2 text-xs text-zinc-300">
            {statusMsg}
          </div>
        )}

        <div className="overflow-hidden rounded-xl border border-white/10 bg-[#0A0A0B] h-[420px]">
          <iframe
            title="Active Resume PDF Preview"
            src={activeResumeUrl}
            className="h-full w-full"
          />
        </div>
      </AdminCard>

      <AdminCard
        title="JSON Backup & Cloud Version History"
        description="Export/import full portfolio JSON or restore a previous Supabase snapshot."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
            >
              <Download className="h-3.5 w-3.5" />
              Export JSON
            </button>
            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10">
              <Upload className="h-3.5 w-3.5" />
              Import JSON
              <input type="file" accept="application/json" onChange={handleImportJson} className="hidden" />
            </label>
          </div>
        }
      >
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={snapshotLabel}
            onChange={(e) => setSnapshotLabel(e.target.value)}
            placeholder="Optional revision label (e.g. Before adding AI project)..."
            className="flex-1 min-w-[220px] rounded-lg border border-white/10 bg-[#0A0A0B] px-3 py-2 text-xs text-white placeholder:text-zinc-500 focus:border-[#FF7A1A] focus:outline-none"
          />
          <button
            type="button"
            onClick={() => void handleCreateSnapshot()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF7A1A]/40 bg-[#FF7A1A]/10 px-3 py-2 text-xs font-medium text-[#FF7A1A] hover:bg-[#FF7A1A]/20"
          >
            <History className="h-3.5 w-3.5" />
            Save Snapshot
          </button>
        </div>

        {loadingRevisions ? (
          <p className="text-xs text-zinc-400 py-4">Loading version history...</p>
        ) : revisions.length === 0 ? (
          <p className="text-xs text-zinc-500 py-4">
            No saved snapshots yet. Publish changes or click "Save Snapshot" after running{' '}
            <code className="text-zinc-300">supabase/admin_cms_migrations.sql</code>.
          </p>
        ) : (
          <div className="space-y-2">
            {revisions.map((rev) => (
              <div
                key={rev.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/10 bg-[#0A0A0B] px-3.5 py-2.5"
              >
                <div>
                  <p className="text-xs font-medium text-white">{rev.label}</p>
                  <p className="text-[11px] text-zinc-500">
                    {new Date(rev.created_at).toLocaleString()}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onReplaceDraft(rev.data as unknown as PortfolioData);
                      setStatusMsg(
                        `Loaded snapshot "${rev.label}" into draft. Click "Save & Publish" to go live.`
                      );
                    }}
                    className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-zinc-200 hover:bg-white/10"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Restore Draft
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await deletePortfolioRevision(rev.id);
                      await loadRevisions();
                    }}
                    className="rounded-md border border-white/10 p-1.5 text-zinc-500 hover:text-red-400"
                    title="Delete snapshot"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminCard>
    </div>
  );
}
