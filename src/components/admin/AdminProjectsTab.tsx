import { useState } from 'react';
import { ChevronDown, ChevronRight, Plus, Star } from 'lucide-react';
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
    architecture: '',
    challenges: '',
    featured: false,
    visible: true,
  };
}

export function AdminProjectsTab({ draft, onChange, onUploadAsset }: Props) {
  const [expandedId, setExpandedId] = useState<string | null>(draft.projects[0]?.id ?? null);

  const setProjects = (projects: ProjectItem[]) => onChange({ ...draft, projects });

  const updateProject = (idx: number, patch: Partial<ProjectItem>) => {
    const next = [...draft.projects];
    next[idx] = { ...next[idx], ...patch };
    setProjects(next);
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
      description="Create, edit, feature on home page, reorder, toggle visibility, or switch gallery effect."
      actions={
        <button
          type="button"
          onClick={handleAdd}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF7A1A] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#ff8c38]"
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
          return (
            <div
              key={project.id}
              className="rounded-xl border border-white/10 bg-[#0A0A0B] overflow-hidden"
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
                  <span className="rounded bg-white/5 px-2 py-0.5 text-[11px] text-zinc-400">
                    {project.category}
                  </span>
                </button>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => updateProject(idx, { featured: !project.featured })}
                    title="Toggle Featured on Home"
                    className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors ${
                      project.featured
                        ? 'border-[#FF7A1A]/50 bg-[#FF7A1A]/15 text-[#FF7A1A]'
                        : 'border-white/10 text-zinc-400 hover:text-white'
                    }`}
                  >
                    <Star className={`h-3 w-3 ${project.featured ? 'fill-[#FF7A1A]' : ''}`} />
                    {project.featured ? 'Featured' : 'Feature'}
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
                <div className="p-4 space-y-4 border-t border-white/10">
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <Field label="Title">
                      <input
                        type="text"
                        value={project.title}
                        onChange={(e) => updateProject(idx, { title: e.target.value })}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Subtitle">
                      <input
                        type="text"
                        value={project.subtitle}
                        onChange={(e) => updateProject(idx, { subtitle: e.target.value })}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Slug / ID">
                      <input
                        type="text"
                        value={project.id}
                        onChange={(e) => updateProject(idx, { id: e.target.value })}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Category">
                      <input
                        type="text"
                        value={project.category}
                        onChange={(e) => updateProject(idx, { category: e.target.value })}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Status">
                      <input
                        type="text"
                        value={project.status}
                        onChange={(e) => updateProject(idx, { status: e.target.value })}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="GitHub Repo URL">
                      <input
                        type="url"
                        value={project.githubUrl}
                        onChange={(e) => updateProject(idx, { githubUrl: e.target.value })}
                        className={inputCls}
                      />
                    </Field>
                    <Field label="Live Demo URL">
                      <input
                        type="url"
                        value={project.liveUrl}
                        onChange={(e) => updateProject(idx, { liveUrl: e.target.value })}
                        className={inputCls}
                      />
                    </Field>
                    <div className="md:col-span-2">
                      <AssetUploadField
                        label="Cover Image"
                        value={project.coverImage}
                        buttonLabel="Upload Cover"
                        onChange={(coverImage) => updateProject(idx, { coverImage })}
                        onUpload={(file) => onUploadAsset(file, 'projects')}
                      />
                    </div>
                  </div>

                  <Field label="Short Description (card summary)">
                    <input
                      type="text"
                      value={project.shortDescription}
                      onChange={(e) => updateProject(idx, { shortDescription: e.target.value })}
                      className={inputCls}
                    />
                  </Field>

                  <Field label="Full Description">
                    <textarea
                      value={project.description}
                      onChange={(e) => updateProject(idx, { description: e.target.value })}
                      className={textareaCls}
                    />
                  </Field>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <Field label="Problem Statement">
                      <textarea
                        value={project.problem}
                        onChange={(e) => updateProject(idx, { problem: e.target.value })}
                        className={textareaCls}
                      />
                    </Field>
                    <Field label="Solution">
                      <textarea
                        value={project.solution}
                        onChange={(e) => updateProject(idx, { solution: e.target.value })}
                        className={textareaCls}
                      />
                    </Field>
                    <Field label="Architecture Notes">
                      <textarea
                        value={project.architecture || ''}
                        onChange={(e) => updateProject(idx, { architecture: e.target.value })}
                        className={textareaCls}
                      />
                    </Field>
                    <Field label="Key Challenges">
                      <textarea
                        value={project.challenges || ''}
                        onChange={(e) => updateProject(idx, { challenges: e.target.value })}
                        className={textareaCls}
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
              )}
            </div>
          );
        })}
      </div>
    </AdminCard>
  );
}
