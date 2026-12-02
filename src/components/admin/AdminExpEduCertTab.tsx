import { Plus } from 'lucide-react';
import type {
  CertificationItem,
  EducationItem,
  ExperienceItem,
} from '@/data/portfolio';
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
  section?: 'experience' | 'education' | 'certifications';
}

export function AdminExpEduCertTab({ draft, onChange, onUploadAsset, section }: Props) {
  const experience = draft.experience || [];
  const education = draft.education || [];
  const certifications = draft.certifications || [];

  const updateExperience = (next: ExperienceItem[]) =>
    onChange({ ...draft, experience: next });
  const updateEducation = (next: EducationItem[]) =>
    onChange({ ...draft, education: next });
  const updateCerts = (next: CertificationItem[]) =>
    onChange({ ...draft, certifications: next });

  return (
    <div className="space-y-6">
      {(!section || section === 'experience') && (
      <AdminCard
        title={`04 / Work Experience (${experience.length})`}
        description="Manage internships, jobs, and impact bullets."
        actions={
          <button
            type="button"
            onClick={() =>
              updateExperience([
                {
                  role: 'Software Engineering Intern',
                  company: 'Company Name',
                  duration: '2025 - Present',
                  location: 'Remote',
                  description: '',
                  highlights: [],
                  visible: true,
                },
                ...experience,
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#FF7A1A] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#ff8c38]"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Role
          </button>
        }
      >
        <div className="space-y-4">
          {experience.map((exp, idx) => (
            <div key={idx} className="rounded-xl border border-white/10 bg-[#0A0A0B] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white">
                  {exp.role || 'Role'} — {exp.company || 'Company'}
                </span>
                <ItemControls
                  visible={exp.visible !== false}
                  onToggleVisible={() => {
                    const next = [...experience];
                    next[idx] = { ...exp, visible: exp.visible === false };
                    updateExperience(next);
                  }}
                  onMoveUp={() => updateExperience(moveArrayItem(experience, idx, -1))}
                  onMoveDown={() => updateExperience(moveArrayItem(experience, idx, 1))}
                  onDelete={() => updateExperience(experience.filter((_, i) => i !== idx))}
                  disableUp={idx === 0}
                  disableDown={idx === experience.length - 1}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <Field label="Role">
                  <input
                    type="text"
                    value={exp.role}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, role: e.target.value };
                      updateExperience(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field label="Company">
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, company: e.target.value };
                      updateExperience(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field label="Duration">
                  <input
                    type="text"
                    value={exp.duration}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, duration: e.target.value };
                      updateExperience(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field label="Location">
                  <input
                    type="text"
                    value={exp.location}
                    onChange={(e) => {
                      const next = [...experience];
                      next[idx] = { ...exp, location: e.target.value };
                      updateExperience(next);
                    }}
                    className={inputCls}
                  />
                </Field>
              </div>

              <Field label="Summary Description">
                <textarea
                  value={exp.description}
                  onChange={(e) => {
                    const next = [...experience];
                    next[idx] = { ...exp, description: e.target.value };
                    updateExperience(next);
                  }}
                  className={textareaCls}
                />
              </Field>

              <BulletListEditor
                label="Highlights / Bullet Points"
                items={exp.highlights || []}
                placeholder="Add achievement bullet..."
                onChange={(highlights) => {
                  const next = [...experience];
                  next[idx] = { ...exp, highlights };
                  updateExperience(next);
                }}
              />
            </div>
          ))}
        </div>
      </AdminCard>
      )}

      {(!section || section === 'education') && (
      <AdminCard
        title={`05 / Education (${education.length})`}
        description="Manage degrees, institutions, CGPA, and key coursework."
        actions={
          <button
            type="button"
            onClick={() =>
              updateEducation([
                ...education,
                {
                  degreeType: 'B.Tech',
                  degree: 'Computer Science and Engineering',
                  institution: 'University Name',
                  location: 'India',
                  duration: '2022 - 2026',
                  cgpa: '8.5 / 10',
                  coreFocus: '',
                  competencies: [],
                  visible: true,
                },
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Education
          </button>
        }
      >
        <div className="space-y-4">
          {education.map((edu, idx) => (
            <div key={idx} className="rounded-xl border border-white/10 bg-[#0A0A0B] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white">
                  {edu.degree || 'Degree'} — {edu.institution || 'Institution'}
                </span>
                <ItemControls
                  visible={edu.visible !== false}
                  onToggleVisible={() => {
                    const next = [...education];
                    next[idx] = { ...edu, visible: edu.visible === false };
                    updateEducation(next);
                  }}
                  onMoveUp={() => updateEducation(moveArrayItem(education, idx, -1))}
                  onMoveDown={() => updateEducation(moveArrayItem(education, idx, 1))}
                  onDelete={() => updateEducation(education.filter((_, i) => i !== idx))}
                  disableUp={idx === 0}
                  disableDown={idx === education.length - 1}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <Field label="Degree Type">
                  <input
                    type="text"
                    value={edu.degreeType || ''}
                    onChange={(e) => {
                      const next = [...education];
                      next[idx] = { ...edu, degreeType: e.target.value };
                      updateEducation(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field label="Degree Title" className="md:col-span-2">
                  <input
                    type="text"
                    value={edu.degree}
                    onChange={(e) => {
                      const next = [...education];
                      next[idx] = { ...edu, degree: e.target.value };
                      updateEducation(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field label="Institution">
                  <input
                    type="text"
                    value={edu.institution}
                    onChange={(e) => {
                      const next = [...education];
                      next[idx] = { ...edu, institution: e.target.value };
                      updateEducation(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field label="Location">
                  <input
                    type="text"
                    value={edu.location}
                    onChange={(e) => {
                      const next = [...education];
                      next[idx] = { ...edu, location: e.target.value };
                      updateEducation(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field label="Duration">
                  <input
                    type="text"
                    value={edu.duration}
                    onChange={(e) => {
                      const next = [...education];
                      next[idx] = { ...edu, duration: e.target.value };
                      updateEducation(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field label="CGPA / Grade">
                  <input
                    type="text"
                    value={edu.cgpa}
                    onChange={(e) => {
                      const next = [...education];
                      next[idx] = { ...edu, cgpa: e.target.value };
                      updateEducation(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field label="Core Focus" className="md:col-span-2">
                  <input
                    type="text"
                    value={edu.coreFocus || ''}
                    onChange={(e) => {
                      const next = [...education];
                      next[idx] = { ...edu, coreFocus: e.target.value };
                      updateEducation(next);
                    }}
                    className={inputCls}
                  />
                </Field>
              </div>

              <ChipListEditor
                label="Competencies / Coursework"
                items={edu.competencies || []}
                placeholder="Add competency..."
                onChange={(competencies) => {
                  const next = [...education];
                  next[idx] = { ...edu, competencies };
                  updateEducation(next);
                }}
              />
            </div>
          ))}
        </div>
      </AdminCard>
      )}

      {(!section || section === 'certifications') && (
      <AdminCard
        title={`06 / Certifications (${certifications.length})`}
        description="Manage certificates, verification PDFs, badge images, and topic chips."
        actions={
          <button
            type="button"
            onClick={() =>
              updateCerts([
                ...certifications,
                {
                  credentialType: 'Certification',
                  title: 'New Certificate',
                  issuer: 'Issuer',
                  date: '2026',
                  topics: [],
                  hasPdf: false,
                  image: '',
                  link: '',
                  visible: true,
                },
              ])
            }
            className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-medium text-white hover:bg-white/10"
          >
            <Plus className="h-3.5 w-3.5" />
            Add Certificate
          </button>
        }
      >
        <div className="space-y-4">
          {certifications.map((cert, idx) => (
            <div key={idx} className="rounded-xl border border-white/10 bg-[#0A0A0B] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-sm font-semibold text-white">
                  {cert.title || 'Untitled Certificate'}
                </span>
                <ItemControls
                  visible={cert.visible !== false}
                  onToggleVisible={() => {
                    const next = [...certifications];
                    next[idx] = { ...cert, visible: cert.visible === false };
                    updateCerts(next);
                  }}
                  onMoveUp={() => updateCerts(moveArrayItem(certifications, idx, -1))}
                  onMoveDown={() => updateCerts(moveArrayItem(certifications, idx, 1))}
                  onDelete={() => updateCerts(certifications.filter((_, i) => i !== idx))}
                  disableUp={idx === 0}
                  disableDown={idx === certifications.length - 1}
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                <Field label="Credential Type">
                  <input
                    type="text"
                    value={cert.credentialType || ''}
                    onChange={(e) => {
                      const next = [...certifications];
                      next[idx] = { ...cert, credentialType: e.target.value };
                      updateCerts(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field label="Title" className="lg:col-span-2">
                  <input
                    type="text"
                    value={cert.title}
                    onChange={(e) => {
                      const next = [...certifications];
                      next[idx] = { ...cert, title: e.target.value };
                      updateCerts(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field label="Date">
                  <input
                    type="text"
                    value={cert.date}
                    onChange={(e) => {
                      const next = [...certifications];
                      next[idx] = { ...cert, date: e.target.value };
                      updateCerts(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <Field label="Issuer" className="md:col-span-2">
                  <input
                    type="text"
                    value={cert.issuer}
                    onChange={(e) => {
                      const next = [...certifications];
                      next[idx] = { ...cert, issuer: e.target.value };
                      updateCerts(next);
                    }}
                    className={inputCls}
                  />
                </Field>
                <div className="flex items-end pb-2">
                  <label className="inline-flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(cert.hasPdf)}
                      onChange={(e) => {
                        const next = [...certifications];
                        next[idx] = { ...cert, hasPdf: e.target.checked };
                        updateCerts(next);
                      }}
                      className="rounded border-white/20 bg-[#0A0A0B] accent-[#FF7A1A]"
                    />
                    Has PDF Credential
                  </label>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <AssetUploadField
                  label="Certificate Image"
                  value={cert.image}
                  buttonLabel="Upload Image"
                  onChange={(image) => {
                    const next = [...certifications];
                    next[idx] = { ...cert, image };
                    updateCerts(next);
                  }}
                  onUpload={(file) => onUploadAsset(file, 'certificates')}
                />
                <AssetUploadField
                  label="Certificate PDF or Verify URL"
                  value={cert.link}
                  accept="application/pdf,image/*"
                  previewType="none"
                  buttonLabel="Upload PDF"
                  onChange={(link) => {
                    const next = [...certifications];
                    next[idx] = { ...cert, link, hasPdf: link.toLowerCase().endsWith('.pdf') || cert.hasPdf };
                    updateCerts(next);
                  }}
                  onUpload={(file) => onUploadAsset(file, 'certificates')}
                />
              </div>

              <ChipListEditor
                label="Topics Covered"
                items={cert.topics || []}
                placeholder="Add topic..."
                onChange={(topics) => {
                  const next = [...certifications];
                  next[idx] = { ...cert, topics };
                  updateCerts(next);
                }}
              />
            </div>
          ))}
        </div>
      </AdminCard>
      )}
    </div>
  );
}
