import { Loader2, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import type { AboutSectionData, HeroSectionData } from '../../types/cms';
import { useAdmin } from '../AdminContext';
import {
  AdminPageHeader,
  AdminSectionCard,
  FieldLabel,
  inputClass,
  StringListEditor,
  ToggleSwitch,
} from '../components/AdminUI';
import { MediaUploadField } from '../components/MediaUploadField';

export function HeroEditorPage() {
  const { notifyError, notifySuccess, setIsDirty } = useAdmin();
  const [form, setForm] = useState<HeroSectionData | null>(null);
  const [initial, setInitial] = useState<HeroSectionData | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get<HeroSectionData>('/api/admin/hero')
      .then((data) => {
        setForm(data);
        setInitial(data);
      })
      .catch((err) => notifyError(err instanceof Error ? err.message : 'Failed to load hero'));
  }, [notifyError]);

  const update = (patch: Partial<HeroSectionData>) => {
    setIsDirty(true);
    setForm((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const saved = await api.put<HeroSectionData>('/api/admin/hero', form);
      setForm(saved);
      setInitial(saved);
      setIsDirty(false);
      notifySuccess('Hero section updated');
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to save hero section');
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (initial) {
      setForm(initial);
      setIsDirty(false);
    }
  };

  if (!form) {
    return <div className="py-12 text-center text-sm text-slate-400">Loading Hero editor...</div>;
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      <AdminPageHeader
        title="Hero Section"
        description="Manage your main above-the-fold headline, introduction, CTAs, social links, and element visibility."
        actions={
          <>
            <button
              type="button"
              onClick={handleCancel}
              className="min-h-[42px] rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-teal-300 disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>Save Hero</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-8">
          <AdminSectionCard title="Copy & Identity">
            <div className="space-y-4">
              <FieldLabel label="Kicker Line">
                <input
                  type="text"
                  value={form.kicker}
                  onChange={(e) => update({ kicker: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>

              <FieldLabel label="Main Heading" required>
                <input
                  type="text"
                  required
                  value={form.heading}
                  onChange={(e) => update({ heading: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>

              <FieldLabel label="Subtitle / Role">
                <input
                  type="text"
                  value={form.subtitle}
                  onChange={(e) => update({ subtitle: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>

              <FieldLabel label="Introduction Summary">
                <textarea
                  rows={4}
                  value={form.introduction}
                  onChange={(e) => update({ introduction: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>

              <MediaUploadField
                label="Hero Profile Image"
                value={form.profile_image_url}
                onChange={(url) => update({ profile_image_url: url })}
              />
            </div>
          </AdminSectionCard>

          <AdminSectionCard title="Calls to Action & Social Links">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <FieldLabel label="Primary CTA Text" required>
                <input
                  type="text"
                  required
                  value={form.primary_cta_text}
                  onChange={(e) => update({ primary_cta_text: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Primary CTA Link" required>
                <input
                  type="text"
                  required
                  value={form.primary_cta_href}
                  onChange={(e) => update({ primary_cta_href: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Secondary CTA Text" required>
                <input
                  type="text"
                  required
                  value={form.secondary_cta_text}
                  onChange={(e) => update({ secondary_cta_text: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="Secondary CTA Link" required>
                <input
                  type="text"
                  required
                  value={form.secondary_cta_href}
                  onChange={(e) => update({ secondary_cta_href: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="LinkedIn URL">
                <input
                  type="url"
                  value={form.linkedin_url}
                  onChange={(e) => update({ linkedin_url: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
              <FieldLabel label="GitHub URL">
                <input
                  type="url"
                  value={form.github_url}
                  onChange={(e) => update({ github_url: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>
            </div>
          </AdminSectionCard>
        </div>

        <div className="lg:col-span-4">
          <AdminSectionCard title="Element Visibility">
            <div className="space-y-2.5">
              <ToggleSwitch
                checked={form.is_visible}
                onChange={(is_visible) => update({ is_visible })}
                label="Show Hero Section"
              />
              <ToggleSwitch
                checked={form.show_subtitle}
                onChange={(show_subtitle) => update({ show_subtitle })}
                label="Show Subtitle"
              />
              <ToggleSwitch
                checked={form.show_introduction}
                onChange={(show_introduction) => update({ show_introduction })}
                label="Show Introduction"
              />
              <ToggleSwitch
                checked={form.show_profile_image}
                onChange={(show_profile_image) => update({ show_profile_image })}
                label="Show Hero Portrait Badge"
              />
              <ToggleSwitch
                checked={form.show_primary_cta}
                onChange={(show_primary_cta) => update({ show_primary_cta })}
                label="Show Primary CTA"
              />
              <ToggleSwitch
                checked={form.show_secondary_cta}
                onChange={(show_secondary_cta) => update({ show_secondary_cta })}
                label="Show Secondary CTA"
              />
              <ToggleSwitch
                checked={form.show_social_links}
                onChange={(show_social_links) => update({ show_social_links })}
                label="Show Social Links"
              />
              <ToggleSwitch
                checked={form.show_scroll_indicator}
                onChange={(show_scroll_indicator) => update({ show_scroll_indicator })}
                label="Show Scroll Indicator"
              />
            </div>
          </AdminSectionCard>
        </div>
      </div>
    </form>
  );
}

export function AboutEditorPage() {
  const { notifyError, notifySuccess, setIsDirty } = useAdmin();
  const [form, setForm] = useState<AboutSectionData | null>(null);
  const [initial, setInitial] = useState<AboutSectionData | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get<AboutSectionData>('/api/admin/about')
      .then((data) => {
        setForm(data);
        setInitial(data);
      })
      .catch((err) => notifyError(err instanceof Error ? err.message : 'Failed to load about section'));
  }, [notifyError]);

  const update = (patch: Partial<AboutSectionData>) => {
    setIsDirty(true);
    setForm((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      const saved = await api.put<AboutSectionData>('/api/admin/about', form);
      setForm(saved);
      setInitial(saved);
      setIsDirty(false);
      notifySuccess('About section updated');
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to save about section');
    } finally {
      setSaving(false);
    }
  };

  if (!form) {
    return <div className="py-12 text-center text-sm text-slate-400">Loading About editor...</div>;
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      <AdminPageHeader
        title="About Section"
        description="Edit your biography, portrait photo, personal details, highlights, and key figures."
        actions={
          <>
            <button
              type="button"
              onClick={() => {
                if (initial) {
                  setForm(initial);
                  setIsDirty(false);
                }
              }}
              className="min-h-[42px] rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
            >
              Reset
            </button>
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-teal-300 disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>Save About</span>
            </button>
          </>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <AdminSectionCard title="Profile Content">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldLabel label="Kicker">
                  <input
                    type="text"
                    value={form.kicker}
                    onChange={(e) => update({ kicker: e.target.value })}
                    className={inputClass}
                  />
                </FieldLabel>
                <FieldLabel label="Heading" required>
                  <input
                    type="text"
                    required
                    value={form.heading}
                    onChange={(e) => update({ heading: e.target.value })}
                    className={inputClass}
                  />
                </FieldLabel>
              </div>

              <FieldLabel label="Description / Biography" required>
                <textarea
                  required
                  rows={5}
                  value={form.description}
                  onChange={(e) => update({ description: e.target.value })}
                  className={inputClass}
                />
              </FieldLabel>

              <MediaUploadField
                label="Profile Portrait Image"
                value={form.profile_image_url}
                onChange={(url) => update({ profile_image_url: url })}
              />

              <StringListEditor
                label="Key Highlights"
                items={form.highlights}
                placeholder="Add a key highlight..."
                onChange={(highlights) => update({ highlights })}
              />
            </div>
          </AdminSectionCard>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <AdminSectionCard title="Visibility">
            <ToggleSwitch
              checked={form.is_visible}
              onChange={(is_visible) => update({ is_visible })}
              label="Show About Section"
              description="Control whether visitors see the About block."
            />
          </AdminSectionCard>

          <AdminSectionCard title="Personal Information Cards">
            <div className="space-y-3">
              {form.personal_info.map((item, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Label"
                    value={item.label}
                    onChange={(e) => {
                      const next = [...form.personal_info];
                      next[idx] = { ...next[idx], label: e.target.value };
                      update({ personal_info: next });
                    }}
                    className={inputClass}
                  />
                  <input
                    type="text"
                    placeholder="Value"
                    value={item.value}
                    onChange={(e) => {
                      const next = [...form.personal_info];
                      next[idx] = { ...next[idx], value: e.target.value };
                      update({ personal_info: next });
                    }}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() =>
                      update({ personal_info: form.personal_info.filter((_, i) => i !== idx) })
                    }
                    className="p-2 text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  update({ personal_info: [...form.personal_info, { label: '', value: '' }] })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-teal-400 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Info Row</span>
              </button>
            </div>
          </AdminSectionCard>

          <AdminSectionCard title="Statistics">
            <div className="space-y-3">
              {form.stats.map((stat, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Metric Value"
                    value={stat.value}
                    onChange={(e) => {
                      const next = [...form.stats];
                      next[idx] = { ...next[idx], value: e.target.value };
                      update({ stats: next });
                    }}
                    className={inputClass}
                  />
                  <input
                    type="text"
                    placeholder="Label"
                    value={stat.label}
                    onChange={(e) => {
                      const next = [...form.stats];
                      next[idx] = { ...next[idx], label: e.target.value };
                      update({ stats: next });
                    }}
                    className={inputClass}
                  />
                  <button
                    type="button"
                    onClick={() => update({ stats: form.stats.filter((_, i) => i !== idx) })}
                    className="p-2 text-slate-400 hover:text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() => update({ stats: [...form.stats, { label: '', value: '' }] })}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-teal-400 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Statistic</span>
              </button>
            </div>
          </AdminSectionCard>
        </div>
      </div>
    </form>
  );
}
