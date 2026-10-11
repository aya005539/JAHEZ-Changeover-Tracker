import type { DictKey } from './i18n';
import { baselineRows, incidentMinutes, totals, type Config, type IncidentType, type Run } from './model';

/**
 * Variance thresholds (upper ends of the brief's ranges were chosen):
 * - Minor: |Δ| ≤ 5 min OR |Δ| < 5% of total changeover → ignored as normal fluctuation.
 * - Gain: faster by > 10% of the benchmark OR > 5 min (and beyond minor).
 * - Critical: slower by > 20% of the benchmark OR > 30 min (and beyond minor).
 * - Anything slower beyond minor but below critical → "slower" (monitor).
 */
export const TH = { minorMin: 5, minorPct: 0.05, gainPct: 0.1, gainMin: 5, critPct: 0.2, critMin: 30 } as const;

export type VarClass = 'minor' | 'gain' | 'slower' | 'critical' | 'missing';

export function classify(actual: number | null, bench: number | null, totalMin: number): VarClass {
  if (actual == null || bench == null) return 'missing';
  const d = actual - bench;
  const a = Math.abs(d);
  if (a <= TH.minorMin || a < TH.minorPct * totalMin) return 'minor';
  const rel = bench > 0 ? a / bench : Infinity;
  if (d < 0) return rel > TH.gainPct || a > TH.gainMin ? 'gain' : 'minor';
  return rel > TH.critPct || a > TH.critMin ? 'critical' : 'slower';
}

export interface History { runCount: number; delays: { reason: string; runCount: number }[]; incidents: { type: IncidentType; runCount: number }[] }
export type HistoryState = { status: 'ok'; data: History } | { status: 'error' } | { status: 'none' };

export const normalizeReason = (r: string) => r.toLowerCase().replace(/[\p{P}\p{S}]+/gu, ' ').replace(/\s+/g, ' ').trim();

export interface PhaseRow { id: string; idx: number; actual: number | null; target: number | null; classification: VarClass }

export function phaseRows(run: Run, config: Config, now: number): PhaseRow[] {
  const tot = totals(run, config, now);
  const b = baselineRows(run, config);
  return config.stages.map((s, i) => {
    const actual = tot.perStage[i];
    return { id: s.id, idx: i, actual, target: b[i].target, classification: classify(actual, b[i].target, tot.total) };
  });
}

export interface Bullet { key: DictKey; vars: Record<string, string | number>; tone: 'crit' | 'warn' | 'ok' | 'info' }

/** Formatting is injected so UI and report share identical logic. */
export function diagnose(run: Run, config: Config, now: number, hist: HistoryState, fmt: { m: (x: number) => string; stage: (i: number) => string; type: (t: IncidentType) => string }): Bullet[] {
  const tot = totals(run, config, now);
  const rows = phaseRows(run, config, now);
  const out: Bullet[] = [];
  const logged = rows.filter((r) => r.actual != null);
  if (!logged.length && !run.delays.length && !run.incidents.length && !Object.values(run.phaseNotes ?? {}).some(n => n.trim())) return out;
  const sgn = (x: number) => `${x > 0 ? '+' : x < 0 ? '−' : '±'}${fmt.m(Math.abs(x))}`;
  const pct = (d: number, b: number) => b > 0 ? `${Math.round((Math.abs(d) / b) * 100)}%` : '—';

  const comparable = logged.filter(r => r.target !== null);
  if (comparable.length) {
    const a = comparable.reduce((x, r) => x + r.actual!, 0);
    const target = comparable.reduce((x, r) => x + r.target!, 0);
    out.push({ key: 'dxNet', vars: { n: comparable.length, a: fmt.m(a), target: fmt.m(target), delta: sgn(a - target) }, tone: a > target ? 'warn' : 'ok' });
  }
  const unset = rows.filter(r => r.target === null).map(r => fmt.stage(r.idx));
  if (unset.length) out.push({ key: 'dxTargetUnset', vars: { phases: unset.join('، ') }, tone: 'info' });
  let anyFlag = false;
  for (const r of logged) {
    if (r.target == null || r.actual == null) continue;
    const d = r.actual - r.target;
    const v = { phase: fmt.stage(r.idx), d: fmt.m(Math.abs(d)), pct: pct(d, r.target) };
    if (r.classification === 'critical') { out.push({ key: 'dxCritical', vars: v, tone: 'crit' }); anyFlag = true; }
    else if (r.classification === 'slower') { out.push({ key: 'dxSlower', vars: v, tone: 'warn' }); anyFlag = true; }
    else if (r.classification === 'gain') { out.push({ key: 'dxGain', vars: v, tone: 'ok' }); anyFlag = true; }
  }
  if (comparable.some((r) => r.classification === 'minor')) out.push({ key: anyFlag ? 'dxMinorAll' : 'dxMinorOnly', vars: {}, tone: 'info' });
  config.stages.forEach((s, i) => {
    const note = run.phaseNotes?.[s.id]?.trim();
    if (note) out.push({ key: 'dxPhaseNote', vars: { phase: fmt.stage(i), note }, tone: 'info' });
  });
  const missing = rows.filter((r) => r.actual == null).map((r) => fmt.stage(r.idx));
  if (missing.length) out.push({ key: 'dxMissing', vars: { phases: missing.join('، ') }, tone: 'info' });

  // Unplanned delays grouped by normalized reason.
  const groups = new Map<string, { reason: string; n: number; min: number }>();
  for (const d of run.delays) {
    const k = normalizeReason(d.reason) || d.reason;
    const g = groups.get(k) ?? { reason: d.reason, n: 0, min: 0 };
    g.n += 1; g.min += d.minutes; groups.set(k, g);
  }
  const histDelays = new Map<string, number>();
  if (hist.status === 'ok') for (const h of hist.data.delays) histDelays.set(normalizeReason(h.reason), (histDelays.get(normalizeReason(h.reason)) ?? 0) + h.runCount);
  for (const [k, g] of [...groups.entries()].sort((a, b) => b[1].min - a[1].min)) {
    const prev = histDelays.get(k) ?? 0;
    out.push({ key: 'dxDelay', vars: { reason: g.reason, min: fmt.m(g.min), n: g.n, hist: prev > 0 ? `§histRepeat:${prev}` : '' }, tone: 'warn' });
  }

  // Incidents: breakage (equipment) separate from power and injury.
  const byType = (ty: IncidentType) => run.incidents.filter((i) => i.type === ty);
  const histInc = (ty: IncidentType) => (hist.status === 'ok' ? hist.data.incidents.filter((x) => x.type === ty).reduce((a, x) => a + x.runCount, 0) : 0);
  const br = byType('breakage');
  if (br.length) {
    const min = br.reduce((a, i) => a + incidentMinutes(i, now), 0);
    const prev = histInc('breakage');
    out.push({ key: 'dxBreakage', vars: { n: br.length, min: fmt.m(min), pct: `${tot.total > 0 ? Math.round((min / tot.total) * 100) : 0}%`, hist: prev > 0 ? `§histBreak:${prev}` : '' }, tone: 'crit' });
  }
  const pw = byType('power');
  if (pw.length) out.push({ key: 'dxPower', vars: { n: pw.length, min: fmt.m(pw.reduce((a, i) => a + incidentMinutes(i, now), 0)) }, tone: 'warn' });
  const inj = byType('injury');
  if (inj.length) out.push({ key: 'dxInjury', vars: { n: inj.length, min: fmt.m(inj.reduce((a, i) => a + incidentMinutes(i, now), 0)) }, tone: 'crit' });

  if (run.endedAt) {
    const ok = run.readyAt != null && run.readyAt <= run.endedAt;
    out.push({ key: ok ? 'diagReady' : 'diagNotReady', vars: {}, tone: ok ? 'ok' : 'warn' });
  }
  if (hist.status !== 'ok') out.push({ key: 'dxHistError', vars: {}, tone: 'info' });
  if (run.managementAction?.trim()) out.push({ key: 'dxAction', vars: { action: run.managementAction.trim() }, tone: 'info' });
  return out;
}

/** Renders a bullet; nested history fragments use the "§key:n" marker so wording stays translatable. */
export function renderBullet(b: Bullet, t: (k: DictKey, v?: Record<string, string | number>) => string) {
  const vars: Record<string, string | number> = {};
  for (const [k, v] of Object.entries(b.vars)) {
    const m = typeof v === 'string' ? /^§(\w+):(\d+)$/.exec(v) : null;
    vars[k] = m ? t(m[1] as DictKey, { n: Number(m[2]) }) : v;
  }
  return t(b.key, vars);
}
