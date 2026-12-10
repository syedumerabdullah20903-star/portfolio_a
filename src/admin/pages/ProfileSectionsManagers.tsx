import {
  ArrowDown,
  ArrowUp,
  Edit3,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import type {
  CertificationItem,
  EducationItem,
  ExperienceItem,
  ServiceItem,
  SkillItem,
  TestimonialItem,
} from '../../types/cms';
import { useAdmin } from '../AdminContext';
import {
  AdminPageHeader,
  FieldLabel,
  inputClass,
  StringListEditor,
  ToggleSwitch,
} from '../components/AdminUI';
import { MediaUploadField } from '../components/MediaUploadField';

// ============================================================================
// 1. SKILLS MANAGER
// ============================================================================
export function SkillsManagerPage() {
  const { notifyError, notifySuccess, askConfirm, setIsDirty } = useAdmin();
  const [items, setItems] = useState<SkillItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [editing, setEditing] = useState<Omit<SkillItem, 'id' | 'created_at' | 'updated_at'> & { id?: string } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await api.get<SkillItem[]>('/api/admin/skills'));
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to load skills');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const categories = ['All', ...Array.from(new Set(items.map((i) => i.category)))];
  const filtered = items.filter((i) => {
    if (categoryFilter !== 'All' && i.category !== categoryFilter) return false;
    if (search.trim() && !i.name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await api.put(`/api/admin/skills/${editing.id}`, editing);
        notifySuccess(`Updated skill "${editing.name}"`);
      } else {
        await api.post('/api/admin/skills', editing);
        notifySuccess(`Added skill "${editing.name}"`);
      }
      setEditing(null);
      setIsDirty(false);
      await load();
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to save skill');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: SkillItem) => {
    if (
      !(await askConfirm({
        title: `Delete "${item.name}"?`,
        description: 'This removes the skill from your portfolio.',
        confirmLabel: 'Delete',
        destructive: true,
      }))
    ) {
      return;
    }
    try {
      await api.delete(`/api/admin/skills/${item.id}`);
      notifySuccess(`Deleted "${item.name}"`);
      await load();
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Delete failed');
    }
  };

  const reorder = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setItems(next);
    await api.put('/api/admin/skills/reorder', { ids: next.map((n) => n.id) });
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Skills & Areas of Interest"
        description="Add, categorize, reorder, and control visibility for technical skills and domain interests."
        actions={
          <button
            type="button"
            onClick={() => {
              setIsDirty(true);
              setEditing({
                name: '',
                category: 'Core Skill',
                icon_url: '',
                proficiency: 85,
                show_proficiency: false,
                sort_order: items.length,
                is_visible: true,
              });
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-teal-300 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Skill</span>
          </button>
        }
      />

      <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#0B1120] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search skills..."
            className={`${inputClass} pl-9`}
          />
        </div>
        <div className="flex flex-wrap gap-1.5">
          {categories.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategoryFilter(cat)}
              className={`rounded-lg px-3 py-1.5 text-xs font-medium cursor-pointer ${
                categoryFilter === cat
                  ? 'bg-teal-500/20 text-[#00FFA3]'
                  : 'bg-slate-950 text-slate-400 hover:text-white'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-400">Loading skills...</div>
      ) : (
        <div className="divide-y divide-slate-800 rounded-xl border border-slate-800 bg-[#0B1120]">
          {filtered.map((item) => {
            const idx = items.findIndex((i) => i.id === item.id);
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
              >
                <div className="flex items-center gap-3 min-w-0">
                  {item.icon_url && (
                    <img
                      src={item.icon_url}
                      alt=""
                      className="h-8 w-8 rounded object-contain bg-slate-900 p-1"
                    />
                  )}
                  <div>
                    <p className="font-semibold text-white">{item.name}</p>
                    <p className="text-xs text-slate-400">
                      {item.category}
                      {item.show_proficiency && item.proficiency !== null
                        ? ` · ${item.proficiency}%`
                        : ''}
                      {!item.is_visible ? ' · Hidden' : ''}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => void reorder(idx, -1)}
                    aria-label="Move up"
                    className="rounded p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void reorder(idx, 1)}
                    aria-label="Move down"
                    className="rounded p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.put(`/api/admin/skills/${item.id}`, {
                        ...item,
                        is_visible: !item.is_visible,
                      });
                      await load();
                    }}
                    aria-label="Toggle visibility"
                    className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-300 hover:border-teal-400 cursor-pointer"
                  >
                    {item.is_visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  </button>
                  <button
                    type="button"
                    onClick={() => setEditing(item)}
                    aria-label={`Edit ${item.name}`}
                    className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-200 hover:border-teal-400 cursor-pointer"
                  >
                    <Edit3 className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void remove(item)}
                    aria-label={`Delete ${item.name}`}
                    className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-rose-400 hover:border-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form onSubmit={(e) => void save(e)} className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-800 bg-[#0B1120] p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-display text-lg font-bold text-white">
                {editing.id ? 'Edit Skill' : 'Add Skill'}
              </h2>
              <button type="button" onClick={() => { setEditing(null); setIsDirty(false); }} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <FieldLabel label="Skill Name" required>
              <input
                type="text"
                required
                value={editing.name}
                onChange={(e) => setEditing({ ...editing, name: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
            <FieldLabel label="Category" required hint="e.g. Core Skill or Area of Interest">
              <input
                type="text"
                required
                value={editing.category}
                onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                className={inputClass}
              />
            </FieldLabel>
            <MediaUploadField
              label="Optional Icon"
              value={editing.icon_url}
              onChange={(url) => setEditing({ ...editing, icon_url: url })}
            />
            <ToggleSwitch
              checked={editing.show_proficiency}
              onChange={(show_proficiency) => setEditing({ ...editing, show_proficiency })}
              label="Show Proficiency Percentage"
            />
            {editing.show_proficiency && (
              <FieldLabel label="Proficiency (0–100)">
                <input
                  type="number"
                  min={0}
                  max={100}
                  value={editing.proficiency ?? 80}
                  onChange={(e) => setEditing({ ...editing, proficiency: Number(e.target.value) })}
                  className={inputClass}
                />
              </FieldLabel>
            )}
            <ToggleSwitch
              checked={editing.is_visible}
              onChange={(is_visible) => setEditing({ ...editing, is_visible })}
              label="Visible on Public Portfolio"
            />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => { setEditing(null); setIsDirty(false); }} className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-200 cursor-pointer">
                Cancel
              </button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer">
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Skill</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 2. EXPERIENCE MANAGER
// ============================================================================
export function ExperienceManagerPage() {
  const { notifyError, notifySuccess, askConfirm, setIsDirty } = useAdmin();
  const [items, setItems] = useState<ExperienceItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<(Omit<ExperienceItem, 'id' | 'created_at' | 'updated_at'> & { id?: string }) | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setItems(await api.get<ExperienceItem[]>('/api/admin/experience'));
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to load experience');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await api.put(`/api/admin/experience/${editing.id}`, editing);
        notifySuccess('Experience updated');
      } else {
        await api.post('/api/admin/experience', editing);
        notifySuccess('Experience added');
      }
      setEditing(null);
      setIsDirty(false);
      await load();
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to save experience');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (item: ExperienceItem) => {
    if (
      !(await askConfirm({
        title: `Delete "${item.job_title} at ${item.company}"?`,
        description: 'This removes the entry permanently.',
        confirmLabel: 'Delete',
        destructive: true,
      }))
    ) {
      return;
    }
    await api.delete(`/api/admin/experience/${item.id}`);
    notifySuccess('Experience deleted');
    await load();
  };

  const reorder = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setItems(next);
    await api.put('/api/admin/experience/reorder', { ids: next.map((n) => n.id) });
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Experience"
        description="Manage internships, roles, dates, responsibilities, and company logos."
        actions={
          <button
            type="button"
            onClick={() => {
              setIsDirty(true);
              setEditing({
                company: '',
                job_title: '',
                employment_dates: '',
                is_current: false,
                responsibilities: [],
                company_logo_url: '',
                sort_order: items.length,
                is_visible: true,
              });
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Experience</span>
          </button>
        }
      />

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-400">Loading experience...</div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div
              key={item.id}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0B1120] p-5 sm:flex-row sm:items-center"
            >
              <div className="flex items-start gap-3">
                {item.company_logo_url && (
                  <img src={item.company_logo_url} alt="" className="h-10 w-10 rounded-lg object-cover" />
                )}
                <div>
                  <h3 className="font-display text-base font-bold text-white">
                    {item.job_title} · {item.company}
                  </h3>
                  <p className="text-xs text-slate-400">
                    {item.is_current ? `${item.employment_dates} (Current)` : item.employment_dates} ·{' '}
                    {item.responsibilities.length} bullet(s){!item.is_visible ? ' · Hidden' : ''}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => void reorder(idx, -1)} className="rounded p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer">
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => void reorder(idx, 1)} className="rounded p-2 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer">
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => setEditing(item)} className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-200 hover:border-teal-400 cursor-pointer">
                  <Edit3 className="h-4 w-4" />
                </button>
                <button type="button" onClick={() => void remove(item)} className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-rose-400 hover:border-rose-500 cursor-pointer">
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form onSubmit={(e) => void save(e)} className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-2xl border border-slate-800 bg-[#0B1120] p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-display text-lg font-bold text-white">
                {editing.id ? 'Edit Experience' : 'Add Experience'}
              </h2>
              <button type="button" onClick={() => { setEditing(null); setIsDirty(false); }} className="text-slate-400 hover:text-white cursor-pointer">
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldLabel label="Company Name" required>
                <input type="text" required value={editing.company} onChange={(e) => setEditing({ ...editing, company: e.target.value })} className={inputClass} />
              </FieldLabel>
              <FieldLabel label="Job Title / Role" required>
                <input type="text" required value={editing.job_title} onChange={(e) => setEditing({ ...editing, job_title: e.target.value })} className={inputClass} />
              </FieldLabel>
            </div>
            <FieldLabel label="Employment Dates" hint="e.g. Summer 2024 or Jan 2025 – Present">
              <input type="text" value={editing.employment_dates} onChange={(e) => setEditing({ ...editing, employment_dates: e.target.value })} className={inputClass} />
            </FieldLabel>
            <ToggleSwitch checked={editing.is_current} onChange={(is_current) => setEditing({ ...editing, is_current })} label="Currently Employed Here" />
            <StringListEditor
              label="Responsibilities & Achievements"
              items={editing.responsibilities}
              placeholder="Add responsibility bullet..."
              onChange={(responsibilities) => setEditing({ ...editing, responsibilities })}
            />
            <MediaUploadField label="Company Logo (Optional)" value={editing.company_logo_url} onChange={(url) => setEditing({ ...editing, company_logo_url: url })} />
            <ToggleSwitch checked={editing.is_visible} onChange={(is_visible) => setEditing({ ...editing, is_visible })} label="Visible on Public Portfolio" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => { setEditing(null); setIsDirty(false); }} className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-200 cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer">
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Experience</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 3. EDUCATION MANAGER
// ============================================================================
export function EducationManagerPage() {
  const { notifyError, notifySuccess, askConfirm, setIsDirty } = useAdmin();
  const [items, setItems] = useState<EducationItem[]>([]);
  const [editing, setEditing] = useState<(Omit<EducationItem, 'id' | 'created_at' | 'updated_at'> & { id?: string }) | null>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      setItems(await api.get<EducationItem[]>('/api/admin/education'));
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to load education');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    try {
      if (editing.id) {
        await api.put(`/api/admin/education/${editing.id}`, editing);
        notifySuccess('Education updated');
      } else {
        await api.post('/api/admin/education', editing);
        notifySuccess('Education added');
      }
      setEditing(null);
      setIsDirty(false);
      await load();
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Education"
        description="Manage degrees, institutions, graduation timelines, and institutional logos."
        actions={
          <button
            type="button"
            onClick={() => {
              setIsDirty(true);
              setEditing({
                institution: '',
                degree: '',
                dates: '',
                description: '',
                institution_logo_url: '',
                sort_order: items.length,
                is_visible: true,
              });
            }}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Education</span>
          </button>
        }
      />

      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="flex flex-col justify-between gap-4 rounded-xl border border-slate-800 bg-[#0B1120] p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3">
              {item.institution_logo_url && <img src={item.institution_logo_url} alt="" className="h-10 w-10 rounded-lg object-cover" />}
              <div>
                <h3 className="font-display text-base font-bold text-white">{item.degree}</h3>
                <p className="text-xs text-slate-400">{item.institution} · {item.dates}</p>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setEditing(item)} className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-200 hover:border-teal-400 cursor-pointer">
                <Edit3 className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={async () => {
                  if (await askConfirm({ title: `Delete "${item.degree}"?`, description: 'This removes the education entry.', confirmLabel: 'Delete', destructive: true })) {
                    await api.delete(`/api/admin/education/${item.id}`);
                    notifySuccess('Education deleted');
                    await load();
                  }
                }}
                className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-rose-400 hover:border-rose-500 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form onSubmit={(e) => void save(e)} className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-800 bg-[#0B1120] p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-display text-lg font-bold text-white">{editing.id ? 'Edit Education' : 'Add Education'}</h2>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-white cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <FieldLabel label="Institution Name" required>
              <input type="text" required value={editing.institution} onChange={(e) => setEditing({ ...editing, institution: e.target.value })} className={inputClass} />
            </FieldLabel>
            <FieldLabel label="Degree / Program" required>
              <input type="text" required value={editing.degree} onChange={(e) => setEditing({ ...editing, degree: e.target.value })} className={inputClass} />
            </FieldLabel>
            <FieldLabel label="Dates">
              <input type="text" value={editing.dates} onChange={(e) => setEditing({ ...editing, dates: e.target.value })} className={inputClass} />
            </FieldLabel>
            <FieldLabel label="Description">
              <textarea rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={inputClass} />
            </FieldLabel>
            <MediaUploadField label="Institution Logo (Optional)" value={editing.institution_logo_url} onChange={(url) => setEditing({ ...editing, institution_logo_url: url })} />
            <ToggleSwitch checked={editing.is_visible} onChange={(is_visible) => setEditing({ ...editing, is_visible })} label="Visible on Public Portfolio" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-200 cursor-pointer">Cancel</button>
              <button type="submit" disabled={saving} className="inline-flex items-center gap-1.5 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer">
                {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Education</span>
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. CERTIFICATIONS MANAGER
// ============================================================================
export function CertificationsManagerPage() {
  const { notifyError, notifySuccess, askConfirm } = useAdmin();
  const [items, setItems] = useState<CertificationItem[]>([]);
  const [editing, setEditing] = useState<(Omit<CertificationItem, 'id' | 'created_at' | 'updated_at'> & { id?: string }) | null>(null);

  const load = async () => {
    try {
      setItems(await api.get<CertificationItem[]>('/api/admin/certifications'));
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to load certifications');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editing.id) await api.put(`/api/admin/certifications/${editing.id}`, editing);
    else await api.post('/api/admin/certifications', editing);
    notifySuccess('Certification saved');
    setEditing(null);
    await load();
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Certifications"
        description="Manage professional and technical credentials."
        actions={
          <button
            type="button"
            onClick={() =>
              setEditing({ title: '', category: 'Certification', issuer: '', date_label: '', sort_order: items.length, is_visible: true })
            }
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Certification</span>
          </button>
        }
      />

      <div className="space-y-3">
        {items.map((item) => (
          <div key={item.id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0B1120] p-5">
            <div>
              <h3 className="font-display text-base font-bold text-white">{item.title}</h3>
              <p className="text-xs text-slate-400">{item.category}{item.issuer ? ` · ${item.issuer}` : ''}{item.date_label ? ` · ${item.date_label}` : ''}</p>
            </div>
            <div className="flex items-center gap-1.5">
              <button type="button" onClick={() => setEditing(item)} className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-200 hover:border-teal-400 cursor-pointer"><Edit3 className="h-4 w-4" /></button>
              <button
                type="button"
                onClick={async () => {
                  if (await askConfirm({ title: `Delete "${item.title}"?`, description: 'This removes the certification.', confirmLabel: 'Delete', destructive: true })) {
                    await api.delete(`/api/admin/certifications/${item.id}`);
                    notifySuccess('Certification deleted');
                    await load();
                  }
                }}
                className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-rose-400 hover:border-rose-500 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form onSubmit={(e) => void save(e)} className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-800 bg-[#0B1120] p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-display text-lg font-bold text-white">{editing.id ? 'Edit Certification' : 'Add Certification'}</h2>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-white cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <FieldLabel label="Title" required>
              <input type="text" required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className={inputClass} />
            </FieldLabel>
            <FieldLabel label="Category" required>
              <input type="text" required value={editing.category} onChange={(e) => setEditing({ ...editing, category: e.target.value })} className={inputClass} />
            </FieldLabel>
            <div className="grid grid-cols-2 gap-3">
              <FieldLabel label="Issuer">
                <input type="text" value={editing.issuer} onChange={(e) => setEditing({ ...editing, issuer: e.target.value })} className={inputClass} />
              </FieldLabel>
              <FieldLabel label="Date">
                <input type="text" value={editing.date_label} onChange={(e) => setEditing({ ...editing, date_label: e.target.value })} className={inputClass} />
              </FieldLabel>
            </div>
            <ToggleSwitch checked={editing.is_visible} onChange={(is_visible) => setEditing({ ...editing, is_visible })} label="Visible on Public Portfolio" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-200 cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 5. SERVICES MANAGER
// ============================================================================
export function ServicesManagerPage() {
  const { notifyError, notifySuccess, askConfirm } = useAdmin();
  const [items, setItems] = useState<ServiceItem[]>([]);
  const [editing, setEditing] = useState<(Omit<ServiceItem, 'id' | 'created_at' | 'updated_at'> & { id?: string }) | null>(null);

  const load = async () => {
    try {
      setItems(await api.get<ServiceItem[]>('/api/admin/services'));
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to load services');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editing.id) await api.put(`/api/admin/services/${editing.id}`, editing);
    else await api.post('/api/admin/services', editing);
    notifySuccess('Service saved');
    setEditing(null);
    await load();
  };

  const reorder = async (index: number, delta: -1 | 1) => {
    const target = index + delta;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setItems(next);
    await api.put('/api/admin/services/reorder', { ids: next.map((n) => n.id) });
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Services"
        description="Offerings and advisory capabilities displayed on your portfolio when visible."
        actions={
          <button
            type="button"
            onClick={() => setEditing({ title: '', description: '', icon_url: '', sort_order: items.length, is_visible: true })}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Service</span>
          </button>
        }
      />

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0B1120] p-12 text-center text-sm text-slate-400">
          No services added yet. Add a service to showcase it dynamically on your public site.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item, idx) => (
            <div key={item.id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0B1120] p-5">
              <div>
                <h3 className="font-display text-base font-bold text-white">{item.title}</h3>
                <p className="mt-1 text-xs text-slate-400">{item.description}</p>
              </div>
              <div className="flex items-center gap-1.5">
                <button type="button" onClick={() => void reorder(idx, -1)} className="rounded p-2 text-slate-400 hover:bg-slate-800 cursor-pointer"><ArrowUp className="h-4 w-4" /></button>
                <button type="button" onClick={() => void reorder(idx, 1)} className="rounded p-2 text-slate-400 hover:bg-slate-800 cursor-pointer"><ArrowDown className="h-4 w-4" /></button>
                <button type="button" onClick={() => setEditing(item)} className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-200 hover:border-teal-400 cursor-pointer"><Edit3 className="h-4 w-4" /></button>
                <button
                  type="button"
                  onClick={async () => {
                    if (await askConfirm({ title: `Delete "${item.title}"?`, description: 'This removes the service.', confirmLabel: 'Delete', destructive: true })) {
                      await api.delete(`/api/admin/services/${item.id}`);
                      notifySuccess('Service deleted');
                      await load();
                    }
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-rose-400 hover:border-rose-500 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form onSubmit={(e) => void save(e)} className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-800 bg-[#0B1120] p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-display text-lg font-bold text-white">{editing.id ? 'Edit Service' : 'Add Service'}</h2>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-white cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <FieldLabel label="Service Title" required>
              <input type="text" required value={editing.title} onChange={(e) => setEditing({ ...editing, title: e.target.value })} className={inputClass} />
            </FieldLabel>
            <FieldLabel label="Description">
              <textarea rows={3} value={editing.description} onChange={(e) => setEditing({ ...editing, description: e.target.value })} className={inputClass} />
            </FieldLabel>
            <MediaUploadField label="Icon Image (Optional)" value={editing.icon_url} onChange={(url) => setEditing({ ...editing, icon_url: url })} />
            <ToggleSwitch checked={editing.is_visible} onChange={(is_visible) => setEditing({ ...editing, is_visible })} label="Visible on Public Portfolio" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-200 cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer">Save Service</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 6. TESTIMONIALS MANAGER
// ============================================================================
export function TestimonialsManagerPage() {
  const { notifyError, notifySuccess, askConfirm } = useAdmin();
  const [items, setItems] = useState<TestimonialItem[]>([]);
  const [editing, setEditing] = useState<(Omit<TestimonialItem, 'id' | 'created_at' | 'updated_at'> & { id?: string }) | null>(null);

  const load = async () => {
    try {
      setItems(await api.get<TestimonialItem[]>('/api/admin/testimonials'));
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to load testimonials');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    if (editing.id) await api.put(`/api/admin/testimonials/${editing.id}`, editing);
    else await api.post('/api/admin/testimonials', editing);
    notifySuccess('Testimonial saved');
    setEditing(null);
    await load();
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Testimonials"
        description="Publish verified client or mentor endorsements."
        actions={
          <button
            type="button"
            onClick={() =>
              setEditing({ client_name: '', designation: '', testimonial_text: '', client_image_url: '', is_published: false, sort_order: items.length })
            }
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Testimonial</span>
          </button>
        }
      />

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0B1120] p-12 text-center text-sm text-slate-400">
          No testimonials added yet. Published testimonials appear cleanly on the portfolio.
        </div>
      ) : (
        <div className="space-y-3">
          {items.map((item) => (
            <div key={item.id} className="flex items-center justify-between gap-4 rounded-xl border border-slate-800 bg-[#0B1120] p-5">
              <div className="flex items-center gap-3">
                {item.client_image_url && <img src={item.client_image_url} alt="" className="h-10 w-10 rounded-full object-cover" />}
                <div>
                  <h3 className="font-display text-base font-bold text-white">{item.client_name}</h3>
                  <p className="text-xs text-slate-400">{item.designation} · {item.is_published ? 'Published' : 'Draft'}</p>
                </div>
              </div>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={async () => {
                    await api.put(`/api/admin/testimonials/${item.id}`, { ...item, is_published: !item.is_published });
                    await load();
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
                >
                  {item.is_published ? 'Unpublish' : 'Publish'}
                </button>
                <button type="button" onClick={() => setEditing(item)} className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-slate-200 cursor-pointer"><Edit3 className="h-4 w-4" /></button>
                <button
                  type="button"
                  onClick={async () => {
                    if (await askConfirm({ title: `Delete testimonial from "${item.client_name}"?`, description: 'This permanently deletes it.', confirmLabel: 'Delete', destructive: true })) {
                      await api.delete(`/api/admin/testimonials/${item.id}`);
                      notifySuccess('Testimonial deleted');
                      await load();
                    }
                  }}
                  className="rounded-lg border border-slate-700 bg-slate-900 p-2 text-rose-400 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {editing && (
        <div role="dialog" aria-modal="true" className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm">
          <form onSubmit={(e) => void save(e)} className="w-full max-w-lg space-y-4 rounded-2xl border border-slate-800 bg-[#0B1120] p-6">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h2 className="font-display text-lg font-bold text-white">{editing.id ? 'Edit Testimonial' : 'Add Testimonial'}</h2>
              <button type="button" onClick={() => setEditing(null)} className="text-slate-400 hover:text-white cursor-pointer"><X className="h-5 w-5" /></button>
            </div>
            <FieldLabel label="Client / Endorser Name" required>
              <input type="text" required value={editing.client_name} onChange={(e) => setEditing({ ...editing, client_name: e.target.value })} className={inputClass} />
            </FieldLabel>
            <FieldLabel label="Designation & Organization">
              <input type="text" value={editing.designation} onChange={(e) => setEditing({ ...editing, designation: e.target.value })} className={inputClass} />
            </FieldLabel>
            <FieldLabel label="Testimonial Quote" required>
              <textarea required rows={4} value={editing.testimonial_text} onChange={(e) => setEditing({ ...editing, testimonial_text: e.target.value })} className={inputClass} />
            </FieldLabel>
            <MediaUploadField label="Client Avatar (Optional)" value={editing.client_image_url} onChange={(url) => setEditing({ ...editing, client_image_url: url })} />
            <ToggleSwitch checked={editing.is_published} onChange={(is_published) => setEditing({ ...editing, is_published })} label="Published Live" />
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setEditing(null)} className="rounded-lg border border-slate-700 px-4 py-2 text-xs text-slate-200 cursor-pointer">Cancel</button>
              <button type="submit" className="rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
