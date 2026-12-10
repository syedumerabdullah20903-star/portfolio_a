import {
  Check,
  Copy,
  FileText,
  Loader2,
  MailOpen,
  Plus,
  Save,
  Trash2,
  Upload,
} from 'lucide-react';
import { useEffect, useRef, useState, type FormEvent } from 'react';
import { api, uploadMediaWithProgress } from '../../lib/api';
import type {
  ContactSettingsData,
  ContactSubmissionItem,
  GlobalSettingsData,
  MediaItem,
  ResumeSettingsData,
} from '../../types/cms';
import { useAdmin } from '../AdminContext';
import {
  AdminPageHeader,
  AdminSectionCard,
  FieldLabel,
  inputClass,
  ToggleSwitch,
} from '../components/AdminUI';
import { MediaUploadField } from '../components/MediaUploadField';

// ============================================================================
// 1. CONTACT & INBOX MANAGER
// ============================================================================
export function ContactManagerPage() {
  const { notifyError, notifySuccess, setIsDirty } = useAdmin();
  const [form, setForm] = useState<ContactSettingsData | null>(null);
  const [submissions, setSubmissions] = useState<ContactSubmissionItem[]>([]);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [c, s] = await Promise.all([
        api.get<ContactSettingsData>('/api/admin/contact'),
        api.get<ContactSubmissionItem[]>('/api/admin/submissions'),
      ]);
      setForm(c);
      setSubmissions(s);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to load contact settings');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      setForm(await api.put<ContactSettingsData>('/api/admin/contact', form));
      setIsDirty(false);
      notifySuccess('Contact settings saved');
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to save contact settings');
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="py-12 text-center text-sm text-slate-400">Loading Contact settings...</div>;

  return (
    <div className="space-y-8">
      <form onSubmit={(e) => void save(e)} className="space-y-6">
        <AdminPageHeader
          title="Contact & Inquiries"
          description="Update public contact channels, social links, contact form labels, and review visitor messages."
          actions={
            <button
              type="submit"
              disabled={saving}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              <span>Save Contact</span>
            </button>
          }
        />

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-6 lg:col-span-7">
            <AdminSectionCard title="Contact Information">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldLabel label="Kicker">
                  <input type="text" value={form.kicker} onChange={(e) => { setIsDirty(true); setForm({ ...form, kicker: e.target.value }); }} className={inputClass} />
                </FieldLabel>
                <FieldLabel label="Section Heading" required>
                  <input type="text" required value={form.heading} onChange={(e) => { setIsDirty(true); setForm({ ...form, heading: e.target.value }); }} className={inputClass} />
                </FieldLabel>
                <FieldLabel label="Email" required>
                  <input type="email" required value={form.email} onChange={(e) => { setIsDirty(true); setForm({ ...form, email: e.target.value }); }} className={inputClass} />
                </FieldLabel>
                <FieldLabel label="Phone">
                  <input type="text" value={form.phone} onChange={(e) => { setIsDirty(true); setForm({ ...form, phone: e.target.value }); }} className={inputClass} />
                </FieldLabel>
                <FieldLabel label="Location">
                  <input type="text" value={form.location} onChange={(e) => { setIsDirty(true); setForm({ ...form, location: e.target.value }); }} className={inputClass} />
                </FieldLabel>
                <FieldLabel label="LinkedIn URL">
                  <input type="url" value={form.linkedin_url} onChange={(e) => { setIsDirty(true); setForm({ ...form, linkedin_url: e.target.value }); }} className={inputClass} />
                </FieldLabel>
                <FieldLabel label="GitHub URL">
                  <input type="url" value={form.github_url} onChange={(e) => { setIsDirty(true); setForm({ ...form, github_url: e.target.value }); }} className={inputClass} />
                </FieldLabel>
              </div>
              <div className="mt-4">
                <FieldLabel label="Description">
                  <textarea rows={2} value={form.description} onChange={(e) => { setIsDirty(true); setForm({ ...form, description: e.target.value }); }} className={inputClass} />
                </FieldLabel>
              </div>
            </AdminSectionCard>
          </div>

          <div className="space-y-6 lg:col-span-5">
            <AdminSectionCard title="Contact Form Settings">
              <div className="space-y-3">
                <ToggleSwitch
                  checked={form.is_visible}
                  onChange={(is_visible) => { setIsDirty(true); setForm({ ...form, is_visible }); }}
                  label="Show Contact Section"
                />
                <ToggleSwitch
                  checked={form.show_contact_form}
                  onChange={(show_contact_form) => { setIsDirty(true); setForm({ ...form, show_contact_form }); }}
                  label="Enable Interactive Contact Form"
                />
                <FieldLabel label="Form Heading">
                  <input type="text" value={form.contact_form_heading} onChange={(e) => { setIsDirty(true); setForm({ ...form, contact_form_heading: e.target.value }); }} className={inputClass} />
                </FieldLabel>
                <FieldLabel label="Message Placeholder">
                  <input type="text" value={form.contact_form_message_placeholder} onChange={(e) => { setIsDirty(true); setForm({ ...form, contact_form_message_placeholder: e.target.value }); }} className={inputClass} />
                </FieldLabel>
              </div>
            </AdminSectionCard>
          </div>
        </div>
      </form>

      <AdminSectionCard title={`Visitor Messages (${submissions.length})`} description="Direct messages submitted via the public Contact form.">
        {submissions.length === 0 ? (
          <p className="py-8 text-center text-sm text-slate-500">No messages received yet.</p>
        ) : (
          <div className="divide-y divide-slate-800">
            {submissions.map((msg) => (
              <div key={msg.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-start sm:justify-between">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-semibold text-white">{msg.name}</span>
                    <span className="text-slate-400">({msg.email})</span>
                    {!msg.is_read && <span className="font-mono text-[#00FFA3]">Unread</span>}
                  </div>
                  {msg.subject && <p className="text-xs font-medium text-teal-300">{msg.subject}</p>}
                  <p className="text-sm text-slate-300">{msg.message}</p>
                  <p className="font-mono text-[11px] text-slate-500">{new Date(msg.created_at).toLocaleString()}</p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={async () => {
                      await api.patch(`/api/admin/submissions/${msg.id}`, { is_read: !msg.is_read });
                      await load();
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 px-3 py-1.5 text-xs text-slate-200 cursor-pointer"
                  >
                    <MailOpen className="h-3.5 w-3.5" />
                    <span>{msg.is_read ? 'Mark Unread' : 'Mark Read'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.delete(`/api/admin/submissions/${msg.id}`);
                      await load();
                    }}
                    className="rounded-lg border border-slate-700 p-1.5 text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </AdminSectionCard>
    </div>
  );
}

// ============================================================================
// 2. RESUME / CV MANAGER
// ============================================================================
export function ResumeManagerPage() {
  const { notifyError, notifySuccess, askConfirm } = useAdmin();
  const [form, setForm] = useState<ResumeSettingsData | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get<ResumeSettingsData>('/api/admin/resume')
      .then(setForm)
      .catch((err) => notifyError(err instanceof Error ? err.message : 'Failed to load resume'));
  }, [notifyError]);

  const save = async (next: ResumeSettingsData) => {
    setSaving(true);
    try {
      const saved = await api.put<ResumeSettingsData>('/api/admin/resume', next);
      setForm(saved);
      notifySuccess('Resume settings updated');
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Save failed');
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="py-12 text-center text-sm text-slate-400">Loading Resume settings...</div>;

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save(form);
      }}
      className="space-y-6"
    >
      <AdminPageHeader
        title="Resume / CV Management"
        description="Upload a PDF CV, customize the download button label, and toggle public availability."
        actions={
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Save Resume</span>
          </button>
        }
      />

      <AdminSectionCard title="CV Document & Display">
        <div className="space-y-5 max-w-2xl">
          <MediaUploadField
            label="Resume PDF File"
            accept="application/pdf"
            allowPdfOnly
            value={form.file_url}
            onChange={(url, meta) =>
              setForm({
                ...form,
                file_url: url,
                file_name: meta?.original_name || form.file_name || 'resume.pdf',
                media_id: meta?.id || form.media_id,
                is_visible: url ? true : form.is_visible,
              })
            }
          />

          <FieldLabel label="Download Button Text" required>
            <input
              type="text"
              required
              value={form.button_text}
              onChange={(e) => setForm({ ...form, button_text: e.target.value })}
              className={inputClass}
            />
          </FieldLabel>

          <ToggleSwitch
            checked={form.is_visible}
            onChange={(is_visible) => setForm({ ...form, is_visible })}
            label="Show Resume Download Button on Portfolio"
          />

          {form.file_url && (
            <button
              type="button"
              onClick={async () => {
                if (
                  await askConfirm({
                    title: 'Remove current Resume PDF?',
                    description: 'This clears the attached resume and hides the download button.',
                    confirmLabel: 'Remove Resume',
                    destructive: true,
                  })
                ) {
                  if (form.media_id) {
                    try {
                      await api.delete(`/api/admin/media/${form.media_id}`);
                    } catch {
                      // Media may already be deleted
                    }
                  }
                  await save({
                    file_url: '',
                    file_name: '',
                    media_id: null,
                    button_text: form.button_text,
                    is_visible: false,
                  });
                }
              }}
              className="inline-flex items-center gap-1.5 rounded-lg border border-rose-500/40 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-950/40 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Delete Current Resume</span>
            </button>
          )}
        </div>
      </AdminSectionCard>
    </form>
  );
}

// ============================================================================
// 3. MEDIA LIBRARY
// ============================================================================
export function MediaLibraryPage() {
  const { notifyError, notifySuccess, askConfirm } = useAdmin();
  const [items, setItems] = useState<MediaItem[]>([]);
  const [filter, setFilter] = useState<'all' | 'image' | 'pdf' | 'video'>('all');
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const load = async () => {
    try {
      setItems(await api.get<MediaItem[]>('/api/admin/media'));
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to load media');
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleUpload = async (file: File | undefined) => {
    if (!file) return;
    setUploading(true);
    setProgress(0);
    try {
      const created = await uploadMediaWithProgress(file, file.name, setProgress);
      notifySuccess(`Uploaded ${created.original_name}`);
      await load();
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const filtered = items.filter((i) => (filter === 'all' ? true : i.media_type === filter));

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Media Library"
        description="Upload images, videos, and PDFs (max 10 MB) to persistent storage."
        actions={
          <>
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/gif,image/x-icon,video/mp4,video/webm,application/pdf"
              onChange={(e) => void handleUpload(e.target.files?.[0])}
              className="hidden"
            />
            <button
              type="button"
              disabled={uploading}
              onClick={() => fileRef.current?.click()}
              className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
            >
              {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
              <span>{uploading ? `Uploading ${progress}%` : 'Upload Media'}</span>
            </button>
          </>
        }
      />

      {uploading && (
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-800">
          <div className="h-full bg-[#00FFA3] transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}

      <div className="flex items-center gap-1.5">
        {(['all', 'image', 'pdf', 'video'] as const).map((tab) => (
          <button
            key={tab}
            type="button"
            onClick={() => setFilter(tab)}
            className={`rounded-lg px-3 py-1.5 text-xs font-medium uppercase cursor-pointer ${
              filter === tab ? 'bg-teal-500/20 text-[#00FFA3]' : 'bg-[#0B1120] text-slate-400 hover:text-white'
            }`}
          >
            {tab}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0B1120] p-12 text-center text-sm text-slate-400">
          No media assets uploaded yet.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
          {filtered.map((item) => (
            <div key={item.id} className="flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-[#0B1120]">
              {item.media_type === 'image' ? (
                <img src={item.url} alt={item.alt_text || item.original_name} className="h-40 w-full object-cover bg-slate-950" />
              ) : item.media_type === 'video' ? (
                <video src={item.url} controls className="h-40 w-full bg-slate-950 object-cover" />
              ) : (
                <div className="flex h-40 w-full flex-col items-center justify-center gap-2 bg-slate-950 text-teal-400">
                  <FileText className="h-10 w-10" />
                  <span className="font-mono text-xs">PDF Document</span>
                </div>
              )}
              <div className="flex flex-1 flex-col justify-between gap-3 p-3.5">
                <div>
                  <p className="truncate text-sm font-medium text-white">{item.original_name}</p>
                  <p className="font-mono text-[11px] text-slate-500">
                    {(item.size_bytes / 1024).toFixed(1)} KB · {item.storage_provider}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      await navigator.clipboard?.writeText(item.url);
                      setCopiedId(item.id);
                      setTimeout(() => setCopiedId(null), 1800);
                    }}
                    className="inline-flex flex-1 items-center justify-center gap-1 rounded-lg border border-slate-700 bg-slate-900 py-1.5 text-xs text-slate-200 cursor-pointer"
                  >
                    {copiedId === item.id ? <Check className="h-3.5 w-3.5 text-[#00FFA3]" /> : <Copy className="h-3.5 w-3.5" />}
                    <span>{copiedId === item.id ? 'Copied' : 'Copy URL'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      if (await askConfirm({ title: `Delete "${item.original_name}"?`, description: 'Ensure no live section still references this URL.', confirmLabel: 'Delete Asset', destructive: true })) {
                        await api.delete(`/api/admin/media/${item.id}`);
                        notifySuccess('Media deleted');
                        await load();
                      }
                    }}
                    className="rounded-lg border border-slate-700 bg-slate-900 p-1.5 text-rose-400 hover:border-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ============================================================================
// 4. GLOBAL WEBSITE & SEO SETTINGS
// ============================================================================
export function GlobalSettingsPage() {
  const { notifyError, notifySuccess, setIsDirty } = useAdmin();
  const [form, setForm] = useState<GlobalSettingsData | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    api
      .get<GlobalSettingsData>('/api/admin/settings')
      .then(setForm)
      .catch((err) => notifyError(err instanceof Error ? err.message : 'Failed to load settings'));
  }, [notifyError]);

  const update = (patch: Partial<GlobalSettingsData>) => {
    setIsDirty(true);
    setForm((prev) => (prev ? { ...prev, ...patch } : prev));
  };

  const save = async (e: FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setSaving(true);
    try {
      setForm(await api.put<GlobalSettingsData>('/api/admin/settings', form));
      setIsDirty(false);
      notifySuccess('Global website & SEO settings saved');
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to save settings');
    } finally {
      setSaving(false);
    }
  };

  if (!form) return <div className="py-12 text-center text-sm text-slate-400">Loading Global Settings...</div>;

  return (
    <form onSubmit={(e) => void save(e)} className="space-y-6">
      <AdminPageHeader
        title="Global & SEO Settings"
        description="Manage site metadata, branding, navigation links, footer, announcement banner, and section visibility."
        actions={
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Save All Settings</span>
          </button>
        }
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-6 lg:col-span-7">
          <AdminSectionCard title="Website Identity & Branding">
            <div className="space-y-4">
              <FieldLabel label="Website Title" required>
                <input type="text" required value={form.website_title} onChange={(e) => update({ website_title: e.target.value })} className={inputClass} />
              </FieldLabel>
              <FieldLabel label="Website Description">
                <textarea rows={2} value={form.website_description} onChange={(e) => update({ website_description: e.target.value })} className={inputClass} />
              </FieldLabel>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldLabel label="Profile / Brand Name" required>
                  <input type="text" required value={form.profile_name} onChange={(e) => update({ profile_name: e.target.value })} className={inputClass} />
                </FieldLabel>
                <FieldLabel label="Profile Location">
                  <input type="text" value={form.profile_location} onChange={(e) => update({ profile_location: e.target.value })} className={inputClass} />
                </FieldLabel>
              </div>
              <MediaUploadField label="Logo Image" value={form.logo_url} onChange={(url) => update({ logo_url: url })} />
              <MediaUploadField label="Favicon" value={form.favicon_url} onChange={(url) => update({ favicon_url: url })} />
            </div>
          </AdminSectionCard>

          <AdminSectionCard title="SEO & Open Graph Metadata">
            <div className="space-y-4">
              <FieldLabel label="SEO Title">
                <input type="text" value={form.seo_title} onChange={(e) => update({ seo_title: e.target.value })} className={inputClass} />
              </FieldLabel>
              <FieldLabel label="SEO Meta Description">
                <textarea rows={2} value={form.seo_description} onChange={(e) => update({ seo_description: e.target.value })} className={inputClass} />
              </FieldLabel>
              <MediaUploadField label="Open Graph Social Share Image" value={form.og_image_url} onChange={(url) => update({ og_image_url: url })} />
              <FieldLabel label="Canonical URL">
                <input type="url" value={form.canonical_url} onChange={(e) => update({ canonical_url: e.target.value })} className={inputClass} />
              </FieldLabel>
            </div>
          </AdminSectionCard>

          <AdminSectionCard title="Navigation Links">
            <div className="space-y-3">
              {form.navigation_links.map((nav, idx) => (
                <div key={nav.id} className="flex flex-wrap items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 p-2.5">
                  <input
                    type="text"
                    value={nav.label}
                    placeholder="Label"
                    onChange={(e) => {
                      const next = [...form.navigation_links];
                      next[idx] = { ...next[idx], label: e.target.value };
                      update({ navigation_links: next });
                    }}
                    className={`${inputClass} sm:w-36`}
                  />
                  <input
                    type="text"
                    value={nav.href}
                    placeholder="#section or /path"
                    onChange={(e) => {
                      const next = [...form.navigation_links];
                      next[idx] = { ...next[idx], href: e.target.value };
                      update({ navigation_links: next });
                    }}
                    className={`${inputClass} flex-1`}
                  />
                  <button
                    type="button"
                    onClick={() => {
                      const next = [...form.navigation_links];
                      next[idx] = { ...next[idx], is_visible: !next[idx].is_visible };
                      update({ navigation_links: next });
                    }}
                    className={`rounded-lg px-2.5 py-2 text-xs font-medium cursor-pointer ${
                      nav.is_visible ? 'bg-teal-500/20 text-[#00FFA3]' : 'bg-slate-800 text-slate-400'
                    }`}
                  >
                    {nav.is_visible ? 'Visible' : 'Hidden'}
                  </button>
                  <button
                    type="button"
                    onClick={() => update({ navigation_links: form.navigation_links.filter((_, i) => i !== idx) })}
                    className="p-2 text-rose-400 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
              <button
                type="button"
                onClick={() =>
                  update({
                    navigation_links: [
                      ...form.navigation_links,
                      { id: `nav-${Date.now()}`, label: 'Section', href: '#hero', is_visible: true, sort_order: form.navigation_links.length },
                    ],
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs text-slate-200 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Nav Link</span>
              </button>
            </div>
          </AdminSectionCard>

          <AdminSectionCard title="Footer & Announcement Banner">
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldLabel label="Footer Text">
                  <input type="text" value={form.footer_text} onChange={(e) => update({ footer_text: e.target.value })} className={inputClass} />
                </FieldLabel>
                <FieldLabel label="Copyright Text">
                  <input type="text" value={form.copyright_text} onChange={(e) => update({ copyright_text: e.target.value })} className={inputClass} />
                </FieldLabel>
              </div>
              <ToggleSwitch
                checked={form.announcement_banner.enabled}
                onChange={(enabled) => update({ announcement_banner: { ...form.announcement_banner, enabled } })}
                label="Enable Top Announcement Banner"
              />
              {form.announcement_banner.enabled && (
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <FieldLabel label="Banner Message">
                    <input type="text" value={form.announcement_banner.text} onChange={(e) => update({ announcement_banner: { ...form.announcement_banner, text: e.target.value } })} className={inputClass} />
                  </FieldLabel>
                  <FieldLabel label="Link Text">
                    <input type="text" value={form.announcement_banner.link_text} onChange={(e) => update({ announcement_banner: { ...form.announcement_banner, link_text: e.target.value } })} className={inputClass} />
                  </FieldLabel>
                  <FieldLabel label="Link URL">
                    <input type="text" value={form.announcement_banner.link_url} onChange={(e) => update({ announcement_banner: { ...form.announcement_banner, link_url: e.target.value } })} className={inputClass} />
                  </FieldLabel>
                </div>
              )}
            </div>
          </AdminSectionCard>
        </div>

        <div className="space-y-6 lg:col-span-5">
          <AdminSectionCard title="Section Visibility">
            <div className="space-y-2">
              {(
                [
                  ['hero', 'Hero Section'],
                  ['about', 'About Section'],
                  ['visualizations', '3D Data Visualizations'],
                  ['projects', 'Projects Showcase'],
                  ['experience', 'Experience Section'],
                  ['education', 'Education Section'],
                  ['certifications', 'Certifications Section'],
                  ['skills', 'Skills & Interests'],
                  ['services', 'Services Section'],
                  ['testimonials', 'Testimonials Section'],
                  ['resume', 'Resume Download'],
                  ['contact', 'Contact Section'],
                ] as const
              ).map(([key, label]) => (
                <ToggleSwitch
                  key={key}
                  checked={form.section_visibility[key]}
                  onChange={(val) =>
                    update({
                      section_visibility: { ...form.section_visibility, [key]: val },
                    })
                  }
                  label={label}
                />
              ))}
            </div>
          </AdminSectionCard>

          <AdminSectionCard title="Social & Default Media">
            <div className="space-y-3">
              <FieldLabel label="LinkedIn URL">
                <input type="url" value={form.social_urls.linkedin} onChange={(e) => update({ social_urls: { ...form.social_urls, linkedin: e.target.value } })} className={inputClass} />
              </FieldLabel>
              <FieldLabel label="GitHub URL">
                <input type="url" value={form.social_urls.github} onChange={(e) => update({ social_urls: { ...form.social_urls, github: e.target.value } })} className={inputClass} />
              </FieldLabel>
              <FieldLabel label="Personal Website">
                <input type="url" value={form.social_urls.website} onChange={(e) => update({ social_urls: { ...form.social_urls, website: e.target.value } })} className={inputClass} />
              </FieldLabel>
              <MediaUploadField label="Default Project Cover" value={form.default_project_image_url} onChange={(url) => update({ default_project_image_url: url })} />
              <MediaUploadField label="Default Avatar" value={form.default_avatar_url} onChange={(url) => update({ default_avatar_url: url })} />
            </div>
          </AdminSectionCard>
        </div>
      </div>
    </form>
  );
}

// ============================================================================
// 5. ADMIN PROFILE & PASSWORD SETTINGS
// ============================================================================
export function AdminProfilePage() {
  const { user, refreshAuth, notifyError, notifySuccess } = useAdmin();
  const [name, setName] = useState(user?.name || '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatar_url || '');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [saving, setSaving] = useState(false);

  const save = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await api.put('/api/admin/profile', {
        name,
        avatar_url: avatarUrl,
        current_password: currentPassword || undefined,
        new_password: newPassword || undefined,
      });
      setCurrentPassword('');
      setNewPassword('');
      await refreshAuth();
      notifySuccess('Account profile updated');
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to update profile');
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={(e) => void save(e)} className="space-y-6 max-w-2xl">
      <AdminPageHeader
        title="Profile & Security"
        description="Update your administrator display profile and rotate your password."
        actions={
          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 cursor-pointer"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            <span>Save Account</span>
          </button>
        }
      />

      <AdminSectionCard title="Administrator Account">
        <div className="space-y-4">
          <FieldLabel label="Email">
            <input type="email" disabled value={user?.email || ''} className={`${inputClass} opacity-60`} />
          </FieldLabel>
          <FieldLabel label="Display Name" required>
            <input type="text" required value={name} onChange={(e) => setName(e.target.value)} className={inputClass} />
          </FieldLabel>
          <MediaUploadField label="Admin Avatar" value={avatarUrl} onChange={setAvatarUrl} />
        </div>
      </AdminSectionCard>

      <AdminSectionCard title="Change Password" description="Leave blank to keep your existing password.">
        <div className="space-y-4">
          <FieldLabel label="Current Password">
            <input type="password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} className={inputClass} />
          </FieldLabel>
          <FieldLabel label="New Password" hint="Min 10 characters">
            <input type="password" minLength={10} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} className={inputClass} />
          </FieldLabel>
        </div>
      </AdminSectionCard>
    </form>
  );
}
