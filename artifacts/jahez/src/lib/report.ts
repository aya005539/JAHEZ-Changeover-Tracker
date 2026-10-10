import { translate, type DictKey, type Lang } from './i18n';
import { escapeHtml as e, dateTime, minutesLabel } from './format';
import { JB16, JB17, incidentMinutes, isOngoing, label, runTimes, stageMinutes, sum, totals, type Config, type Run, type Session } from './model';

export function buildReportHtml(run: Run, config: Config, lang: Lang, session: Session | null) {
  const now = Date.now();
  const t = (k: DictKey, v?: Record<string, string | number>) => translate(lang, k, v);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const rt = runTimes(run, now);
  const tot = totals(run, config, now);
  const industry = config.industry === 'custom' ? config.customIndustry : t(`ind_${config.industry}` as DictKey);
  const m = (x: number) => e(minutesLabel(x, lang));
  const d = (x: number | null) => e(dateTime(x, lang));
  const status = rt.phase === 'ended' ? t('statusEnded') : rt.phase === 'running' ? t('statusRunning') : t('statusScheduled');

  const checklistRows = config.checklist.map((c) => `<tr><td>${run.checked.includes(c.id) ? '&#10003;' : '&#9744;'}</td><td>${e(label(c, lang))}</td></tr>`).join('');
  const stageRows = config.stages.map((s, i) => {
    const lg = run.stageLogs[s.id];
    const mins = stageMinutes(lg);
    return `<tr><td>${i + 1}</td><td>${e(label(s, lang))}</td><td>${d(lg?.start ?? null)}</td><td>${d(lg?.end ?? null)}</td><td>${mins == null ? e(t('notLogged')) : m(mins)}</td></tr>`;
  }).join('');
  const delayRows = run.delays.map((x) => `<tr><td>${e(x.reason)}</td><td>${m(x.minutes)}</td></tr>`).join('') || `<tr><td colspan="2">${e(t('noDelays'))}</td></tr>`;
  const incRows = run.incidents.map((i) => `<tr><td>${e(t(`type_${i.type}` as DictKey))}</td><td>${d(i.at)}</td><td>${m(incidentMinutes(i, now))}</td><td>${e(isOngoing(i) ? t('ongoing') : t('resolved'))}</td></tr>`).join('') || `<tr><td colspan="4">${e(t('noIncidents'))}</td></tr>`;

  return `<!DOCTYPE html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><title>${e(t('reportTitle'))} — JAHEZ</title>
<style>
@page{size:A4;margin:16mm}
*{box-sizing:border-box}body{font-family:'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif;color:#1c2630;background:#f4f1ea;margin:0;padding:32px}
.sheet{max-width:820px;margin:0 auto;background:#fbfaf6;padding:40px;border:1px solid #ddd6c8}
header{display:flex;justify-content:space-between;align-items:flex-end;border-bottom:4px solid #1c2630;padding-bottom:16px;margin-bottom:8px}
.stripe{height:8px;background:repeating-linear-gradient(-45deg,#f5a524 0 10px,#1c2630 10px 20px);margin-bottom:24px}
h1{margin:0;font-size:28px;letter-spacing:-.5px}h2{font-size:14px;text-transform:uppercase;letter-spacing:1.5px;color:#1a5a66;margin:28px 0 8px}
.muted{color:#5d6670;font-size:12px}table{width:100%;border-collapse:collapse;font-size:13px}th,td{text-align:start;padding:8px 6px;border-bottom:1px solid #e3ddd0}th{font-size:11px;text-transform:uppercase;color:#5d6670}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}.kpi{border:1px solid #e3ddd0;padding:12px}.kpi b{display:block;font-size:20px;margin-top:4px}
.total{background:#1c2630;color:#fbfaf6;padding:16px 20px;display:flex;justify-content:space-between;align-items:center;margin-top:16px}.total b{font-size:26px;color:#f5a524}
.note{font-size:11px;color:#5d6670;border-inline-start:3px solid #f5a524;padding-inline-start:10px;margin-top:8px}
.crit{color:#c0342a;font-weight:700}
button{font:inherit;background:#1a5a66;color:#fff;border:0;padding:10px 18px;cursor:pointer}
@media print{body{background:#fff;padding:0}.sheet{border:0;padding:0}.noprint{display:none}}
</style></head><body><div class="sheet">
<div class="noprint" style="text-align:end;margin-bottom:16px"><button onclick="window.print()">${e(t('print'))}</button></div>
<header><div><div class="muted">JAHEZ / جاهز — ${e(t('tagline'))}</div><h1>${e(t('reportTitle'))}</h1></div>
<div class="muted" style="text-align:end">${e(t('generated'))}: ${d(now)}<br>${e(t('preparedBy'))}: ${e(session?.email ?? '—')}</div></header>
<div class="stripe"></div>
<h2>${e(t('runDetails'))}</h2>
<div class="grid">
<div class="kpi"><span class="muted">${e(t('industry'))}</span><b>${e(industry || '—')}</b></div>
<div class="kpi"><span class="muted">${e(t('status'))}</span><b>${e(status)}</b></div>
<div class="kpi"><span class="muted">${e(t('target'))}</span><b>${run.target} ${e(t('units'))}</b></div>
<div class="kpi"><span class="muted">${e(t('startTime'))}</span><b>${d(run.startAt)}</b></div>
<div class="kpi"><span class="muted">${e(t('plannedEnd'))}</span><b>${d(rt.plannedEnd)}</b></div>
<div class="kpi"><span class="muted">${e(t('endedAt'))}</span><b>${d(run.endedAt)}</b></div>
<div class="kpi"><span class="muted">${e(t('duration'))}</span><b>${run.durationMin}</b></div>
<div class="kpi"><span class="muted">${e(t('leadTime'))}</span><b>${run.leadMin}</b></div>
<div class="kpi"><span class="muted">${e(t('readiness'))}</span><b>${run.readyAt ? d(run.readyAt) : e(t('notConfirmed'))}</b></div>
</div>
${run.endedBy ? `<p class="muted">${e(t(run.endedBy === 'override' ? 'endedBy_override' : 'endedBy_timer'))}</p>` : ''}
<h2>${e(t('checklist'))}</h2><table>${checklistRows || `<tr><td>${e(t('checklistEmpty'))}</td></tr>`}</table>
<h2>${e(t('stages'))}</h2><table><tr><th>#</th><th>${e(t('stage'))}</th><th>${e(t('actualStart'))}</th><th>${e(t('actualEnd'))}</th><th>${e(t('durationCol'))}</th></tr>${stageRows}</table>
<h2>${e(t('delays'))}</h2><table><tr><th>${e(t('delayReason'))}</th><th>${e(t('durationCol'))}</th></tr>${delayRows}</table>
<h2>${e(t('incidents'))}</h2><table><tr><th>${e(t('incidentType'))}</th><th>${e(t('incidentTime'))}</th><th>${e(t('stoppage'))}</th><th>${e(t('status'))}</th></tr>${incRows}</table>
${run.incidents.some(isOngoing) ? `<p class="crit">${e(t('criticalTitle'))}</p>` : ''}
<div class="total"><span>${e(t('totalChangeover'))}</span><b>${m(tot.total)}</b></div>
<p class="muted">${e(t('totalBreakdown', { s: minutesLabel(tot.stages, lang), d: minutesLabel(tot.delays, lang), i: minutesLabel(tot.incidents, lang) }))}</p>
<h2>${e(t('comparison'))} (${e(t('illustrative'))})</h2>
<table><tr><th>${e(t('jb16'))}</th><th>${e(t('jb17'))}</th><th>${e(t('currentRun'))}</th></tr><tr><td>${m(sum(JB16))}</td><td>${m(sum(JB17))}</td><td>${m(tot.total)}</td></tr></table>
<p class="note">${e(t('illustrativeNote'))}</p><p class="note">${e(t('reportNote'))}</p>
</div></body></html>`;
}

export function downloadReport(run: Run, config: Config, lang: Lang, session: Session | null) {
  const html = buildReportHtml(run, config, lang, session);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date();
  a.href = url;
  a.download = `jahez-report-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
