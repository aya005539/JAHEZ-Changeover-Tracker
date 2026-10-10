import { totals, type Config, type Run, type Session } from './model';

export interface ReportSnapshot { id: string; archivedAt: number; run: Run; config: Config; session: Session | null; totalMinutes: number }
export interface ReportSummary { id: string; archivedAt: number; startAt: number; totalMinutes: number }
export interface ReportPage { items: ReportSummary[]; total: number; page: number; pageSize: number }

const base = () => import.meta.env.BASE_URL.replace(/\/$/, '');
export const apiUrl = (path: string) => `${base()}/api${path}`;

async function req<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(apiUrl(path), { credentials: 'include', ...init, headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) } });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

/** Deep, frozen snapshot — later config/session edits never alter it. */
export function buildSnapshot(run: Run, config: Config, session: Session | null): ReportSnapshot {
  const archivedAt = Date.now();
  const clone = <T,>(v: T): T => JSON.parse(JSON.stringify(v)) as T;
  return { id: run.id, archivedAt, run: clone(run), config: clone(config), session: clone(session), totalMinutes: totals(run, config, archivedAt).total };
}

export const archiveRun = (run: Run, config: Config, session: Session | null) =>
  req<ReportSnapshot>('/reports', { method: 'POST', body: JSON.stringify(buildSnapshot(run, config, session)) });
export const listReports = (page: number, pageSize: number) => req<ReportPage>(`/reports?page=${page}&pageSize=${pageSize}`);
export const getReport = (id: string) => req<ReportSnapshot>(`/reports/${encodeURIComponent(id)}`);
