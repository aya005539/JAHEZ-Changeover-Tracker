import { classify, diagnose, phaseRows } from './diagnostics';
import { applyManualEdit, baselineRows, setPhaseNote, defaultConfig, migrateConfig, migrateRun, type Config, type Run } from './model';

/** Lightweight unit assertions for thresholds and migration (run in dev only). */
export function runAssertions() {
  const ok = (c: boolean, msg: string) => { if (!c) console.error(`[JAHEZ assertion failed] ${msg}`); };
  // thresholds
  ok(classify(15, 11, 100) === 'minor', 'Δ4 min is minor');
  ok(classify(40, 34, 200) === 'minor', 'Δ6 min <5% of 200 total is minor');
  ok(classify(5, 11, 60) === 'gain', '6 min faster is gain');
  ok(classify(36, 29, 60) === 'critical', '7 min / 24% slower is critical');
  ok(classify(37, 31, 40) === 'slower', '6 min / 19% slower is moderate');
  ok(classify(62, 29, 200) === 'critical', '>30 min slower beyond minor is critical');
  ok(classify(62, 29, 1000) === 'minor', 'under5% total takes priority over critical');
  ok(classify(null, 29, 60) === 'missing', 'missing phase is not zero');
  // migration
  const legacy: Config = { ...defaultConfig(), stages: [...defaultConfig().stages.slice(0, 3), { id: 's4', en: 'Spare-part Wait', ar: 'انتظار قطع الغيار' }, defaultConfig().stages[3]] };
  const mc = migrateConfig(legacy);
  ok(mc.stages.map((s) => s.id).join() === 's1,s2,s3,s5', 'config migrates to 4 phases');
  ok(JSON.stringify(migrateConfig(mc)) === JSON.stringify(mc), 'config migration idempotent');
  const run: Run = { id: 'x', startAt: 0, durationMin: 10, target: 1, leadMin: 1, endedAt: 1, endedBy: 'timer', checked: [], readyAt: null, stageLogs: { s4: { start: 0, end: 7 * 60000 } }, delays: [], incidents: [] };
  const m1 = migrateRun(run, legacy);
  ok(m1.delays.length === 1 && m1.delays[0].minutes === 7, 's4 time becomes a 7-min delay');
  ok(migrateRun(m1, legacy).delays.length === 1, 'run migration idempotent');
  ok(!!m1.stageLogs.s4, 'original log preserved');
  // manual edit governance
  let threw = false;
  try { applyManualEdit(run, 's1', { start: 0, end: 60000 }, '   ', 'a'); } catch { threw = true; }
  ok(threw, 'blank reason rejected');
  const e1 = applyManualEdit(run, 's1', { start: 0, end: 60000 }, 'sensor lag', 'a@x');
  const e2 = applyManualEdit(e1, 's1', undefined, 'wrong phase', 'a@x');
  ok(e2.editHistory?.s1.length === 2 && e2.editHistory.s1[1].after === null && !e2.stageLogs.s1, 'edit history appends through clear');
  ok(setPhaseNote(e2, 's1', 'note').editHistory?.s1.length === 2, 'notes keep history');
  const b = baselineRows(e1, { ...defaultConfig(), baselines: { s1: 2, s2: null } });
  ok(b[0].delta === -1 && b[1].target === null && b[1].delta === null, 'baseline delta; unset stays null');
  const measured: Run = { ...e1, phaseNotes: { s1: 'فحص القالب' }, delays: [{ id: 'd', reason: 'ضاع برغي', minutes: 3 }] };
  const targets = { ...defaultConfig(), baselines: { s1: 2, s2: 50 } };
  ok(phaseRows(measured, targets, 0)[0].target === 2, 'diagnostics use configured target');
  const dx = diagnose(measured, targets, 0, { status: 'none' }, { m: String, stage: i => String(i), type: String });
  const net = dx.find(x => x.key === 'dxNet')!;
  ok(net.vars.target === '2' && net.vars.a === '1', 'net compares only completed phases with configured targets');
  ok(dx.some(x => x.key === 'dxDelay' && x.vars.reason === 'ضاع برغي'), 'diagnostics preserve actual delay text');
  ok(dx.some(x => x.key === 'dxPhaseNote' && x.vars.note === 'فحص القالب'), 'diagnostics include phase notes');
  ok(!diagnose(measured, defaultConfig(), 0, { status: 'none' }, { m: String, stage: String, type: String }).some(x => x.key === 'dxNet'), 'unset targets never use dummy baselines');
}
