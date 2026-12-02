import React, { useState } from 'react';
import {
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { inputCls } from '@/lib/adminApi';

export function AdminCard({
  title,
  description,
  actions,
  children,
}: {
  title: string;
  description?: string;
  actions?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-xl border border-white/10 bg-[#111114] p-4 sm:p-5 space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-white/10 pb-3">
        <div>
          <h3 className="text-sm font-semibold uppercase tracking-wider text-white">{title}</h3>
          {description && <p className="mt-0.5 text-xs text-zinc-400">{description}</p>}
        </div>
        {actions && <div className="flex items-center gap-2">{actions}</div>}
      </div>
      {children}
    </section>
  );
}

export function Field({
  label,
  hint,
  className = '',
  children,
}: {
  label: string;
  hint?: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <label className={`block space-y-1.5 ${className}`}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-300">{label}</span>
        {hint && <span className="text-[11px] text-zinc-500">{hint}</span>}
      </div>
      {children}
    </label>
  );
}

export function ChipListEditor({
  label,
  items,
  placeholder = 'Add item and press Enter...',
  onChange,
  reorderable = true,
}: {
  label: string;
  items: string[];
  placeholder?: string;
  onChange: (next: string[]) => void;
  reorderable?: boolean;
}) {
  const [draft, setDraft] = useState('');

  const handleAdd = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    if (items.includes(trimmed)) {
      setDraft('');
      return;
    }
    onChange([...items, trimmed]);
    setDraft('');
  };

  const handleMove = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= items.length) return;
    const copy = [...items];
    [copy[idx], copy[target]] = [copy[target], copy[idx]];
    onChange(copy);
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-300">{label}</span>
        <span className="text-[11px] text-zinc-500">{items.length} items</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((item, idx) => (
          <span
            key={`${item}-${idx}`}
            className="inline-flex items-center gap-1 rounded-md border border-white/10 bg-[#0A0A0B] px-2.5 py-1 text-xs text-zinc-200"
          >
            <span>{item}</span>
            {reorderable && items.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => handleMove(idx, -1)}
                  disabled={idx === 0}
                  title="Move left"
                  className="text-zinc-500 hover:text-white disabled:opacity-25"
                >
                  <ChevronUp className="h-3 w-3 -rotate-90" />
                </button>
                <button
                  type="button"
                  onClick={() => handleMove(idx, 1)}
                  disabled={idx === items.length - 1}
                  title="Move right"
                  className="text-zinc-500 hover:text-white disabled:opacity-25"
                >
                  <ChevronDown className="h-3 w-3 -rotate-90" />
                </button>
              </>
            )}
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
              title={`Remove ${item}`}
              className="ml-0.5 text-zinc-500 hover:text-red-400"
            >
              <X className="h-3 w-3" />
            </button>
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          className={inputCls}
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-white/10 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>
    </div>
  );
}

export function BulletListEditor({
  label,
  items,
  placeholder = 'Add bullet point...',
  onChange,
}: {
  label: string;
  items: string[];
  placeholder?: string;
  onChange: (next: string[]) => void;
}) {
  const [draft, setDraft] = useState('');

  const handleAdd = () => {
    const trimmed = draft.trim();
    if (!trimmed) return;
    onChange([...items, trimmed]);
    setDraft('');
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-medium text-zinc-300">{label}</span>
        <span className="text-[11px] text-zinc-500">{items.length}</span>
      </div>
      <div className="space-y-1.5">
        {items.map((item, idx) => (
          <div key={idx} className="flex items-center gap-2">
            <input
              type="text"
              value={item}
              onChange={(e) => {
                const next = [...items];
                next[idx] = e.target.value;
                onChange(next);
              }}
              className={inputCls}
            />
            <button
              type="button"
              onClick={() => onChange(items.filter((_, i) => i !== idx))}
              title="Delete row"
              className="rounded-lg border border-white/10 p-2 text-zinc-400 hover:border-red-500/40 hover:text-red-400"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
      <div className="flex gap-2">
        <input
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder={placeholder}
          className={inputCls}
        />
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-xs font-medium text-white hover:bg-white/10"
        >
          <Plus className="h-3.5 w-3.5" />
          Add
        </button>
      </div>
    </div>
  );
}

export function ItemControls({
  visible = true,
  onToggleVisible,
  onMoveUp,
  onMoveDown,
  onDelete,
  disableUp,
  disableDown,
}: {
  visible?: boolean;
  onToggleVisible?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onDelete?: () => void;
  disableUp?: boolean;
  disableDown?: boolean;
}) {
  return (
    <div className="flex items-center gap-1">
      {onToggleVisible && (
        <button
          type="button"
          onClick={onToggleVisible}
          title={visible ? 'Visible on site (click to hide)' : 'Hidden on site (click to show)'}
          className={`rounded-md border px-2 py-1 text-[11px] font-medium inline-flex items-center gap-1 transition-colors ${
            visible
              ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
              : 'border-zinc-700 bg-zinc-900 text-zinc-400'
          }`}
        >
          {visible ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
          {visible ? 'Visible' : 'Hidden'}
        </button>
      )}
      {onMoveUp && (
        <button
          type="button"
          onClick={onMoveUp}
          disabled={disableUp}
          title="Move up"
          className="rounded-md border border-white/10 p-1.5 text-zinc-400 hover:text-white disabled:opacity-25"
        >
          <ChevronUp className="h-3.5 w-3.5" />
        </button>
      )}
      {onMoveDown && (
        <button
          type="button"
          onClick={onMoveDown}
          disabled={disableDown}
          title="Move down"
          className="rounded-md border border-white/10 p-1.5 text-zinc-400 hover:text-white disabled:opacity-25"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
      )}
      {onDelete && (
        <button
          type="button"
          onClick={onDelete}
          title="Delete item"
          className="rounded-md border border-white/10 p-1.5 text-zinc-400 hover:border-red-500/40 hover:text-red-400"
        >
          <Trash2 className="h-3.5 w-3.5" />
        </button>
      )}
    </div>
  );
}

export function AssetUploadField({
  label,
  value,
  accept = 'image/*',
  buttonLabel = 'Upload to Assets',
  onChange,
  onUpload,
  previewType = 'image',
}: {
  label: string;
  value: string;
  accept?: string;
  buttonLabel?: string;
  onChange: (url: string) => void;
  onUpload: (file: File) => Promise<string | null>;
  previewType?: 'image' | 'none';
}) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const handleFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    setErr(null);
    try {
      const url = await onUpload(file);
      if (url) {
        onChange(url);
      } else {
        setErr('Upload failed — verify Supabase assets bucket policies');
      }
    } catch (error) {
      setErr(error instanceof Error ? error.message : 'Upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-zinc-300">{label}</span>
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#FF7A1A]/40 bg-[#FF7A1A]/10 px-2.5 py-1 text-[11px] font-medium text-[#FF7A1A] hover:bg-[#FF7A1A]/20 transition-colors">
          {uploading ? (
            <Loader2 className="h-3 w-3 animate-spin" />
          ) : (
            <Upload className="h-3 w-3" />
          )}
          <span>{uploading ? 'Uploading...' : buttonLabel}</span>
          <input type="file" accept={accept} onChange={handleFile} className="hidden" disabled={uploading} />
        </label>
      </div>
      <div className="flex items-center gap-3">
        {previewType === 'image' && value && (
          <img
            src={value}
            alt={label}
            className="h-11 w-11 shrink-0 rounded-lg border border-white/10 bg-[#0A0A0B] object-cover"
          />
        )}
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder="https://... or /assets/..."
          className={inputCls}
        />
      </div>
      {err && <p className="text-xs text-red-400">{err}</p>}
    </div>
  );
}
