import type { Lang } from './i18n';

export type Role = 'admin' | 'worker';
export type IndustryKey = 'plastics' | 'food' | 'packaging' | 'custom';
export type IncidentType = 'breakage' | 'injury' | 'power';

export interface Label { id: string; en: string; ar: string }
export interface Config { industry: IndustryKey; customIndustry: string; stages: Label[]; checklist: Label[] }
export interface StageLog { start: number | null; end: number | null }
export interface Delay { id: string; reason: string; minutes: number }
export interface Incident { id: string; type: IncidentType; at: number; durationMin: number | null; resolvedAt: number | null }
export interface Run {
  id: string;
  startAt: number;
  durationMin: number;
  target: number;
  leadMin: number;
  endedAt: number | null;
  endedBy: 'timer' | 'override' | null;
  checked: string[];
  readyAt: number | null;
  stageLogs: Record<string, StageLog>;
  delays: Delay[];
  incidents: Incident[];
}
export interface Session { email: string; role: Role }

export const USERS: { email: string; password: string; role: Role }[] = [
  { email: 'admin@factory.com', password: 'admin123', role: 'admin' },
  { email: 'worker@factory.com', password: 'worker123', role: 'worker' },
];

export const uid = () => Math.random().toString(36).slice(2, 10);

export const defaultConfig = (): Config => ({
  industry: 'plastics',
  customIndustry: '',
  stages: [
    { id: 's1', en: 'Preparation', ar: 'التحضير' },
    { id: 's2', en: 'Removal', ar: 'الفك والنزع' },
    { id: 's3', en: 'Installation', ar: 'التركيب' },
    { id: 's4', en: 'Spare-part Wait', ar: 'انتظار قطع الغيار' },
    { id: 's5', en: 'Trials', ar: 'التجارب والتشغيل' },
  ],
  checklist: [
    { id: 'c1', en: 'Pre-heat New Mold', ar: 'إحضار وتأمين القالب الجديد والتأكد من تسخينه مسبقاً' },
    { id: 'c2', en: 'Heavy Lifting Equipment', ar: 'تجهيز رافعة ومعدات الفك والتركيب الثقيلة' },
    { id: 'c3', en: 'Plastics Maintenance Crew', ar: 'استدعاء فني صيانة خطوط البلاستيك' },
    { id: 'c4', en: 'Verify Spare Parts Inventory', ar: 'التحقق من توفر قطع الغيار المستهلكة في المستودع' },
  ],
});

/** Illustrative only — no numeric case-study results were supplied. Minutes per default stage index. */
export const JB16 = [38, 27, 34, 46, 41];
export const JB17 = [11, 23, 29, 7, 24];
export const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);

export const label = (l: Label, lang: Lang) => (lang === 'ar' ? l.ar || l.en : l.en || l.ar);

export type Phase = 'scheduled' | 'running' | 'ended';
export function runTimes(run: Run, now: number) {
  const plannedEnd = run.startAt + run.durationMin * 60000;
  const end = run.endedAt ?? plannedEnd;
  const phase: Phase = run.endedAt || now >= plannedEnd ? 'ended' : now < run.startAt ? 'scheduled' : 'running';
  const alertAt = plannedEnd - run.leadMin * 60000;
  const remainingMs = Math.max(0, end - now);
  return { plannedEnd, end, phase, alertAt, remainingMs, alertReached: phase === 'running' && now >= alertAt };
}

export function incidentMinutes(i: Incident, now: number) {
  if (i.durationMin != null) return i.durationMin;
  return Math.max(0, ((i.resolvedAt ?? now) - i.at) / 60000);
}
export const isOngoing = (i: Incident) => i.durationMin == null && i.resolvedAt == null;

export function stageMinutes(log?: StageLog) {
  if (!log || log.start == null || log.end == null || log.end < log.start) return null;
  return (log.end - log.start) / 60000;
}

export function totals(run: Run | null, config: Config, now: number) {
  if (!run) return { stages: 0, delays: 0, incidents: 0, total: 0, perStage: [] as (number | null)[] };
  const perStage = config.stages.map((s) => stageMinutes(run.stageLogs[s.id]));
  const stages = sum(perStage.map((m) => m ?? 0));
  const delays = sum(run.delays.map((d) => d.minutes));
  const incidents = sum(run.incidents.map((i) => incidentMinutes(i, now)));
  return { stages, delays, incidents, total: stages + delays + incidents, perStage };
}

export type StageState = 'idle' | 'running' | 'done' | 'invalid';
export function stageState(log?: StageLog): StageState {
  if (!log || log.start == null) return 'idle';
  if (log.end == null) return 'running';
  return log.end < log.start ? 'invalid' : 'done';
}
/** Live minutes for a stage: running timers count to `now`. */
export function stageLiveMinutes(log: StageLog | undefined, now: number) {
  const st = stageState(log);
  if (st === 'running' && log?.start != null) return Math.max(0, (now - log.start) / 60000);
  return stageMinutes(log);
}
/** Corrects a stopped stage by rewriting end = start + total (keeps start/end model consistent everywhere). */
export function withStageTotal(log: StageLog | undefined, totalMin: number, now: number): StageLog {
  const ms = Math.round(totalMin * 60000);
  if (log?.start != null && log.end != null && log.end >= log.start) return { start: log.start, end: log.start + ms };
  if (log?.start != null && log.end == null) return { start: log.start, end: log.start + ms };
  const end = log?.end ?? now;
  return { start: end - ms, end };
}
