import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileDown, Stethoscope, BarChart3, ChevronLeft, ChevronRight, ListTree, ClipboardPen } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';
import { label, totals, type IncidentType } from '@/lib/model';
import { diagnose, phaseRows, renderBullet, type HistoryState } from '@/lib/diagnostics';
import { getFollowup, getHistory, HttpError } from '@/lib/archive';
import { minutesLabel } from '@/lib/format';
import { downloadReport } from '@/lib/report';
import type { DictKey } from '@/lib/i18n';
import { ComparisonChart } from '@/components/ComparisonChart';
import { Btn } from '@/components/kit';
import { ReportsArchive } from '@/components/ReportsArchive';
import { PhaseDetailsSheet } from '@/components/PhaseDetailsSheet';
import { ManagementActionSheet } from '@/components/ManagementActionSheet';
import { AiInsights } from '@/components/AiInsights';
import { cn } from '@/lib/utils';

const PER_PAGE = 3;

export default function Analytics() {
  const { t, lang, run, config, session, notify, updateRun } = useStore();
  const admin = session?.role === 'admin';
  const now = useNow(5000);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [view, setView] = useState<'overview' | 'ai' | 'archive'>('overview');
  const [hist, setHist] = useState<HistoryState>({ status: 'none' });
  const [page, setPage] = useState(0);
  const [phasesOpen, setPhasesOpen] = useState(false);
  const [mgmtOpen, setMgmtOpen] = useState(false);
  const [dl, setDl] = useState(false);
  useEffect(() => { setSlot(document.getElementById('pinned-action')); }, []);
  const runId = run?.id;

  useEffect(() => {
    if (!runId) return;
    let alive = true;
    getHistory(runId).then((data) => alive && setHist({ status: 'ok', data })).catch(() => alive && setHist({ status: 'error' }));
    getFollowup(runId)
      .then((f) => { if (alive) updateRun((r) => (r.id === runId && (r.managementAction ?? '') !== (f.action ?? '') ? { ...r, managementAction: f.action ?? '' } : r)); })
      .catch((e) => { if (!(e instanceof HttpError && e.status === 404)) console.warn('followup', e); });
    return () => { alive = false; };
  }, [runId, updateRun]);

  const tot = totals(run, config, now);
  const m = (x: number) => minutesLabel(Math.round(x * 10) / 10, lang);
  const bullets = useMemo(() => (run ? diagnose(run, config, now, hist, { m, stage: (i) => label(config.stages[i], lang), type: (ty: IncidentType) => t(`type_${ty}` as DictKey) }) : []),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [run, config, now, hist, lang]);
  const rows = run ? phaseRows(run, config, now) : [];
  const logged = rows.filter((r) => r.actual != null);
  const a = logged.reduce((x, r) => x + (r.actual ?? 0), 0);
  const j16 = logged.reduce((x, r) => x + (r.jb16 ?? 0), 0);
  const j17 = logged.reduce((x, r) => x + (r.jb17 ?? 0), 0);
  const pages = Math.max(1, Math.ceil(bullets.length / PER_PAGE));
  const p = Math.min(page, pages - 1);

  const download = (
    <Btn tone="ink" data-testid="button-analytics-report" className="w-full min-h-[52px] text-[16px] font-black" disabled={!run || dl} onClick={async () => { if (!run) return; setDl(true); try { await downloadReport(run, config, lang, session, undefined, hist); notify(t('reportReady')); } catch { notify(t('downloadFailed'), 'danger'); } finally { setDl(false); } }}>
      <FileDown className="size-5" />{t('downloadReport')}
    </Btn>
  );

  return (
    <div className="pt-1 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-[22px] font-black tracking-tight leading-none">{t('anTitle')}</h1>
        {admin && (
          <div className="flex rounded-full bg-muted p-1 border-2 border-foreground/10" role="tablist">
            {(['overview', 'ai', 'archive'] as const).map((v) => (
              <button key={v} role="tab" aria-selected={view === v} data-testid={`tab-analytics-${v}`} onClick={() => setView(v)}
                className={cn('h-9 px-2.5 rounded-full text-[13px] font-black', view === v ? 'bg-foreground text-background' : 'text-foreground')}>
                {t(v === 'overview' ? 'viewOverview' : v === 'ai' ? 'viewAi' : 'viewArchive')}
              </button>
            ))}
          </div>
        )}
      </div>
      {admin && view === 'archive' ? <ReportsArchive /> : admin && view === 'ai' ? <AiInsights /> : (<>
        <div className="rounded-[22px] bg-foreground text-background px-4 pt-3.5 pb-3 relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-1.5 hazard-stripe" />
          <div className="flex items-end justify-between gap-2 mt-0.5">
            <div className="text-[15px] font-black leading-tight">{t('totalChangeover')}</div>
            <div className="font-num text-[34px] font-black text-accent leading-none" data-testid="text-total-changeover">{m(tot.total)}</div>
          </div>
          <div className="text-[14px] font-bold mt-1.5">{t('totalBreakdown', { s: m(tot.stages), d: m(tot.delays), i: m(tot.incidents) })}</div>
        </div>

        <div className="grid grid-cols-3 gap-2">
          {[
            { k: t('jb16'), v: j16, c: 'bg-[hsl(var(--chart-1))]', ill: true, id: 'jb16' },
            { k: t('jb17'), v: j17, c: 'bg-[hsl(var(--chart-2))]', ill: true, id: 'jb17' },
            { k: t('currentRun'), v: a, c: 'bg-[hsl(var(--chart-3))]', ill: false, id: 'current' },
          ].map((x) => (
            <div key={x.id} data-testid={`card-compare-${x.id}`} className="rounded-[16px] bg-card border-2 border-foreground/12 px-2.5 py-2">
              <span className={cn('block h-2 w-7 rounded-full', x.c)} />
              <div className="font-num font-black text-[18px] mt-1.5 leading-none">{logged.length ? m(x.v) : '—'}</div>
              <div className="text-[13px] font-extrabold leading-tight mt-1">{x.k}</div>
              <div className="text-[11.5px] font-black text-[hsl(32_80%_28%)] mt-0.5">{x.ill ? `* ${t('illustrativeShort')}` : t('fourPhase')}</div>
            </div>
          ))}
        </div>

        <div className="rounded-[18px] bg-card border-2 border-foreground/12 p-2.5">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-[15px] font-black">{t('chartTitle')}</h2>
            <button data-testid="button-phase-details" disabled={!run} onClick={() => setPhasesOpen(true)} className="h-8 px-2.5 rounded-full bg-muted text-[13px] font-black inline-flex items-center gap-1 disabled:opacity-40"><ListTree className="size-4" />{t('details')}</button>
          </div>
          <ComparisonChart perStage={tot.perStage} />
        </div>

        <div className="rounded-[18px] bg-card border-2 border-primary/40 p-3">
          <div className="flex items-center gap-2 mb-1.5">
            <span className="flex-1 flex items-center gap-2 text-primary text-[16px] font-black"><Stethoscope className="size-5" />{t('diagnostic')}</span>
            {run && (
              <button data-testid="button-management-action" onClick={() => setMgmtOpen(true)} className="h-8 px-2.5 rounded-full bg-foreground text-background text-[12.5px] font-black inline-flex items-center gap-1">
                <ClipboardPen className="size-4" />{t('mgmtTitle').split(' / ')[0]}
              </button>
            )}
          </div>
          {!bullets.length ? (
            <div className="flex items-center gap-3"><BarChart3 className="size-7 text-primary shrink-0" /><div><div className="text-[16px] font-black">{t('noData')}</div><div className="text-[14px] font-bold">{run ? t('noDataBody') : t('diagNoData')}</div></div></div>
          ) : (
            <>
              <ul className="space-y-2 min-h-[132px]" data-testid="list-diagnostics">
                {bullets.slice(p * PER_PAGE, p * PER_PAGE + PER_PAGE).map((b, i) => (
                  <li key={`${p}-${i}`} className={cn('text-[15px] font-bold leading-snug ps-3 border-s-4 text-foreground break-words', b.tone === 'crit' ? 'border-destructive font-black' : b.tone === 'warn' ? 'border-accent font-black' : b.tone === 'ok' ? 'border-[hsl(150_40%_36%)]' : 'border-primary')}>{renderBullet(b, t)}</li>
                ))}
              </ul>
              {pages > 1 && (
                <div className="flex items-center justify-between mt-2">
                  <button data-testid="button-diag-prev" disabled={p === 0} onClick={() => setPage(p - 1)} className="size-10 rounded-full bg-muted grid place-items-center disabled:opacity-30" aria-label={t('prev')}><ChevronLeft className="size-5 rtl:-scale-x-100" /></button>
                  <span className="font-num text-[14px] font-black" data-testid="text-diag-page">{t('pageOf', { p: p + 1, n: pages })}</span>
                  <button data-testid="button-diag-next" disabled={p >= pages - 1} onClick={() => setPage(p + 1)} className="size-10 rounded-full bg-muted grid place-items-center disabled:opacity-30" aria-label={t('next')}><ChevronRight className="size-5 rtl:-scale-x-100" /></button>
                </div>
              )}
            </>
          )}
        </div>
      </>)}
      {run && <PhaseDetailsSheet run={run} config={config} now={now} open={phasesOpen} onClose={() => setPhasesOpen(false)} />}
      {run && <ManagementActionSheet reportId={run.id} open={mgmtOpen} onClose={() => setMgmtOpen(false)} onSaved={(action) => updateRun((r) => ({ ...r, managementAction: action }))} />}
      {slot && (view === 'overview' || !admin) ? createPortal(download, slot) : null}
    </div>
  );
}
