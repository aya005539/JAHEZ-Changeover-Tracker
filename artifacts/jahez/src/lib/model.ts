import type { Lang } from './i18n';

export type Role = 'admin' | 'worker';
export type IndustryKey = 'plastics' | 'food' | 'packaging' | 'custom';
export type IncidentType = 'breakage' | 'injury' | 'power';

export interface Label { id: string; en: string; ar: string }
export interface Branding { factoryName: string; logoPath: string | null }
export type Baselines = Partial<Record<'s1' | 's2' | 's3' | 's5', number | null>>;
export interface Config { industry: IndustryKey; customIndustry: string; stages: Label[]; checklist: Label[]; branding?: Branding; baselines?: Baselines }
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
  /** Server-side management follow-up (cached locally for reports). */
  managementAction?: string;
  /** Append-only manual edit audit per phase. Preserved through start/stop/clear. */
  editHistory?: Record<string, EditEntry[]>;
  /** Free-text operator notes per phase; editable independently of timings. */
  phaseNotes?: Record<string, string>;
}
export interface LogSpan { start: number | null; end: number | null }
export interface EditEntry { at: number; before: LogSpan | null; after: LogSpan | null; reason: string; by: string }

const span = (l?: StageLog | null): LogSpan | null => (l ? { start: l.start, end: l.end } : null);
/** Applies a manual timing change with a mandatory non-blank reason, appending to editHistory. */
export function applyManualEdit(run: Run, phaseId: string, next: StageLog | undefined, reason: string, by: string, at = Date.now()): Run {
  const r = reason.trim();
  if (!r) throw new Error('reason required');
  const before = span(run.stageLogs[phaseId]);
  const logs = { ...run.stageLogs };
  if (next) logs[phaseId] = next; else delete logs[phaseId];
  const hist = { ...(run.editHistory ?? {}) };
  hist[phaseId] = [...(hist[phaseId] ?? []), { at, before, after: span(next), reason: r, by }];
  return { ...run, stageLogs: logs, editHistory: hist };
}
export const isEdited = (run: Run, phaseId: string) => (run.editHistory?.[phaseId]?.length ?? 0) > 0;
export function setPhaseNote(run: Run, phaseId: string, note: string): Run {
  const notes = { ...(run.phaseNotes ?? {}) };
  if (note.trim()) notes[phaseId] = note.trim(); else delete notes[phaseId];
  return { ...run, phaseNotes: notes };
}
/** Actual vs manager target per phase; unset targets stay null (never zero). */
export function baselineRows(run: Run, config: Config) {
  return config.stages.map((s) => {
    const actual = stageMinutes(run.stageLogs[s.id]);
    const raw = config.baselines?.[s.id as keyof Baselines];
    const target = typeof raw === 'number' && Number.isFinite(raw) ? raw : null;
    return { id: s.id, stage: s, actual, target, delta: actual != null && target != null ? actual - target : null };
  });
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
    { id: 's2', en: 'Removal & Demounting', ar: 'الفك والنزع' },
    { id: 's3', en: 'Installation', ar: 'التركيب' },
    { id: 's5', en: 'Trials & Setup', ar: 'التجارب والضبط' },
  ],
  checklist: [
    { id: 'c1', en: 'Pre-heat New Mold', ar: 'إحضار وتأمين القالب الجديد والتأكد من تسخينه مسبقاً' },
    { id: 'c2', en: 'Heavy Lifting Equipment', ar: 'تجهيز رافعة ومعدات الفك والتركيب الثقيلة' },
    { id: 'c3', en: 'Plastics Maintenance Crew', ar: 'استدعاء فني صيانة خطوط البلاستيك' },
    { id: 'c4', en: 'Verify Spare Parts Inventory', ar: 'التحقق من توفر قطع الغيار المستهلكة في المستودع' },
  ],
});

/** Strict four active SMED phases (IDs are permanent; only names are editable). */
export const PHASE_IDS = ['s1', 's2', 's3', 's5'] as const;
/** Illustrative benchmark minutes keyed by phase ID (four-phase model). */
export const BENCH: Record<string, { jb16: number; jb17: number }> = {
  s1: { jb16: 38, jb17: 11 }, s2: { jb16: 27, jb17: 23 }, s3: { jb16: 34, jb17: 29 }, s5: { jb16: 41, jb17: 24 },
};
/** Legacy five-stage references (index-based) — used only for archived reports that still hold the old config. */
export const JB16 = [38, 27, 34, 46, 41];
export const JB17 = [11, 23, 29, 7, 24];
export const isLegacyConfig = (c: Config) => c.stages.some((x) => x.id === 's4') || c.stages.length === 5;
/** Benchmarks aligned with config.stages; legacy snapshots keep their original references. */
export function benchFor(c: Config): { jb16: number | null; jb17: number | null }[] {
  if (isLegacyConfig(c)) return c.stages.map((_, i) => ({ jb16: JB16[i] ?? null, jb17: JB17[i] ?? null }));
  return c.stages.map((x) => ({ jb16: BENCH[x.id]?.jb16 ?? null, jb17: BENCH[x.id]?.jb17 ?? null }));
}

/** Idempotently coerces any local config to the canonical four phases, preserving custom names. */
export function migrateConfig(c: Config): Config {
  const d = defaultConfig();
  const stages = PHASE_IDS.map((id) => {
    const own = c.stages?.find((x) => x.id === id);
    const def = d.stages.find((x) => x.id === id)!;
    return own && own.en.trim() && own.ar.trim() ? { id, en: own.en, ar: own.ar } : def;
  });
  return { ...d, ...c, stages, checklist: c.checklist ?? d.checklist };
}

/** Moves completed non-canonical stage times into named unplanned delays (idempotent by id). Logs are preserved. */
export function migrateRun(run: Run, oldConfig: Config | null, at = Date.now()): Run {
  const extra = Object.keys(run.stageLogs ?? {}).filter((k) => !(PHASE_IDS as readonly string[]).includes(k));
  if (!extra.length) return run;
  const delays = [...run.delays];
  const stageLogs = { ...run.stageLogs };
  for (const k of extra) {
    const id = `mig-${k}`;
    if (delays.some((x) => x.id === id)) continue;
    const log = stageLogs[k];
    // A removed running phase cannot remain an invisible, un-stoppable timer.
    // Preserve its elapsed time as a delay and retain its original start stamp.
    if (log?.start != null && log.end == null) stageLogs[k] = { ...log, end: Math.max(log.start, at) };
    const mins = stageMinutes(stageLogs[k]);
    if (mins == null || mins <= 0) continue;
    const old = oldConfig?.stages.find((x) => x.id === k);
    const reason = old ? (old.en === old.ar ? old.en : `${old.ar} / ${old.en}`) : k === 's4' ? 'انتظار قطع الغيار / Spare-part Wait' : k;
    delays.push({ id, reason, minutes: mins });
  }
  return delays.length === run.delays.length ? run : { ...run, stageLogs, delays };
}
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
