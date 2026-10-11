import type { Lang } from './i18n';

const pad = (n: number) => String(n).padStart(2, '0');

export function clock(ms: number) {
  const t = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const s = t % 60;
  return h > 0 ? `${pad(h)}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function minutesLabel(min: number, lang: Lang) {
  const m = Math.round(min * 10) / 10;
  if (m >= 60) {
    const h = Math.floor(m / 60);
    const r = Math.round((m - h * 60) * 10) / 10;
    return lang === 'ar' ? `${h} س ${r} د` : `${h}h ${r}m`;
  }
  return lang === 'ar' ? `${m} د` : `${m} min`;
}

export function dateTime(ms: number | null | undefined, lang: Lang) {
  if (ms == null) return '—';
  return new Date(ms).toLocaleString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', {
    day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit',
  });
}

export function timeOnly(ms: number | null | undefined, lang: Lang) {
  if (ms == null) return '—';
  return new Date(ms).toLocaleTimeString(lang === 'ar' ? 'ar-EG-u-nu-latn' : 'en-GB', { hour: '2-digit', minute: '2-digit' });
}

export function toLocalInput(ms: number) {
  const d = new Date(ms);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function fromLocalInput(v: string): number | null {
  if (!v) return null;
  const t = new Date(v).getTime();
  return Number.isNaN(t) ? null : t;
}

export function escapeHtml(s: string) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
