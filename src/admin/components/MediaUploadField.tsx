import { FileText, Image as ImageIcon, Loader2, Trash2, Upload, X } from 'lucide-react';
import { useRef, useState } from 'react';
import { api, uploadMediaWithProgress } from '../../lib/api';
import type { MediaItem } from '../../types/cms';
import { useAdmin } from '../AdminContext';
import { inputClass } from './AdminUI';

interface MediaUploadFieldProps {
  label: string;
  value: string;
  onChange: (url: string, meta?: MediaItem) => void;
  accept?: string;
  allowPdfOnly?: boolean;
  hint?: string;
}

export function MediaUploadField({
  label,
  value,
  onChange,
  accept = 'image/jpeg,image/png,image/webp,image/gif,image/x-icon',
  allowPdfOnly = false,
  hint,
}: MediaUploadFieldProps) {
  const { notifyError, notifySuccess } = useAdmin();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [libraryOpen, setLibraryOpen] = useState(false);
  const [libraryItems, setLibraryItems] = useState<MediaItem[]>([]);
  const [loadingLibrary, setLoadingLibrary] = useState(false);

  const handleFileSelect = async (file: File | undefined) => {
    if (!file) return;
    if (allowPdfOnly && file.type !== 'application/pdf') {
      notifyError('Only PDF files are allowed for resume uploads.');
      return;
    }
    setUploading(true);
    setProgress(0);
    try {
      const created = await uploadMediaWithProgress(file, file.name, setProgress);
      onChange(created.url, created);
      notifySuccess(`Uploaded ${created.original_name}`);
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Upload failed');
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const openLibrary = async () => {
    setLibraryOpen(true);
    setLoadingLibrary(true);
    try {
      const items = await api.get<MediaItem[]>('/api/admin/media');
      setLibraryItems(
        allowPdfOnly
          ? items.filter((m) => m.media_type === 'pdf')
          : items.filter((m) => m.media_type === 'image')
      );
    } catch (err) {
      notifyError(err instanceof Error ? err.message : 'Failed to load media library');
    } finally {
      setLoadingLibrary(false);
    }
  };

  const isPdf = allowPdfOnly || value.toLowerCase().endsWith('.pdf');

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-300">{label}</span>
        {hint && <span className="text-[11px] text-slate-500">{hint}</span>}
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <input
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={allowPdfOnly ? 'Upload a PDF or paste URL' : 'Upload image or paste URL'}
          className={inputClass}
        />

        <div className="flex items-center gap-2 shrink-0">
          <input
            ref={fileInputRef}
            type="file"
            accept={accept}
            onChange={(e) => void handleFileSelect(e.target.files?.[0])}
            className="hidden"
          />
          <button
            type="button"
            disabled={uploading}
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg bg-teal-500 px-3.5 py-2 text-xs font-semibold text-slate-950 hover:bg-teal-400 disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            {uploading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
            <span>{uploading ? `${progress}%` : 'Upload'}</span>
          </button>

          <button
            type="button"
            onClick={() => void openLibrary()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-lg border border-slate-700 bg-slate-900 px-3 py-2 text-xs font-medium text-slate-200 hover:border-teal-400 whitespace-nowrap cursor-pointer"
          >
            <ImageIcon className="h-4 w-4" />
            <span>Library</span>
          </button>

          {value && (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Clear selected media"
              className="inline-flex min-h-[42px] min-w-[42px] items-center justify-center rounded-lg border border-slate-700 bg-slate-900 text-slate-400 hover:border-rose-500 hover:text-rose-400 cursor-pointer"
            >
              <Trash2 className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      {uploading && (
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
          <div
            className="h-full bg-[#00FFA3] transition-all duration-150"
            style={{ width: `${progress}%` }}
          />
        </div>
      )}

      {value && !isPdf && (
        <div className="mt-2 flex items-center gap-3 rounded-lg border border-slate-800 bg-slate-950/60 p-2">
          <img
            src={value}
            alt="Preview"
            referrerPolicy="no-referrer"
            className="h-14 w-20 rounded object-cover bg-slate-900"
          />
          <span className="truncate font-mono text-xs text-slate-400">{value}</span>
        </div>
      )}

      {value && isPdf && (
        <div className="mt-2 flex items-center gap-2 rounded-lg border border-slate-800 bg-slate-950/60 px-3 py-2 text-xs text-teal-300">
          <FileText className="h-4 w-4 shrink-0" />
          <a href={value} target="_blank" rel="noopener noreferrer" className="truncate underline">
            Preview current PDF ({value})
          </a>
        </div>
      )}

      {libraryOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-[125] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="flex max-h-[82vh] w-full max-w-3xl flex-col rounded-2xl border border-slate-800 bg-[#0B1120] p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <h3 className="font-display text-lg font-bold text-white">Select from Media Library</h3>
              <button
                type="button"
                onClick={() => setLibraryOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 flex-1 overflow-y-auto">
              {loadingLibrary ? (
                <p className="py-12 text-center text-sm text-slate-400">Loading media library...</p>
              ) : libraryItems.length === 0 ? (
                <p className="py-12 text-center text-sm text-slate-400">
                  No uploaded assets found yet. Use the Upload button to add one.
                </p>
              ) : (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {libraryItems.map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => {
                        onChange(item.url, item);
                        setLibraryOpen(false);
                      }}
                      className="group flex flex-col overflow-hidden rounded-xl border border-slate-800 bg-slate-950 text-left hover:border-teal-400 cursor-pointer"
                    >
                      {item.media_type === 'image' ? (
                        <img
                          src={item.url}
                          alt={item.alt_text || item.original_name}
                          className="h-24 w-full object-cover"
                        />
                      ) : (
                        <div className="flex h-24 w-full items-center justify-center bg-slate-900 text-teal-400">
                          <FileText className="h-8 w-8" />
                        </div>
                      )}
                      <div className="p-2">
                        <p className="truncate text-xs font-medium text-slate-200">
                          {item.original_name}
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
