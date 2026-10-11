import { apiUrl, HttpError } from './archive';
import type { Baselines, Config, Run } from './model';
import type { Lang } from './i18n';

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(path), { credentials: 'include', ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } });
  if (!res.ok) throw new HttpError(res.status);
  return res.json() as Promise<T>;
}

export interface FactorySettings { factoryName: string; logoPath: string | null; baselines: Baselines }
export const getFactorySettings = () => req<FactorySettings>('/factory-settings');
export const putFactorySettings = (s: FactorySettings) => req<FactorySettings>('/factory-settings', { method: 'PUT', body: JSON.stringify(s) });

export const LOGO_TYPES = ['image/png', 'image/jpeg', 'image/webp'];
export const LOGO_MAX = 2 * 1024 * 1024;
export const logoUrl = (objectPath: string) => apiUrl(`/storage${objectPath.startsWith('/') ? '' : '/'}${objectPath}`);

/** Two-step upload: request a signed URL, PUT the raw bytes, return the objectPath to store. */
export async function uploadLogo(file: File): Promise<string> {
  if (!LOGO_TYPES.includes(file.type)) throw new Error('type');
  if (file.size > LOGO_MAX) throw new Error('size');
  const { uploadURL, objectPath } = await req<{ uploadURL: string; objectPath: string }>('/storage/uploads/request-url', {
    method: 'POST', body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
  });
  const put = await fetch(uploadURL, { method: 'PUT', body: file, headers: { 'Content-Type': file.type } });
  if (!put.ok) throw new HttpError(put.status);
  return objectPath;
}

/** Fetches the logo and converts it to a self-contained data URI (used only at report download time). */
export async function logoDataUri(objectPath: string): Promise<string> {
  const res = await fetch(logoUrl(objectPath), { credentials: 'include' });
  if (!res.ok) throw new HttpError(res.status);
  const blob = await res.blob();
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result));
    fr.onerror = () => reject(fr.error ?? new Error('read'));
    fr.readAsDataURL(blob);
  });
}

export interface Broadcast { id: string; text: string; createdAt: number | string; read: boolean }
export interface BroadcastPage { items: Broadcast[]; unread: number; total: number; page: number; pageSize: number }
export const BROADCAST_MAX = 1000;
export const listBroadcasts = (page: number, pageSize = 3) => req<BroadcastPage>(`/broadcasts?page=${page}&pageSize=${pageSize}`);
export const sendBroadcast = (text: string) => req<Broadcast>('/broadcasts', { method: 'POST', body: JSON.stringify({ text }) });
export const markBroadcastRead = (id: string) => req<{ ok: true }>(`/broadcasts/${encodeURIComponent(id)}/read`, { method: 'PUT', body: '{}' });

export interface AiInsights { recommendations: string[]; generatedAt: number | string }
export const getAiInsights = (run: Run, config: Config, lang: Lang) => req<AiInsights>('/ai-insights', { method: 'POST', body: JSON.stringify({ run, config, lang }) });
