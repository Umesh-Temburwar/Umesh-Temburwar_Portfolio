import React, { useState } from 'react';
import {
  BookOpen,
  ChevronDown,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Film,
  Images,
  Loader2,
  Monitor,
  Plus,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import type { ProjectItem } from '@/data/portfolio';
import { inputCls, moveArrayItem, textareaCls, type PortfolioData } from '@/lib/adminApi';
import {
  AdminCard,
  AssetUploadField,
  BulletListEditor,
  ChipListEditor,
  Field,
  ItemControls,
} from './AdminPrimitives';

interface Props {
  draft: PortfolioData;
  onChange: (next: PortfolioData) => void;
  onUploadAsset: (file: File, folder: string) => Promise<string | null>;
}

type ProjectVideoItem = NonNullable<ProjectItem['videos']>[number];
type ProjectDocs = NonNullable<ProjectItem['documentation']>;

const monoSectionHeaderCls =
  'flex items-center justify-between gap-2 border-b border-white/10 pb-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#FF6A00]';
const monoInputCls = `${inputCls} bg-[#0a0a0a] focus:border-[#FF6A00] focus:ring-[#FF6A00]/40`;
const monoTextareaCls = `${textareaCls} bg-[#0a0a0a] focus:border-[#FF6A00] focus:ring-[#FF6A00]/40`;

function detectVideoSourceLabel(url?: string): string | null {
  const trimmed = (url || '').trim();
  if (!trimmed) return null;
  if (/youtu\.be|youtube\.com/i.test(trimmed)) return 'YouTube';
  if (/vimeo\.com/i.test(trimmed)) return 'Vimeo';
  if (/loom\.com/i.test(trimmed)) return 'Loom';
  if (/\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(trimmed) || trimmed.startsWith('/')) {
    return 'Direct Video';
  }
  return 'External Video';
}

function createBlankProject(): ProjectItem {
  return {
    id: `project-${Date.now()}`,
    title: 'New Project',
    subtitle: 'Full-Stack Web Application',
    category: 'Full-Stack',
    status: 'Completed',
    shortDescription: 'Concise summary displayed on project cards.',
    description: 'Detailed overview of the project goals and implementation.',
    problem: '',
    solution: '',
    features: [],
    tech: ['TypeScript', 'React'],
    githubUrl: '',
    liveUrl: '',
    coverImage: '',
    screenshots: [],
    videoUrl: '',
    videos: [],
    documentation: {
      overview: '',
      setupSteps: [],
      apiOrModules: [],
      deployment: '',
      docsUrl: '',
    },
    architecture: '',
    challenges: '',
    featured: false,
    visible: true,
  };
}

function ScreenshotsGalleryEditor({
  screenshots,
  onChange,
  onUploadAsset,
}: {
  screenshots: string[];
  onChange: (next: string[]) => void;
  onUploadAsset: (file: File, folder: string) => Promise<string | null>;
}) {
  const [urlDraft, setUrlDraft] = useState('');
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const handleAddUrl = () => {
    const trimmed = urlDraft.trim();
    if (!trimmed) return;
    onChange([...screenshots, trimmed]);
    setUrlDraft('');
  };

  const handleMultiUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (files.length === 0) return;

    setUploading(true);
    setUploadError(null);
    const uploadedUrls: string[] = [];

    try {
      for (const file of files) {
        const url = await onUploadAsset(file, 'projects/screenshots');
        if (url) {
          uploadedUrls.push(url);
        } else {
          setUploadError('One or more screenshots failed to upload to portfolio-assets.');
        }
      }
      if (uploadedUrls.length > 0) {
        onChange([...screenshots, ...uploadedUrls]);
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Screenshot upload failed');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-3 rounded-lg border border-white/10 bg-[#0a0a0a] p-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Images className="h-3.5 w-3.5 text-[#FF6A00]" />
          <span className="font-mono text-xs uppercase tracking-wider text-zinc-200">
            Screenshots Gallery ({screenshots.length})
          </span>
        </div>

        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#FF6A00]/45 bg-[#FF6A00]/10 px-2.5 py-1 font-mono text-[11px] font-medium text-[#FF6A00] hover:bg-[#FF6A00]/20 transition-colors">
          {uploading ? <Loader2 className="h-3 w-3 animate-spin" /> : <Upload className="h-3 w-3" />}
          <span>{uploading ? 'Uploading...' : 'Upload Multiple Images'}</span>
          <input
            type="file"
            accept="image/*"
            multiple
            onChange={handleMultiUpload}
            className="hidden"
            disabled={uploading}
          />
        </label>
      </div>

      {screenshots.length > 0 ? (
        <div className="space-y-2">
          {screenshots.map((shot, sIdx) => (
            <div
              key={`${shot}-${sIdx}`}
              className="flex flex-col sm:flex-row sm:items-center gap-2.5 rounded-lg border border-white/10 bg-[#111114] p-2.5"
            >
              <div className="h-14 w-24 shrink-0 overflow-hidden rounded border border-white/10 bg-[#0a0a0a] flex items-center justify-center">
                {shot ? (
                  <img
                    src={shot}
                    alt={`Screenshot ${sIdx + 1}`}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <span className="font-mono text-[10px] text-zinc-600">EMPTY</span>
                )}
              </div>

              <input
                type="text"
                value={shot}
                onChange={(e) => {
                  const next = [...screenshots];
                  next[sIdx] = e.target.value;
                  onChange(next);
                }}
                placeholder="https://... or /screens/..."
                className={monoInputCls}
              />

              <div className="flex items-center gap-1 shrink-0 self-end sm:self-center">
                <button
                  type="button"
                  onClick={() => onChange(moveArrayItem(screenshots, sIdx, -1))}
                  disabled={sIdx === 0}
                  title="Move up"
                  className="rounded-md border border-white/10 p-1.5 text-zinc-400 hover:text-white disabled:opacity-25"
                >
                  <ChevronUp className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(moveArrayItem(screenshots, sIdx, 1))}
                  disabled={sIdx === screenshots.length - 1}
                  title="Move down"
                  className="rounded-md border border-white/10 p-1.5 text-zinc-400 hover:text-white disabled:opacity-25"
                >
                  <ChevronDown className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => onChange(screenshots.filter((_, i) => i !== sIdx))}
                  title="Remove screenshot"
                  className="rounded-md border border-white/10 p-1.5 text-zinc-400 hover:border-red-500/40 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <p className="font-mono text-[11px] text-zinc-500">
          No gallery screenshots added yet. Paste a URL below or upload images to Supabase portfolio-assets.
        </p>
      )}

      <div className="flex gap-2">
        <input
          type="text"
          value={urlDraft}
          onChange={(e) => setUrlDraft(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAddUrl();
            }
          }}
          placeholder="Paste screenshot URL (https://... or /screens/...)"
          className={monoInputCls}
        />
        <button
          type="button"
          onClick={handleAddUrl}
          className="inline-flex shrink-0 items-center gap-1 rounded-lg border border-[#FF6A00]/40 bg-[#FF6A00]/10 px-3 py-2 font-mono text-xs font-medium text-[#FF6A00] hover:bg-[#FF6A00]/20 transition-colors"
        >
          <Plus className="h-3.5 w-3.5" />
          Add URL
        </button>
      </div>

      {uploadError && <p className="font-mono text-xs text-red-400">{uploadError}</p>}
    </div>
  );
}

function ProjectVideosEditor({
  videoUrl,
  videos,
  onChangePrimary,
  onChangeVideos,
  onUploadAsset,
}: {
  videoUrl: string;
  videos: ProjectVideoItem[];
  onChangePrimary: (url: string) => void;
  onChangeVideos: (next: ProjectVideoItem[]) => void;
  onUploadAsset: (file: File, folder: string) => Promise<string | null>;
}) {
  const [uploadingPrimary, setUploadingPrimary] = useState(false);
  const [uploadingRowIdx, setUploadingRowIdx] = useState<number | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const primaryType = detectVideoSourceLabel(videoUrl);

  const handlePrimaryVideoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingPrimary(true);
    setUploadError(null);
    try {
      const url = await onUploadAsset(file, 'projects/videos');
      if (url) {
        onChangePrimary(url);
      } else {
        setUploadError('Video upload failed — verify Supabase portfolio-assets bucket policies/limits.');
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Video upload failed');
    } finally {
      setUploadingPrimary(false);
    }
  };

  const handleRowVideoUpload = async (rowIdx: number, e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    setUploadingRowIdx(rowIdx);
    setUploadError(null);
    try {
      const url = await onUploadAsset(file, 'projects/videos');
      if (url) {
        const next = [...videos];
        next[rowIdx] = { ...next[rowIdx], url };
        onChangeVideos(next);
      } else {
        setUploadError('Video upload failed — verify Supabase portfolio-assets bucket policies/limits.');
      }
    } catch (err) {
      setUploadError(err instanceof Error ? err.message : 'Video upload failed');
    } finally {
      setUploadingRowIdx(null);
    }
  };

  const updateVideoRow = (idx: number, patch: Partial<ProjectVideoItem>) => {
    const next = [...videos];
    next[idx] = { ...next[idx], ...patch };
    onChangeVideos(next);
  };

  return (
    <div className="space-y-4 rounded-xl border border-white/10 bg-[#0a0a0a] p-4">
      <div className={monoSectionHeaderCls}>
        <span className="inline-flex items-center gap-2">
          <Film className="h-3.5 w-3.5" />
          03 / Project Videos &amp; Walkthroughs
        </span>
        {primaryType && (
          <span className="rounded border border-[#FF6A00]/40 bg-[#FF6A00]/10 px-2 py-0.5 text-[10px]">
            {primaryType}
          </span>
        )}
      </div>

      {/* Primary videoUrl */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-zinc-300">
            Primary Demo Video URL (YouTube, Vimeo, Loom, or MP4/WebM)
          </span>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-[#FF6A00]/45 bg-[#FF6A00]/10 px-2.5 py-1 font-mono text-[11px] font-medium text-[#FF6A00] hover:bg-[#FF6A00]/20 transition-colors">
            {uploadingPrimary ? (
              <Loader2 className="h-3 w-3 animate-spin" />
            ) : (
              <Upload className="h-3 w-3" />
            )}
            <span>{uploadingPrimary ? 'Uploading Video...' : 'Upload MP4 / WebM'}</span>
            <input
              type="file"
              accept="video/mp4,video/webm,video/*"
              onChange={handlePrimaryVideoUpload}
              className="hidden"
              disabled={uploadingPrimary}
            />
          </label>
        </div>
        <input
          type="url"
          value={videoUrl}
          onChange={(e) => onChangePrimary(e.target.value)}
          placeholder="https://youtube.com/watch?v=... or https://.../demo.mp4"
          className={monoInputCls}
        />
      </div>

      {/* Repeatable Additional Videos List */}
      <div className="space-y-2.5 pt-2 border-t border-white/10">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono text-xs text-zinc-300">
            Additional Walkthrough Videos ({videos.length})
          </span>
          <button
            type="button"
            onClick={() => onChangeVideos([...videos, { title: '', url: '', duration: '' }])}
            className="inline-flex items-center gap-1 rounded-md border border-[#FF6A00]/45 bg-[#FF6A00]/10 px-2.5 py-1 font-mono text-[11px] font-medium text-[#FF6A00] hover:bg-[#FF6A00]/20 transition-colors"
          >
            <Plus className="h-3 w-3" />
            Add Video
          </button>
        </div>

        {videos.map((vid, vIdx) => (
          <div
            key={vIdx}
            className="rounded-lg border border-white/10 bg-[#111114] p-3 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="font-mono text-[10px] uppercase tracking-widest text-zinc-400">
                Video #{vIdx + 1}
              </span>
              <div className="flex items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1 rounded border border-white/15 bg-white/5 px-2 py-1 font-mono text-[10px] text-zinc-300 hover:border-[#FF6A00]/50 hover:text-[#FF6A00]">
                  {uploadingRowIdx === vIdx ? (
                    <Loader2 className="h-3 w-3 animate-spin" />
                  ) : (
                    <Upload className="h-3 w-3" />
                  )}
                  <span>{uploadingRowIdx === vIdx ? 'Uploading...' : 'Upload Video'}</span>
                  <input
                    type="file"
                    accept="video/mp4,video/webm,video/*"
                    onChange={(e) => handleRowVideoUpload(vIdx, e)}
                    className="hidden"
                    disabled={uploadingRowIdx !== null}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => onChangeVideos(videos.filter((_, i) => i !== vIdx))}
                  title="Remove video"
                  className="rounded border border-white/10 p-1 text-zinc-400 hover:border-red-500/40 hover:text-red-400"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
              <div className="md:col-span-4">
                <input
                  type="text"
                  value={vid.title}
                  onChange={(e) => updateVideoRow(vIdx, { title: e.target.value })}
                  placeholder="Video title (e.g. Admin Billing Demo)"
                  className={monoInputCls}
                />
              </div>
              <div className="md:col-span-6">
                <input
                  type="url"
                  value={vid.url}
                  onChange={(e) => updateVideoRow(vIdx, { url: e.target.value })}
                  placeholder="YouTube, Vimeo, Loom, or .mp4 URL"
                  className={monoInputCls}
                />
              </div>
              <div className="md:col-span-2">
                <input
                  type="text"
                  value={vid.duration || ''}
                  onChange={(e) => updateVideoRow(vIdx, { duration: e.target.value })}
                  placeholder="02:30"
                  className={monoInputCls}
                />
              </div>
            </div>
          </div>
        ))}
      </div>

      {uploadError && <p className="font-mono text-xs text-red-400">{uploadError}</p>}
    </div>
  );
}

export function AdminProjectsTab({ draft, onChange, onUploadAsset }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(draft.projects[0]?.id ?? null);

  const setProjects = (projects: ProjectItem[]) => onChange({ ...draft, projects });

  const updateProject = (idx: number, patch: Partial<ProjectItem>) => {
    const next = [...draft.projects];
    next[idx] = { ...next[idx], ...patch };
    setProjects(next);
  };

  const updateProjectDocs = (idx: number, patch: Partial<ProjectDocs>) => {
    const current = draft.projects[idx]?.documentation || {};
    updateProject(idx, {
      documentation: {
        ...current,
        ...patch,
      },
    });
  };

  const handleAdd = () => {
    const blank = createBlankProject();
    setProjects([blank, ...draft.projects]);
    setExpandedId(blank.id);
  };

  const galleryConfig = draft.projectsGallery ?? {
    effect: 'coverflow' as const,
    reflection: true,
    rotate: 44,
    depth: 0.6,
  };

  const updateGallery = (patch: Partial<typeof galleryConfig>) =>
    onChange({
      ...draft,
      projectsGallery: { ...galleryConfig, ...patch },
    });

  return (
    <AdminCard
      title={`03 / Projects (${draft.projects.length})`}
      description="Switch homepage gallery effect, manage MacBook showcase, cover & screenshot galleries, videos, and technical documentation for /projects/:id."
      actions={
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF6A00] px-3 py-1.5 font-mono text-xs font-semibold text-black hover:bg-[#ff7f24]"
        >
          <Plus className="h-3.5 w-3.5" />
          New Project
        </button>
      }
    >
      {/* Project Gallery Effect Controls */}
      <div className="mb-5 rounded-xl border border-white/10 bg-[#0A0A0B] p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <div className="text-xs font-semibold uppercase tracking-wider text-[#FF7A1A]">
              Project Gallery Effect
            </div>
            <p className="text-xs text-zinc-400">
              Choose how projects are presented below the MacBook showcase on the Home page.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-white/10 bg-[#141418] p-1 gap-1">
            {(
              [
                { id: 'coverflow', label: '3D Coverflow' },
                { id: 'flat', label: 'Flat Carousel' },
                { id: 'grid', label: 'Classic Grid' },
              ] as const
            ).map((opt) => {
              const active = galleryConfig.effect === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => updateGallery({ effect: opt.id })}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors ${
                    active
                      ? 'bg-[#FF7A1A] text-black font-semibold'
                      : 'text-zinc-300 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              );
            })}
          </div>
        </div>

        {galleryConfig.effect === 'coverflow' ? (
          <div className="flex flex-wrap items-center gap-5 pt-2 border-t border-white/10 text-xs text-zinc-300">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={galleryConfig.reflection}
                onChange={(e) => updateGallery({ reflection: e.target.checked })}
                className="accent-[#FF7A1A]"
              />
              <span>Desktop center reflection</span>
            </label>

            <label className="inline-flex items-center gap-2">
              <span className="text-zinc-400">3D Tilt ({galleryConfig.rotate}°):</span>
              <input
                type="range"
                min={20}
                max={60}
                step={2}
                value={galleryConfig.rotate}
                onChange={(e) => updateGallery({ rotate: Number(e.target.value) })}
                className="accent-[#FF7A1A] w-28"
              />
            </label>
          </div>
        ) : null}
      </div>

      <div className="space-y-3">
        {draft.projects.map((project, idx) => {
          const isOpen = expandedId === project.id;
          const docs = project.documentation || {};
          const detailPath = project.id.trim()
            ? `/projects/${encodeURIComponent(project.id.trim())}`
            : null;

          return (
            <div
              key={project.id}
              className="rounded-xl border border-white/10 bg-[#0a0a0a] overflow-hidden"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#141418]">
                <button
                  type="button"
                  onClick={() => setExpandedId(isOpen ? null : project.id)}
                  className="flex items-center gap-2 text-left min-w-0 flex-1"
                >
                  {isOpen ? (
                    <ChevronDown className="h-4 w-4 text-zinc-400 shrink-0" />
                  ) : (
                    <ChevronRight className="h-4 w-4 text-zinc-400 shrink-0" />
                  )}
                  <span className="truncate text-sm font-semibold text-white">
                    {project.title || 'Untitled Project'}
                  </span>
                  {project.category && (
                    <span className="rounded bg-white/5 px-2 py-0.5 font-mono text-[10px] text-zinc-400">
                      {project.category}
                    </span>
                  )}
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateProject(idx, { featured: !project.featured })}
                    title="Toggle Show in MacBook Showcase"
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 font-mono text-[11px] font-medium transition-colors ${
                      project.featured
                        ? 'border-[#FF6A00]/50 bg-[#FF6A00]/15 text-[#FF6A00]'
                        : 'border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Star className={`h-3 w-3 ${project.featured ? 'fill-[#FF6A00]' : ''}`} />
                    {project.featured ? 'Showcase On' : 'Showcase Off'}
                  </button>

                  <ItemControls
                    visible={project.visible !== false}
                    onToggleVisible={() =>
                      updateProject(idx, { visible: project.visible === false })
                    }
                    onMoveUp={() => setProjects(moveArrayItem(draft.projects, idx, -1))}
                    onMoveDown={() => setProjects(moveArrayItem(draft.projects, idx, 1))}
                    onDelete={() => setProjects(draft.projects.filter((_, i) => i !== idx))}
                    disableUp={idx === 0}
                    disableDown={idx === draft.projects.length - 1}
                  />
                </div>
              </div>

              {isOpen && (
                <div className="p-4 space-y-5 border-t border-white/10">
                  {/* Showcase & Quick Preview Bar */}
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#FF6A00]/30 bg-[#111114] px-4 py-3">
                    <label className="inline-flex items-center gap-2.5 cursor-pointer select-none">
                      <input
                        type="checkbox"
                        checked={Boolean(project.featured)}
                        onChange={(e) => updateProject(idx, { featured: e.target.checked })}
                        className="h-4 w-4 rounded border-white/20 bg-[#0a0a0a] text-[#FF6A00] accent-[#FF6A00]"
                      />
                      <span className="inline-flex items-center gap-1.5 font-mono text-xs text-zinc-200">
                        <Monitor className="h-3.5 w-3.5 text-[#FF6A00]" />
                        Show in MacBook Showcase
                      </span>
                    </label>

                    {detailPath ? (
                      <a
                        href={detailPath}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[#FF6A00]/45 bg-[#FF6A00]/10 px-3 py-1.5 font-mono text-xs font-medium text-[#FF6A00] hover:bg-[#FF6A00]/20 transition-colors"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        Preview Project Page
                      </a>
                    ) : (
                      <span className="font-mono text-[11px] text-zinc-500">
                        Enter Slug / ID to enable Preview Project Page
                      </span>
                    )}
                  </div>

                  {/* Core Metadata */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Field label="Title">
                      <input
                        type="text"
                        value={project.title}
                        onChange={(e) => updateProject(idx, { title: e.target.value })}
                        className={monoInputCls}
                      />
                    </Field>
                    <Field label="Subtitle">
                      <input
                        type="text"
                        value={project.subtitle || ''}
                        onChange={(e) => updateProject(idx, { subtitle: e.target.value })}
                        className={monoInputCls}
                      />
                    </Field>
                    <Field label="Slug / ID (used for /projects/:id)">
                      <input
                        type="text"
                        value={project.id}
                        onChange={(e) => updateProject(idx, { id: e.target.value })}
                        className={monoInputCls}
                      />
                    </Field>
                    <Field label="Category">
                      <input
                        type="text"
                        value={project.category || ''}
                        onChange={(e) => updateProject(idx, { category: e.target.value })}
                        className={monoInputCls}
                      />
                    </Field>
                    <Field label="Status">
                      <input
                        type="text"
                        value={project.status}
                        onChange={(e) => updateProject(idx, { status: e.target.value })}
                        className={monoInputCls}
                      />
                    </Field>
                    <Field label="GitHub Repo URL">
                      <input
                        type="url"
                        value={project.githubUrl}
                        onChange={(e) => updateProject(idx, { githubUrl: e.target.value })}
                        className={monoInputCls}
                      />
                    </Field>
                    <Field label="Live Demo URL" className="md:col-span-3">
                      <input
                        type="url"
                        value={project.liveUrl}
                        onChange={(e) => updateProject(idx, { liveUrl: e.target.value })}
                        className={monoInputCls}
                      />
                    </Field>
                  </div>

                  {/* 01 / Cover Image & Photo Gallery */}
                  <div className="space-y-4 rounded-xl border border-white/10 bg-[#111114]/60 p-4">
                    <div className={monoSectionHeaderCls}>
                      <span>01 / Cover Image &amp; Photo Gallery (portfolio-assets)</span>
                    </div>

                    <AssetUploadField
                      label="Cover Image (MacBook Screen & Hero Cover)"
                      value={project.coverImage}
                      buttonLabel="Upload Cover"
                      onChange={(coverImage) => updateProject(idx, { coverImage })}
                      onUpload={(file) => onUploadAsset(file, 'projects/covers')}
                    />

                    <ScreenshotsGalleryEditor
                      screenshots={project.screenshots || []}
                      onChange={(screenshots) => updateProject(idx, { screenshots })}
                      onUploadAsset={onUploadAsset}
                    />
                  </div>

                  {/* 02 / Overview & Case Study */}
                  <div className="space-y-4 rounded-xl border border-white/10 bg-[#111114]/60 p-4">
                    <div className={monoSectionHeaderCls}>
                      <span>02 / Case Study Overview &amp; Tech Stack</span>
                    </div>

                    <Field label="Short Description (card summary)">
                      <input
                        type="text"
                        value={project.shortDescription}
                        onChange={(e) => updateProject(idx, { shortDescription: e.target.value })}
                        className={monoInputCls}
                      />
                    </Field>

                    <Field label="Full Description">
                      <textarea
                        value={project.description}
                        onChange={(e) => updateProject(idx, { description: e.target.value })}
                        className={monoTextareaCls}
                      />
                    </Field>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Problem Statement">
                        <textarea
                          value={project.problem || ''}
                          onChange={(e) => updateProject(idx, { problem: e.target.value })}
                          className={monoTextareaCls}
                        />
                      </Field>
                      <Field label="Solution">
                        <textarea
                          value={project.solution || ''}
                          onChange={(e) => updateProject(idx, { solution: e.target.value })}
                          className={monoTextareaCls}
                        />
                      </Field>
                      <Field label="Architecture Pipeline Notes (use → between stages)">
                        <textarea
                          value={project.architecture || ''}
                          onChange={(e) => updateProject(idx, { architecture: e.target.value })}
                          className={monoTextareaCls}
                        />
                      </Field>
                      <Field label="Key Challenges">
                        <textarea
                          value={project.challenges || ''}
                          onChange={(e) => updateProject(idx, { challenges: e.target.value })}
                          className={monoTextareaCls}
                        />
                      </Field>
                    </div>

                    <ChipListEditor
                      label="Tech Stack"
                      items={project.tech || []}
                      placeholder="Add technology..."
                      onChange={(tech) => updateProject(idx, { tech })}
                    />

                    <BulletListEditor
                      label="Key Highlights / Features"
                      items={project.features || []}
                      placeholder="Add feature highlight..."
                      onChange={(features) => updateProject(idx, { features })}
                    />
                  </div>

                  {/* 03 / Project Videos */}
                  <ProjectVideosEditor
                    videoUrl={project.videoUrl || ''}
                    videos={project.videos || []}
                    onChangePrimary={(videoUrl) => updateProject(idx, { videoUrl })}
                    onChangeVideos={(videos) => updateProject(idx, { videos })}
                    onUploadAsset={onUploadAsset}
                  />

                  {/* 04 / Technical Documentation */}
                  <div className="space-y-4 rounded-xl border border-white/10 bg-[#0a0a0a] p-4">
                    <div className={monoSectionHeaderCls}>
                      <span className="inline-flex items-center gap-2">
                        <BookOpen className="h-3.5 w-3.5" />
                        04 / Technical Documentation
                      </span>
                    </div>

                    <Field label="Documentation Overview">
                      <textarea
                        value={docs.overview || ''}
                        onChange={(e) => updateProjectDocs(idx, { overview: e.target.value })}
                        placeholder="High-level technical overview, data flows, or runbook notes..."
                        className={monoTextareaCls}
                      />
                    </Field>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <Field label="Deployment Environment">
                        <input
                          type="text"
                          value={docs.deployment || ''}
                          onChange={(e) => updateProjectDocs(idx, { deployment: e.target.value })}
                          placeholder="e.g. Vercel + Render API + Supabase PostgreSQL"
                          className={monoInputCls}
                        />
                      </Field>
                      <Field label="External README / Docs URL">
                        <input
                          type="url"
                          value={docs.docsUrl || ''}
                          onChange={(e) => updateProjectDocs(idx, { docsUrl: e.target.value })}
                          placeholder="https://github.com/user/repo#readme"
                          className={monoInputCls}
                        />
                      </Field>
                    </div>

                    <BulletListEditor
                      label="Setup Commands / Steps"
                      items={docs.setupSteps || []}
                      placeholder="e.g. git clone ... or npm install && npm run dev"
                      onChange={(setupSteps) => updateProjectDocs(idx, { setupSteps })}
                    />

                    <BulletListEditor
                      label="API Endpoints & Core Modules"
                      items={docs.apiOrModules || []}
                      placeholder="e.g. POST /api/orders -> Atomic checkout RPC"
                      onChange={(apiOrModules) => updateProjectDocs(idx, { apiOrModules })}
                    />
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </AdminCard>
  );
}
