import { incidentMinutes, isOngoing, stageMinutes, type Config, type Run } from './model';
import type { Lang } from './i18n';

/**
 * Material signature for AI regeneration: completed phase minutes, notes, targets,
 * delays and resolved incidents. Running timers/live seconds are excluded on purpose.
 */
export function aiSignature(run: Run, config: Config, lang: Lang) {
  return JSON.stringify({
    id: run.id, lang,
    phases: config.stages,
    p: config.stages.map((s) => stageMinutes(run.stageLogs[s.id])),
    n: config.stages.map((s) => run.phaseNotes?.[s.id] ?? ''),
    b: config.stages.map((s) => config.baselines?.[s.id as 's1'] ?? null),
    d: run.delays.map((d) => [d.reason, d.minutes]),
    i: run.incidents.map((i) => [i.type, isOngoing(i) ? 'open' : incidentMinutes(i, 0)]),
    managementAction: run.managementAction,
    e: Object.values(run.editHistory ?? {}).reduce((a, x) => a + x.length, 0),
  });
}
