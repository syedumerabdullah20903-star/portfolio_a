import {
  ArrowDown,
  ArrowUp,
  Edit3,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  Plus,
  Search,
  Star,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { api } from '../../lib/api';
import type { ProjectImageItem, ProjectItem, PublicationStatus } from '../../types/cms';
import { useAdmin } from '../AdminContext';
import {
  AdminPageHeader,
  FieldLabel,
  inputClass,
  StringListEditor,
  ToggleSwitch,
} from '../components/AdminUI';
import { MediaUploadField } from '../components/MediaUploadField';

function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

interface ProjectFormState {
  id?: string;
  title: string;
  slug: string;
  short_description: string;
  full_description: string;
  cover_image_url: string;
  gallery_images: ProjectImageItem[];
  technologies: string[];
  github_url: string;
  live_url: string;
  category: string;
  featured: boolean;
  status: PublicationStatus;
  sort_order: number;
  seo_title: string;
  seo_description: string;
  seo_og_image: string;
}

const EMPTY_FORM = (nextOrder: number): ProjectFormState => ({
  title: '',
  slug: '',
  short_description: '',
  full_description: '',
  cover_image_url: '',
  gallery_images: [],
  technologies: [],
  github_url: '',
  live_url: '',
  category: 'Audit & Risk Analysis',
  featured: false,
  status: 'draft',
  sort_order: nextOrder,
  seo_title: '',
  seo_description: '',
  seo_og_image: '',
});

export function ProjectsManager() {
  const { notifyError, notifySuccess, askConfirm, setIsDirty } = useAdmin();
  const [projects, setProjects] = useState<ProjectItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft'>('all');
  const [sortBy, setSortBy] = useState<'order' | 'updated' | 'title'>('order');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [editing, setEditing] = useState<ProjectFormState | null>(null);
  const [slugLocked, setSlugLocked] = useState(false);
  const [saving, setSaving] = useState(false);

  const loadProjects = async () => {
    setLoading(true);
    try {
      const list = await api.get<ProjectItem[]>('/api/admin/projects');
      setProjects(list);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to load projects');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadProjects();
  }, []);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = projects.filter((p) => {
      if (statusFilter !== 'all' && p.status !== statusFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.technologies.some((t) => t.toLowerCase().includes(q))
      );
    });
    if (sortBy === 'title') {
      return [...list].sort((a, b) => a.title.localeCompare(b.title));
    }
    if (sortBy === 'updated') {
      return [...list].sort((a, b) => b.updated_at.localeCompare(a.updated_at));
    }
    return [...list].sort((a, b) => a.sort_order - b.sort_order);
  }, [projects, search, statusFilter, sortBy]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);

  const openCreate = () => {
    setSlugLocked(false);
    setEditing(EMPTY_FORM(projects.length));
    setIsDirty(true);
  };

  const openEdit = (p: ProjectItem) => {
    setSlugLocked(true);
    setEditing({
      id: p.id,
      title: p.title,
      slug: p.slug,
      short_description: p.short_description,
      full_description: p.full_description,
      cover_image_url: p.cover_image_url,
      gallery_images: p.gallery_images,
      technologies: p.technologies,
      github_url: p.github_url,
      live_url: p.live_url,
      category: p.category,
      featured: p.featured,
      status: p.status,
      sort_order: p.sort_order,
      seo_title: p.seo_title,
      seo_description: p.seo_description,
      seo_og_image: p.seo_og_image,
    });
    setIsDirty(false);
  };

  const closeEditor = async () => {
    setEditing(null);
    setIsDirty(false);
  };

  const saveProject = async (e: FormEvent, overrideStatus?: PublicationStatus) => {
    e.preventDefault();
    if (!editing) return;
    setSaving(true);
    const payload = {
      ...editing,
      status: overrideStatus ?? editing.status,
    };
    try {
      if (editing.id) {
        await api.put<ProjectItem>(`/api/admin/projects/${editing.id}`, payload);
        notifySuccess(`Updated "${payload.title}"`);
      } else {
        await api.post<ProjectItem>('/api/admin/projects', payload);
        notifySuccess(`Created "${payload.title}"`);
      }
      setEditing(null);
      setIsDirty(false);
      await loadProjects();
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to save project');
    } finally {
      setSaving(false);
    }
  };

  const togglePublish = async (p: ProjectItem) => {
    const nextStatus: PublicationStatus = p.status === 'published' ? 'draft' : 'published';
    try {
      await api.put(`/api/admin/projects/${p.id}`, { ...p, status: nextStatus });
      notifySuccess(
        nextStatus === 'published' ? `Published "${p.title}"` : `Moved "${p.title}" to drafts`
      );
      await loadProjects();
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to update status');
    }
  };

  const handleDelete = async (p: ProjectItem) => {
    const confirmed = await askConfirm({
      title: `Delete "${p.title}"?`,
      description: 'This permanently removes the project from the database and public site.',
      confirmLabel: 'Delete Project',
      destructive: true,
    });
    if (!confirmed) return;
    try {
      await api.delete(`/api/admin/projects/${p.id}`);
      notifySuccess(`Deleted "${p.title}"`);
      await loadProjects();
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to delete project');
    }
  };

  const moveOrder = async (indexInAll: number, delta: -1 | 1) => {
    const sorted = [...projects].sort((a, b) => a.sort_order - b.sort_order);
    const targetIdx = indexInAll + delta;
    if (targetIdx < 0 || targetIdx >= sorted.length) return;
    const copy = [...sorted];
    const [moved] = copy.splice(indexInAll, 1);
    copy.splice(targetIdx, 0, moved);
    try {
      await api.put('/api/admin/projects/reorder', { ids: copy.map((c) => c.id) });
      await loadProjects();
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to reorder projects');
    }
  };

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Projects"
        description="Create, edit, publish, and reorder portfolio case studies and research projects."
        actions={
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-teal-300 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Project</span>
          </button>
        }
      />

      {/* Search & Filters */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-800 bg-[#0B1120] p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 max-w-sm">
          <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            placeholder="Search projects by title, category, or tech..."
            className={`${inputClass} pl-9`}
          />
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1 rounded-lg border border-slate-800 bg-slate-950 p-1">
            {(['all', 'published', 'draft'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setStatusFilter(tab);
                  setPage(1);
                }}
                className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors cursor-pointer ${
                  statusFilter === tab
                    ? 'bg-teal-500/20 text-[#00FFA3]'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'order' | 'updated' | 'title')}
            aria-label="Sort projects"
            className="rounded-lg border border-slate-700 bg-slate-950 px-3 py-2 text-xs text-slate-200"
          >
            <option value="order">Sort: Display Order</option>
            <option value="updated">Sort: Recently Updated</option>
            <option value="title">Sort: Title A-Z</option>
          </select>
        </div>
      </div>

      {/* Table / Responsive List */}
      {loading ? (
        <div className="py-12 text-center text-sm text-slate-400">Loading projects...</div>
      ) : paged.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-800 bg-[#0B1120] p-12 text-center">
          <p className="text-sm font-medium text-slate-200">No projects match your view.</p>
          <p className="mt-1 text-xs text-slate-500">
            Add your first research, financial modeling, or software project to publish it live.
          </p>
          <button
            type="button"
            onClick={openCreate}
            className="mt-4 inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-teal-300 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Create Project</span>
          </button>
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-slate-800 bg-[#0B1120]">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-slate-800 bg-slate-950/60 text-xs text-slate-400">
                <tr>
                  <th className="px-4 py-3 font-medium">Project</th>
                  <th className="px-4 py-3 font-medium">Category</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Order</th>
                  <th className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/80">
                {paged.map((p, idx) => (
                  <tr key={p.id} className="hover:bg-slate-900/40">
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-3">
                        {p.cover_image_url ? (
                          <img
                            src={p.cover_image_url}
                            alt={p.title}
                            className="h-10 w-14 shrink-0 rounded object-cover bg-slate-900"
                          />
                        ) : (
                          <div className="h-10 w-14 shrink-0 rounded border border-slate-800 bg-slate-900" />
                        )}
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="truncate font-semibold text-white">{p.title}</p>
                            {p.featured && (
                              <Star className="h-3.5 w-3.5 shrink-0 text-amber-400 fill-amber-400" />
                            )}
                          </div>
                          <p className="truncate font-mono text-xs text-slate-500">/{p.slug}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-300">{p.category}</td>
                    <td className="px-4 py-3">
                      <span
                        className={`text-xs font-medium ${
                          p.status === 'published' ? 'text-[#00FFA3]' : 'text-amber-400'
                        }`}
                      >
                        {p.status === 'published' ? 'Published' : 'Draft'}
                      </span>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => void moveOrder((page - 1) * pageSize + idx, -1)}
                          aria-label="Move up"
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void moveOrder((page - 1) * pageSize + idx, 1)}
                          aria-label="Move down"
                          className="rounded p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => void togglePublish(p)}
                          title={p.status === 'published' ? 'Unpublish to Draft' : 'Publish Live'}
                          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-2.5 text-xs text-slate-200 hover:border-teal-400 cursor-pointer"
                        >
                          {p.status === 'published' ? (
                            <EyeOff className="h-3.5 w-3.5" />
                          ) : (
                            <Eye className="h-3.5 w-3.5" />
                          )}
                          <span className="hidden sm:inline">
                            {p.status === 'published' ? 'Unpublish' : 'Publish'}
                          </span>
                        </button>
                        <button
                          type="button"
                          onClick={() => openEdit(p)}
                          aria-label={`Edit ${p.title}`}
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-200 hover:border-teal-400 cursor-pointer"
                        >
                          <Edit3 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleDelete(p)}
                          aria-label={`Delete ${p.title}`}
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-rose-400 hover:border-rose-500 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="flex items-center justify-between border-t border-slate-800 px-4 py-3 text-xs text-slate-400">
              <span className="tabular-nums">
                Page {page} of {totalPages}
              </span>
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="rounded-lg border border-slate-700 px-3 py-1.5 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Project Editor Modal */}
      {editing && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[110] flex items-center justify-center bg-black/80 p-3 backdrop-blur-sm sm:p-6"
        >
          <form
            onSubmit={(e) => void saveProject(e)}
            className="flex max-h-[92vh] w-full max-w-4xl flex-col rounded-2xl border border-slate-800 bg-[#0B1120] shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-slate-800 px-6 py-4">
              <h2 className="font-display text-lg font-bold text-white">
                {editing.id ? `Edit Project: ${editing.title}` : 'Create New Project'}
              </h2>
              <button
                type="button"
                onClick={() => void closeEditor()}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 space-y-5 overflow-y-auto p-6">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldLabel label="Project Title" required>
                  <input
                    type="text"
                    required
                    value={editing.title}
                    onChange={(e) => {
                      const nextTitle = e.target.value;
                      setIsDirty(true);
                      setEditing((prev) =>
                        prev
                          ? {
                              ...prev,
                              title: nextTitle,
                              slug: slugLocked ? prev.slug : slugify(nextTitle),
                            }
                          : prev
                      );
                    }}
                    className={inputClass}
                  />
                </FieldLabel>

                <FieldLabel label="URL Slug" required hint="Lowercase hyphens">
                  <input
                    type="text"
                    required
                    value={editing.slug}
                    onChange={(e) => {
                      setSlugLocked(true);
                      setIsDirty(true);
                      setEditing({ ...editing, slug: slugify(e.target.value) });
                    }}
                    className={`${inputClass} font-mono`}
                  />
                </FieldLabel>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldLabel label="Category" required>
                  <input
                    type="text"
                    required
                    value={editing.category}
                    onChange={(e) => {
                      setIsDirty(true);
                      setEditing({ ...editing, category: e.target.value });
                    }}
                    className={inputClass}
                  />
                </FieldLabel>

                <FieldLabel label="Publication Status">
                  <select
                    value={editing.status}
                    onChange={(e) => {
                      setIsDirty(true);
                      setEditing({
                        ...editing,
                        status: e.target.value as PublicationStatus,
                      });
                    }}
                    className={inputClass}
                  >
                    <option value="draft">Draft (Private)</option>
                    <option value="published">Published (Live on Portfolio)</option>
                  </select>
                </FieldLabel>
              </div>

              <FieldLabel label="Short Description" required hint="Shown on cards (max 500 chars)">
                <textarea
                  required
                  rows={2}
                  maxLength={500}
                  value={editing.short_description}
                  onChange={(e) => {
                    setIsDirty(true);
                    setEditing({ ...editing, short_description: e.target.value });
                  }}
                  className={inputClass}
                />
              </FieldLabel>

              <FieldLabel label="Full Case Study / Description">
                <textarea
                  rows={5}
                  value={editing.full_description}
                  onChange={(e) => {
                    setIsDirty(true);
                    setEditing({ ...editing, full_description: e.target.value });
                  }}
                  className={inputClass}
                />
              </FieldLabel>

              <MediaUploadField
                label="Cover Image / Thumbnail"
                value={editing.cover_image_url}
                onChange={(url) => {
                  setIsDirty(true);
                  setEditing({ ...editing, cover_image_url: url });
                }}
              />

              {/* Gallery Images */}
              <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-medium text-slate-300">
                    Gallery Images ({editing.gallery_images.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsDirty(true);
                      setEditing({
                        ...editing,
                        gallery_images: [
                          ...editing.gallery_images,
                          {
                            id: `${Date.now()}`,
                            url: '',
                            caption: '',
                            sort_order: editing.gallery_images.length,
                          },
                        ],
                      });
                    }}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-teal-400 cursor-pointer"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Gallery Image</span>
                  </button>
                </div>

                {editing.gallery_images.map((img, gIdx) => (
                  <div
                    key={img.id}
                    className="space-y-2 rounded-lg border border-slate-800 bg-[#0B1120] p-3"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs text-slate-400">Image {gIdx + 1}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setIsDirty(true);
                          setEditing({
                            ...editing,
                            gallery_images: editing.gallery_images.filter((_, i) => i !== gIdx),
                          });
                        }}
                        className="text-xs text-rose-400 hover:underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                    <MediaUploadField
                      label="Image URL"
                      value={img.url}
                      onChange={(url) => {
                        setIsDirty(true);
                        const next = [...editing.gallery_images];
                        next[gIdx] = { ...next[gIdx], url };
                        setEditing({ ...editing, gallery_images: next });
                      }}
                    />
                    <input
                      type="text"
                      placeholder="Optional caption"
                      value={img.caption}
                      onChange={(e) => {
                        setIsDirty(true);
                        const next = [...editing.gallery_images];
                        next[gIdx] = { ...next[gIdx], caption: e.target.value };
                        setEditing({ ...editing, gallery_images: next });
                      }}
                      className={inputClass}
                    />
                  </div>
                ))}
              </div>

              <StringListEditor
                label="Technologies & Tools Used"
                items={editing.technologies}
                placeholder="e.g., Stata, Excel VBA, Risk Matrix, Python"
                onChange={(technologies) => {
                  setIsDirty(true);
                  setEditing({ ...editing, technologies });
                }}
              />

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FieldLabel label="GitHub Repository URL">
                  <input
                    type="url"
                    placeholder="https://github.com/..."
                    value={editing.github_url}
                    onChange={(e) => {
                      setIsDirty(true);
                      setEditing({ ...editing, github_url: e.target.value });
                    }}
                    className={inputClass}
                  />
                </FieldLabel>

                <FieldLabel label="Live Demo / Report URL">
                  <input
                    type="url"
                    placeholder="https://..."
                    value={editing.live_url}
                    onChange={(e) => {
                      setIsDirty(true);
                      setEditing({ ...editing, live_url: e.target.value });
                    }}
                    className={inputClass}
                  />
                </FieldLabel>
              </div>

              <ToggleSwitch
                checked={editing.featured}
                onChange={(featured) => {
                  setIsDirty(true);
                  setEditing({ ...editing, featured });
                }}
                label="Featured Project"
                description="Highlight this project first on the public portfolio."
              />

              {/* Project SEO */}
              <div className="space-y-3 rounded-xl border border-slate-800 bg-slate-950/50 p-4">
                <p className="text-xs font-semibold text-slate-300">Project SEO Metadata</p>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  <FieldLabel label="SEO Title">
                    <input
                      type="text"
                      value={editing.seo_title}
                      onChange={(e) => {
                        setIsDirty(true);
                        setEditing({ ...editing, seo_title: e.target.value });
                      }}
                      className={inputClass}
                    />
                  </FieldLabel>
                  <FieldLabel label="SEO OG Image URL">
                    <input
                      type="text"
                      value={editing.seo_og_image}
                      onChange={(e) => {
                        setIsDirty(true);
                        setEditing({ ...editing, seo_og_image: e.target.value });
                      }}
                      className={inputClass}
                    />
                  </FieldLabel>
                </div>
                <FieldLabel label="SEO Meta Description">
                  <textarea
                    rows={2}
                    maxLength={320}
                    value={editing.seo_description}
                    onChange={(e) => {
                      setIsDirty(true);
                      setEditing({ ...editing, seo_description: e.target.value });
                    }}
                    className={inputClass}
                  />
                </FieldLabel>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-800 px-6 py-4">
              {editing.status === 'published' && editing.slug ? (
                <a
                  href={`/projects/${editing.slug}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs text-teal-400 hover:underline"
                >
                  <span>Preview Live Page</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span className="text-xs text-slate-500">Drafts remain invisible to visitors</span>
              )}

              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => void closeEditor()}
                  className="min-h-[42px] rounded-lg border border-slate-700 bg-slate-900 px-4 py-2 text-xs font-semibold text-slate-200 hover:bg-slate-800 cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={saving}
                  onClick={(e) => void saveProject(e, 'draft')}
                  className="min-h-[42px] rounded-lg border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-white hover:border-teal-400 cursor-pointer"
                >
                  Save as Draft
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  onClick={(e) => void saveProject(e, 'published')}
                  className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-[#00FFA3] px-4 py-2 text-xs font-bold text-slate-950 hover:bg-teal-300 disabled:opacity-60 cursor-pointer"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  <span>Save &amp; Publish</span>
                </button>
              </div>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
