import crypto from 'crypto';
import type { MediaType } from '../src/types/cms.ts';

export type StorageProvider = 'database' | 'vercel_blob' | 'cloudinary';

export function getActiveStorageProvider(): StorageProvider {
  if (process.env.BLOB_READ_WRITE_TOKEN && process.env.BLOB_READ_WRITE_TOKEN.trim().length > 0) {
    return 'vercel_blob';
  }
  if (
    process.env.CLOUDINARY_CLOUD_NAME?.trim() &&
    process.env.CLOUDINARY_API_KEY?.trim() &&
    process.env.CLOUDINARY_API_SECRET?.trim()
  ) {
    return 'cloudinary';
  }
  return 'database';
}

export const MAX_MEDIA_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_MIME_MAP: Record<string, { type: MediaType; ext: string }> = {
  'image/jpeg': { type: 'image', ext: 'jpg' },
  'image/png': { type: 'image', ext: 'png' },
  'image/webp': { type: 'image', ext: 'webp' },
  'image/gif': { type: 'image', ext: 'gif' },
  'image/x-icon': { type: 'image', ext: 'ico' },
  'image/vnd.microsoft.icon': { type: 'image', ext: 'ico' },
  'video/mp4': { type: 'video', ext: 'mp4' },
  'video/webm': { type: 'video', ext: 'webm' },
  'application/pdf': { type: 'pdf', ext: 'pdf' },
};

export function validateMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 4) return false;
  switch (mimeType) {
    case 'image/jpeg':
      return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    case 'image/png':
      return (
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47
      );
    case 'image/gif':
      return buffer.subarray(0, 3).toString('ascii') === 'GIF';
    case 'image/webp':
      return (
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
        buffer.subarray(8, 12).toString('ascii') === 'WEBP'
      );
    case 'image/x-icon':
    case 'image/vnd.microsoft.icon':
      return buffer[0] === 0x00 && buffer[1] === 0x00 && (buffer[2] === 0x01 || buffer[2] === 0x02);
    case 'application/pdf':
      return buffer.subarray(0, 4).toString('ascii') === '%PDF';
    case 'video/mp4':
      return buffer.length >= 8 && buffer.subarray(4, 8).toString('ascii') === 'ftyp';
    case 'video/webm':
      return (
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3
      );
    default:
      return false;
  }
}

export function inspectUploadedFile(
  buffer: Buffer,
  mimeType: string,
  originalName: string
): { valid: true; mediaType: MediaType; safeFilename: string } | { valid: false; error: string } {
  const info = ALLOWED_MIME_MAP[mimeType];
  if (!info) {
    return {
      valid: false,
      error: 'Unsupported file type. Allowed: JPG, PNG, WebP, GIF, ICO, MP4, WebM, PDF.',
    };
  }
  if (buffer.length === 0) {
    return { valid: false, error: 'Uploaded file is empty.' };
  }
  if (buffer.length > MAX_MEDIA_BYTES) {
    return { valid: false, error: 'File exceeds the 10 MB upload limit.' };
  }
  if (!validateMagicBytes(buffer, mimeType)) {
    return {
      valid: false,
      error: 'File content does not match the declared file format.',
    };
  }

  const baseName = originalName
    .replace(/\.[^/.]+$/, '')
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48) || 'asset';
  const suffix = crypto.randomBytes(4).toString('hex');
  return {
    valid: true,
    mediaType: info.type,
    safeFilename: `${baseName}-${suffix}.${info.ext}`,
  };
}

export async function uploadToObjectStorage(params: {
  id: string;
  buffer: Buffer;
  mimeType: string;
  safeFilename: string;
}): Promise<{ provider: StorageProvider; url: string; dataBase64: string | null }> {
  const provider = getActiveStorageProvider();

  if (provider === 'vercel_blob') {
    const token = process.env.BLOB_READ_WRITE_TOKEN!.trim();
    const res = await fetch(`https://blob.vercel-storage.com/portfolio/${params.safeFilename}`, {
      method: 'PUT',
      headers: {
        Authorization: `Bearer ${token}`,
        'x-api-version': '7',
        'content-type': params.mimeType,
        'x-add-random-suffix': '1',
      },
      body: new Uint8Array(params.buffer),
    });
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Vercel Blob upload failed (${res.status}): ${errText}`);
    }
    const json = (await res.json()) as { url: string };
    return { provider: 'vercel_blob', url: json.url, dataBase64: null };
  }

  if (provider === 'cloudinary') {
    const cloudName = process.env.CLOUDINARY_CLOUD_NAME!.trim();
    const apiKey = process.env.CLOUDINARY_API_KEY!.trim();
    const apiSecret = process.env.CLOUDINARY_API_SECRET!.trim();
    const timestamp = Math.floor(Date.now() / 1000).toString();
    const folder = 'portfolio-cms';
    const signatureBase = `folder=${folder}&timestamp=${timestamp}${apiSecret}`;
    const signature = crypto.createHash('sha1').update(signatureBase).digest('hex');

    const form = new FormData();
    form.append(
      'file',
      new Blob([new Uint8Array(params.buffer)], { type: params.mimeType }),
      params.safeFilename
    );
    form.append('api_key', apiKey);
    form.append('timestamp', timestamp);
    form.append('folder', folder);
    form.append('signature', signature);

    const resourceType =
      params.mimeType === 'application/pdf'
        ? 'raw'
        : params.mimeType.startsWith('video/')
          ? 'video'
          : 'image';

    const res = await fetch(
      `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/${resourceType}/upload`,
      { method: 'POST', body: form }
    );
    if (!res.ok) {
      const errText = await res.text().catch(() => '');
      throw new Error(`Cloudinary upload failed (${res.status}): ${errText}`);
    }
    const json = (await res.json()) as { secure_url: string };
    return { provider: 'cloudinary', url: json.secure_url, dataBase64: null };
  }

  // Persistent DB blob fallback (zero temporary disk writes)
  return {
    provider: 'database',
    url: `/api/media/${params.id}/file`,
    dataBase64: params.buffer.toString('base64'),
  };
}

export async function deleteFromObjectStorage(
  provider: string,
  url: string
): Promise<void> {
  if (provider === 'vercel_blob' && process.env.BLOB_READ_WRITE_TOKEN?.trim()) {
    try {
      await fetch('https://blob.vercel-storage.com/delete', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${process.env.BLOB_READ_WRITE_TOKEN.trim()}`,
          'x-api-version': '7',
          'content-type': 'application/json',
        },
        body: JSON.stringify({ urls: [url] }),
      });
    } catch (err) {
      console.error('Failed to delete blob from Vercel Blob:', err);
    }
  }
}
