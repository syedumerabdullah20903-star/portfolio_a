import type { MediaItem } from '../types/cms';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

const DEFAULT_TIMEOUT_MS = 15000;

async function request<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  headers.set('X-Requested-With', 'PortfolioAdmin');
  if (init.body && !(init.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), DEFAULT_TIMEOUT_MS);

  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers,
      credentials: 'include',
      signal: init.signal ?? controller.signal,
    });
  } catch (err) {
    window.clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError('Request timed out. Please check your connection and try again.', 408);
    }
    throw new ApiError('Server connection error. Please check your network and try again.', 0);
  }
  window.clearTimeout(timeoutId);

  const text = await res.text();
  const contentType = res.headers.get('content-type') || '';
  let data: unknown = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!res.ok) {
    if (typeof data === 'object' && data !== null && 'error' in data) {
      throw new ApiError(String((data as { error: unknown }).error), res.status);
    }
    if (
      contentType.includes('text/html') ||
      (typeof text === 'string' && text.trimStart().startsWith('<'))
    ) {
      throw new ApiError(
        `API endpoint returned an unexpected HTML page (${res.status}). Check server or Vercel routing.`,
        res.status
      );
    }
    throw new ApiError(`Request failed (${res.status})`, res.status);
  }

  if (
    contentType.includes('text/html') ||
    (typeof text === 'string' && text.trimStart().startsWith('<!doctype'))
  ) {
    throw new ApiError(
      'API endpoint returned HTML instead of JSON. Verify serverless API routing.',
      502
    );
  }

  return data as T;
}

export const api = {
  get: <T>(url: string) => request<T>(url, { method: 'GET' }),
  post: <T>(url: string, body?: unknown) =>
    request<T>(url, {
      method: 'POST',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  put: <T>(url: string, body?: unknown) =>
    request<T>(url, {
      method: 'PUT',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  patch: <T>(url: string, body?: unknown) =>
    request<T>(url, {
      method: 'PATCH',
      body: body !== undefined ? JSON.stringify(body) : undefined,
    }),
  delete: <T>(url: string) => request<T>(url, { method: 'DELETE' }),
};

export function uploadMediaWithProgress(
  file: File,
  altText: string,
  onProgress: (percent: number) => void
): Promise<MediaItem> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/media/upload');
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-Requested-With', 'PortfolioAdmin');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        onProgress(Math.round((event.loaded / event.total) * 100));
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}');
        if (xhr.status >= 200 && xhr.status < 300) {
          onProgress(100);
          resolve(parsed as MediaItem);
        } else {
          reject(new ApiError(parsed.error || `Upload failed (${xhr.status})`, xhr.status));
        }
      } catch {
        reject(new ApiError(`Upload failed (${xhr.status})`, xhr.status));
      }
    };

    xhr.onerror = () => {
      reject(new ApiError('Network error during file upload', 0));
    };

    const formData = new FormData();
    formData.append('file', file);
    formData.append('alt_text', altText);
    xhr.send(formData);
  });
}
