import { useState } from 'react';
import { ChevronDown, ChevronUp, Plus, Trash2 } from 'lucide-react';
import { inputCls, moveArrayItem, textareaCls, type PortfolioData } from '@/lib/adminApi';
import {
  AdminCard,
  ChipListEditor,
  Field,
} from './AdminPrimitives';

interface Props {
  draft: PortfolioData;
  onChange: (next: PortfolioData) => void;
  section?: 'about' | 'skills';
}

export function AdminAboutSkillsTab({ draft, onChange, section }: Props) {
  const { about, skills } = draft;
  const [newCategoryName, setNewCategoryName] = useState('');
  const [renamingIndex, setRenamingIndex] = useState<number | null>(null);
  const [renameDraft, setRenameDraft] = useState('');

  const updateAbout = (patch: Partial<PortfolioData['about']>) =>
    onChange({ ...draft, about: { ...about, ...patch } });

  const coreCategories = skills?.core || [];

  const setCoreCategories = (core: PortfolioData['skills']['core']) => {
    onChange({
      ...draft,
      skills: {
        ...skills,
        core,
      },
    });
  };

  const handleAddCategory = () => {
    const clean = newCategoryName.trim();
    if (!clean || coreCategories.some((c) => c.category.toLowerCase() === clean.toLowerCase())) {
      return;
    }
    setCoreCategories([...coreCategories, { category: clean, items: [] }]);
    setNewCategoryName('');
  };

  const handleCommitRename = (idx: number) => {
    const clean = renameDraft.trim();
    setRenamingIndex(null);
    if (!clean) return;
    const next = [...coreCategories];
    next[idx] = { ...next[idx], category: clean };
    setCoreCategories(next);
  };

  return (
    <div className="space-y-6">
      {(!section || section === 'about') && (
      <AdminCard
        title="01 / About Me & Impact Metrics"
        description="Edit your biography paragraphs and the 4 metric callouts."
      >
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Section Title">
            <input
              type="text"
              value={about.title}
              onChange={(e) => updateAbout({ title: e.target.value })}
              className={inputCls}
            />
          </Field>
          <Field label="Section Subtitle">
            <input
              type="text"
              value={about.subtitle}
              onChange={(e) => updateAbout({ subtitle: e.target.value })}
              className={inputCls}
            />
          </Field>
        </div>

        <Field label="Lead Italic Paragraph">
          <textarea
            value={about.content}
            onChange={(e) => updateAbout({ content: e.target.value })}
            className={textareaCls}
          />
        </Field>

        <Field label="Detailed Bio">
          <textarea
            value={about.bio}
            onChange={(e) => updateAbout({ bio: e.target.value })}
            className={`${textareaCls} min-h-[110px]`}
          />
        </Field>

        <div className="space-y-3 pt-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-zinc-300">Impact Metrics</span>
            <button
              type="button"
              onClick={() =>
                updateAbout({
                  metrics: [...(about.metrics || []), { value: '0', label: 'New Metric', link: '' }],
                })
              }
              className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1 text-xs text-white hover:bg-white/10"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Metric
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(about.metrics || []).map((metric, idx) => (
              <div
                key={idx}
                className="rounded-lg border border-white/10 bg-[#0A0A0B] p-3 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] uppercase tracking-wider text-zinc-500">
                    Metric #{idx + 1}
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      updateAbout({
                        metrics: about.metrics.filter((_, i) => i !== idx),
                      })
                    }
                    className="text-zinc-500 hover:text-red-400"
                    title="Delete metric"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Field label="Value">
                    <input
                      type="text"
                      value={metric.value}
                      onChange={(e) => {
                        const next = [...about.metrics];
                        next[idx] = { ...metric, value: e.target.value };
                        updateAbout({ metrics: next });
                      }}
                      className={inputCls}
                    />
                  </Field>
                  <Field label="Label">
                    <input
                      type="text"
                      value={metric.label}
                      onChange={(e) => {
                        const next = [...about.metrics];
                        next[idx] = { ...metric, label: e.target.value };
                        updateAbout({ metrics: next });
                      }}
                      className={inputCls}
                    />
                  </Field>
                </div>
                <Field label="Optional Link" hint="e.g. #projects">
                  <input
                    type="text"
                    value={metric.link || ''}
                    onChange={(e) => {
                      const next = [...about.metrics];
                      next[idx] = { ...metric, link: e.target.value };
                      updateAbout({ metrics: next });
                    }}
                    className={inputCls}
                  />
                </Field>
              </div>
            ))}
          </div>
        </div>
      </AdminCard>
      )}

      {(!section || section === 'skills') && (
      <AdminCard
        title="02 / Skills & Technologies"
        description="Add, rename, reorder, or remove skill categories and chips."
      >
        <div className="flex flex-wrap gap-2 pb-2 border-b border-white/10">
          <input
            type="text"
            value={newCategoryName}
            onChange={(e) => setNewCategoryName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCategory();
              }
            }}
            placeholder="New category name (e.g. Cloud & DevOps)..."
            className={`${inputCls} max-w-xs`}
          />
          <button
            type="button"
            onClick={handleAddCategory}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#FF7A1A] px-3.5 py-2 text-xs font-semibold text-black hover:bg-[#ff8c38]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Category
          </button>
        </div>

        <div className="space-y-4">
          {coreCategories.map((cat, idx) => (
            <div
              key={`${cat.category}-${idx}`}
              className="rounded-xl border border-white/10 bg-[#0A0A0B]/70 p-4 space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                {renamingIndex === idx ? (
                  <div className="flex items-center gap-2">
                    <input
                      type="text"
                      value={renameDraft}
                      onChange={(e) => setRenameDraft(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') handleCommitRename(idx);
                        if (e.key === 'Escape') setRenamingIndex(null);
                      }}
                      className={`${inputCls} w-56`}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => handleCommitRename(idx)}
                      className="rounded-md bg-[#FF7A1A] px-2.5 py-1.5 text-xs font-semibold text-black"
                    >
                      Save
                    </button>
                  </div>
                ) : (
                  <div className="flex items-center gap-2">
                    <h4 className="text-sm font-semibold text-white">{cat.category}</h4>
                    <button
                      type="button"
                      onClick={() => {
                        setRenamingIndex(idx);
                        setRenameDraft(cat.category);
                      }}
                      className="text-[11px] text-[#FF7A1A] hover:underline"
                    >
                      Rename
                    </button>
                  </div>
                )}

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => setCoreCategories(moveArrayItem(coreCategories, idx, -1))}
                    disabled={idx === 0}
                    title="Move category up"
                    className="rounded-md border border-white/10 p-1.5 text-zinc-400 hover:text-white disabled:opacity-25"
                  >
                    <ChevronUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setCoreCategories(moveArrayItem(coreCategories, idx, 1))}
                    disabled={idx === coreCategories.length - 1}
                    title="Move category down"
                    className="rounded-md border border-white/10 p-1.5 text-zinc-400 hover:text-white disabled:opacity-25"
                  >
                    <ChevronDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCoreCategories(coreCategories.filter((_, i) => i !== idx))
                    }
                    title="Delete category"
                    className="rounded-md border border-white/10 p-1.5 text-zinc-400 hover:border-red-500/40 hover:text-red-400"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <ChipListEditor
                label="Skills"
                items={cat.items || []}
                placeholder={`Add skill to ${cat.category}...`}
                onChange={(nextItems) => {
                  const next = [...coreCategories];
                  next[idx] = { ...cat, items: nextItems };
                  setCoreCategories(next);
                }}
              />
            </div>
          ))}
        </div>

        <div className="pt-2 border-t border-white/10">
          <ChipListEditor
            label="Currently Learning / Exploring"
            items={skills?.learning || []}
            placeholder="Add learning focus..."
            onChange={(learning) =>
              onChange({
                ...draft,
                skills: { ...skills, learning },
              })
            }
          />
        </div>
      </AdminCard>
      )}
    </div>
  );
}
