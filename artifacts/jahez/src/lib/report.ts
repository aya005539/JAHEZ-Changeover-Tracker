import { translate, type DictKey, type Lang } from './i18n';
import { escapeHtml as e, dateTime, minutesLabel } from './format';
import { logoDataUri } from './api';
import { baselineRows, benchFor, incidentMinutes, isEdited, isOngoing, label, runTimes, stageMinutes, totals, type Config, type Run, type Session } from './model';
import { diagnose, phaseRows, renderBullet, type HistoryState, type VarClass } from './diagnostics';

export function buildReportHtml(run: Run, config: Config, lang: Lang, session: Session | null, at?: number, hist: HistoryState = { status: 'none' }, logo: string | null = null) {
  const now = at ?? Date.now();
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
    const edits = run.editHistory?.[s.id] ?? [];
    const note = run.phaseNotes?.[s.id]?.trim();
    const sp = (x: { start: number | null; end: number | null } | null) => (x ? `${d(x.start)} → ${d(x.end)}` : e(t('auditCleared')));
    // Each edit is its own printable row so lengthy audit histories can paginate.
    const audit = edits.map((x) => `<tr class="sub"><td></td><td colspan="4"><b>${e(t('auditTitle'))} · ${d(x.at)}</b> · ${e(x.by)} · ${e(t('editReason'))}: ${e(x.reason)}<br><span class="muted">${e(t('auditBefore'))}: ${sp(x.before)} | ${e(t('auditAfter'))}: ${sp(x.after)}</span></td></tr>`).join('');
    const extra = (note ? `<tr class="sub"><td></td><td colspan="4"><b>${e(t('phaseNotes'))}:</b> ${e(note).replace(/\n/g, '<br>')}</td></tr>` : '') + audit;
    return `<tr><td>${i + 1}</td><td>${e(label(s, lang))}${isEdited(run, s.id) ? ` <span class="flag">${e(t('editedFlag'))}</span>` : ''}</td><td>${d(lg?.start ?? null)}</td><td>${d(lg?.end ?? null)}</td><td>${mins == null ? e(t('notLogged')) : m(mins)}</td></tr>${extra}`;
  }).join('');
  const delayRows = run.delays.map((x) => `<tr><td>${e(x.reason)}</td><td>${m(x.minutes)}</td></tr>`).join('') || `<tr><td colspan="2">${e(t('noDelays'))}</td></tr>`;
  const incRows = run.incidents.map((i) => `<tr><td>${e(t(`type_${i.type}` as DictKey))}</td><td>${d(i.at)}</td><td>${m(incidentMinutes(i, now))}</td><td>${e(isOngoing(i) ? t('ongoing') : t('resolved'))}</td></tr>`).join('') || `<tr><td colspan="4">${e(t('noIncidents'))}</td></tr>`;

  const hist2 = (name: string) => `${e(name)} <span style="font-weight:700">(${e(t('illustrativeShort'))})</span>`;
  const bench = benchFor(config);
  const rows = phaseRows(run, config, now);
  const logged = rows.filter((r) => r.actual != null);
  const la = logged.reduce((x, r) => x + (r.actual ?? 0), 0);
  const l16 = logged.reduce((x, r) => x + (r.jb16 ?? 0), 0);
  const l17 = logged.reduce((x, r) => x + (r.jb17 ?? 0), 0);
  const maxV = Math.max(1, ...bench.map((b) => Math.max(b.jb16 ?? 0, b.jb17 ?? 0)), ...tot.perStage.map((x) => x ?? 0));
  const bar = (v: number | null | undefined, c: string) => `<div class="bar"><i style="width:${(((v ?? 0) / maxV) * 78).toFixed(1)}%;background:${c}"></i>${v == null ? e(t('cls_missing')) : m(v)}</div>`;
  const chartRows = config.stages.map((s, i) => `<div class="crow"><div class="lbl">${e(label(s, lang))}</div><div>${bar(bench[i].jb16, '#7d8a96')}${bar(bench[i].jb17, '#2b313a')}${bar(tot.perStage[i], '#f5a524')}</div></div>`).join('');
  const sg = (a: number | null, b: number | null) => (a == null || b == null ? '' : ` (${a - b > 0 ? '+' : a - b < 0 ? '−' : '±'}${minutesLabel(Math.abs(a - b), lang)})`);
  const cl = (c: VarClass) => e(t(`cls_${c}` as DictKey));
  const phaseTable = rows.map((r) => `<tr><td>${e(label(config.stages[r.idx], lang))}</td><td>${r.actual == null ? e(t('cls_missing')) : m(r.actual)}</td><td>${r.jb16 == null ? '—' : m(r.jb16)}${e(sg(r.actual, r.jb16))}<br><b>${cl(r.c16)}</b></td><td>${r.jb17 == null ? '—' : m(r.jb17)}${e(sg(r.actual, r.jb17))}<br><b>${cl(r.c17)}</b></td></tr>`).join('');
  const bullets = diagnose(run, config, now, hist, { m: (x) => minutesLabel(Math.round(x * 10) / 10, lang), stage: (i) => label(config.stages[i], lang), type: (ty) => t(`type_${ty}` as DictKey) })
    .filter((b) => b.key !== 'dxAction')
    .map((b) => `<li class="${b.tone}">${e(renderBullet(b, t))}</li>`).join('') || `<li>${e(t('noData'))}</li>`;
  const action = run.managementAction?.trim();
  const brand = config.branding;
  const baseTable = baselineRows(run, config).map((r) => `<tr><td>${e(label(r.stage, lang))}</td><td>${r.actual == null ? e(t('cls_missing')) : m(r.actual)}</td><td>${r.target == null ? e(t('targetUnset')) : m(r.target)}</td><td>${r.delta == null ? '—' : `<b class="${r.delta > 0 ? 'crit' : ''}">${r.delta > 0 ? '+' : r.delta < 0 ? '−' : '±'}${m(Math.abs(r.delta))}</b>`}</td></tr>`).join('');

  return `<!DOCTYPE html><html lang="${lang}" dir="${dir}"><head><meta charset="utf-8"><title>${e(t('reportTitle'))} — JAHEZ</title>
<style>
@page{size:A4;margin:14mm 12mm}
*{box-sizing:border-box}
html,body{height:auto;overflow:visible}
body{font-family:'IBM Plex Sans Arabic','Segoe UI',Tahoma,sans-serif;color:#1e2229;background:#eef0f2;margin:0;padding:28px;font-size:14px;line-height:1.5}
.sheet{max-width:820px;margin:0 auto;background:#fdfdfe;padding:36px;border:1px solid #d6d8dc;overflow:visible}
header{display:flex;justify-content:space-between;align-items:flex-end;gap:16px;border-bottom:4px solid #1e2229;padding-bottom:14px;margin-bottom:8px;break-inside:avoid;page-break-inside:avoid}
.stripe{height:8px;background:repeating-linear-gradient(-45deg,#f5a524 0 10px,#1e2229 10px 20px);margin-bottom:22px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{margin:0;font-size:28px;font-weight:900;letter-spacing:-.3px}
h2{font-size:15px;font-weight:900;color:#2b313a;margin:26px 0 8px;break-after:avoid;page-break-after:avoid}
.muted{color:#2c3640;font-size:13px;font-weight:600}
table{width:100%;border-collapse:collapse;font-size:14px;page-break-inside:auto}
thead{display:table-header-group}tfoot{display:table-footer-group}
tr,td,th{break-inside:avoid;page-break-inside:avoid}
th,td{text-align:start;padding:8px 6px;border-bottom:1px solid #d6d8dc;vertical-align:top;word-break:break-word}
th{font-size:12px;font-weight:800;color:#1e2229;background:#e9ebee;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.grid{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}
.kpi{border:1px solid #d6d8dc;padding:10px 12px;break-inside:avoid;page-break-inside:avoid}.kpi b{display:block;font-size:18px;margin-top:2px}
.block{break-inside:avoid;page-break-inside:avoid}
.total{background:#1e2229;color:#fdfdfe;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;margin-top:16px;break-inside:avoid;page-break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}.total b{font-size:26px;color:#f5a524}
.chart{border:1px solid #d6d8dc;padding:12px 14px;break-inside:avoid;page-break-inside:avoid}
.crow{display:grid;grid-template-columns:150px 1fr;gap:10px;align-items:center;padding:6px 0;border-bottom:1px dashed #e1e3e6;break-inside:avoid;page-break-inside:avoid}
.crow .lbl{font-weight:800;font-size:13px}
.bar{height:12px;margin:2px 0;display:flex;align-items:center;gap:6px;font-size:11px;font-weight:700;white-space:nowrap}
.bar i{display:block;height:100%;min-width:2px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.legend{display:flex;gap:16px;flex-wrap:wrap;font-size:12px;font-weight:800;margin-bottom:8px}.legend span::before{content:'';display:inline-block;width:10px;height:10px;margin-inline-end:5px;background:var(--c);-webkit-print-color-adjust:exact;print-color-adjust:exact}
.crit{color:#b02a20;font-weight:800}
.brand{display:flex;align-items:center;gap:12px}.brand img{height:54px;width:54px;object-fit:contain}.app{font-weight:900;font-size:13px;letter-spacing:.5px}.app span{font-weight:700}
.flag{display:inline-block;background:#1e2229;color:#fff;font-size:10.5px;font-weight:800;padding:1px 6px;margin-inline-start:4px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
tr.sub td{background:#f3f4f6;font-size:12.5px;border-bottom:1px solid #d6d8dc}.audit{margin:4px 0 0;padding-inline-start:18px}.audit li{margin:3px 0}
.diag{margin:0;padding-inline-start:20px}.diag li{margin:6px 0;font-weight:600;break-inside:avoid;page-break-inside:avoid}.diag li.crit{color:#b02a20;font-weight:800}.diag li.warn{font-weight:800}
.action{border:2px solid #1e2229;padding:12px 14px;font-weight:700;white-space:normal;word-break:break-word}
button{font:inherit;font-weight:700;background:#2b313a;color:#fff;border:0;padding:10px 18px;cursor:pointer}
@media print{body{background:#fff;padding:0}.sheet{border:0;padding:0;max-width:none}.noprint{display:none}}
</style></head><body><div class="sheet">
<div class="noprint" style="text-align:end;margin-bottom:16px"><button onclick="window.print()">${e(t('print'))}</button></div>
<header><div class="brand">${logo ? `<img src="${e(logo)}" alt="">` : ''}<div><div class="app">JAHEZ · جاهز${brand?.factoryName ? ` <span>| ${e(brand.factoryName)}</span>` : ''}</div><h1>${e(t('reportTitle'))}</h1></div></div>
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
<h2>${e(t('checklist'))}</h2><table><tbody>${checklistRows || `<tr><td>${e(t('checklistEmpty'))}</td></tr>`}</tbody></table>
<h2>${e(t('stages'))}</h2><table><thead><tr><th>#</th><th>${e(t('stage'))}</th><th>${e(t('actualStart'))}</th><th>${e(t('actualEnd'))}</th><th>${e(t('durationCol'))}</th></tr></thead><tbody>${stageRows}</tbody></table>
<h2>${e(t('baselineTitle'))}</h2><table><thead><tr><th>${e(t('stage'))}</th><th>${e(t('colActual'))}</th><th>${e(t('colTarget'))}</th><th>${e(t('colDelta'))}</th></tr></thead><tbody>${baseTable}</tbody></table>
<h2>${e(t('delays'))}</h2><table><thead><tr><th>${e(t('delayReason'))}</th><th>${e(t('durationCol'))}</th></tr></thead><tbody>${delayRows}</tbody></table>
<h2>${e(t('incidents'))}</h2><table><thead><tr><th>${e(t('incidentType'))}</th><th>${e(t('incidentTime'))}</th><th>${e(t('stoppage'))}</th><th>${e(t('status'))}</th></tr></thead><tbody>${incRows}</tbody></table>
${run.incidents.some(isOngoing) ? `<p class="crit">${e(t('criticalTitle'))}</p>` : ''}
<div class="total"><span>${e(t('totalChangeover'))}</span><b>${m(tot.total)}</b></div>
<p class="muted">${e(t('totalBreakdown', { s: minutesLabel(tot.stages, lang), d: minutesLabel(tot.delays, lang), i: minutesLabel(tot.incidents, lang) }))}</p>
<h2>${e(t('phaseDetails'))}</h2>
<table><thead><tr><th>${e(t('stage'))}</th><th>${e(t('colActual'))}</th><th>${hist2(t('jb16'))}</th><th>${hist2(t('jb17'))}</th></tr></thead><tbody>${phaseTable}
<tr><td><b>${e(t('fourPhase'))}</b></td><td><b>${logged.length ? m(la) : '—'}</b></td><td><b>${logged.length ? m(l16) : '—'}</b></td><td><b>${logged.length ? m(l17) : '—'}</b></td></tr></tbody></table>
<p class="muted">${e(t('thresholdsNote'))}</p>
<h2>${e(t('chartTitle'))}</h2>
<div class="chart"><div class="legend"><span style="--c:#7d8a96">${hist2(t('jb16'))}</span><span style="--c:#2b313a">${hist2(t('jb17'))}</span><span style="--c:#f5a524">${e(t('currentRun'))}</span></div>${chartRows}</div>
<h2>${e(t('diagnostic'))}</h2><ul class="diag">${bullets}</ul>
<h2>${e(t('mgmtTitle'))}</h2><div class="action block">${action ? e(action).replace(/\n/g, '<br>') : e(t('mgmtEmpty'))}</div>
</div></body></html>`;
}

/** Async: embeds the factory logo as a self-contained data URI at download time. Throws on failure. */
export async function downloadReport(run: Run, config: Config, lang: Lang, session: Session | null, at?: number, hist?: HistoryState) {
  const path = config.branding?.logoPath;
  const logo = path ? await logoDataUri(path) : null;
  const html = buildReportHtml(run, config, lang, session, at, hist, logo);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const d = new Date(at ?? Date.now());
  a.href = url;
  a.download = `jahez-report-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}.html`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}
