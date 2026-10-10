import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { FileDown, Stethoscope, BarChart3 } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';
import { JB16, JB17, label, sum, totals } from '@/lib/model';
import { minutesLabel } from '@/lib/format';
import { downloadReport } from '@/lib/report';
import { ComparisonChart } from '@/components/ComparisonChart';
import { Btn } from '@/components/kit';
import { ReportsArchive } from '@/components/ReportsArchive';
import { cn } from '@/lib/utils';

export default function Analytics() {
  const { t, lang, run, config, session, notify } = useStore();
  const now = useNow(5000);
  const [slot, setSlot] = useState<HTMLElement | null>(null);
  const [view, setView] = useState<'overview' | 'archive'>('overview');
  useEffect(() => { setSlot(document.getElementById('pinned-action')); }, []);
  const tot = totals(run, config, now);
  const m = (x: number) => minutesLabel(Math.round(x * 10) / 10, lang);
  const j16 = sum(JB16);
  const j17 = sum(JB17);
  const hasData = tot.total > 0;

  const diag: { text: string; tone: 'warn' | 'ok' | 'info' }[] = [];
  if (run && hasData) {
    let li = -1;
    tot.perStage.forEach((v, i) => { if (v != null && (li < 0 || v > (tot.perStage[li] ?? 0))) li = i; });
    if (li >= 0 && tot.stages > 0) {
      const v = tot.perStage[li] ?? 0;
      diag.push({ text: t('diagLongest', { stage: label(config.stages[li], lang), pct: `${Math.round((v / tot.total) * 100)}%`, min: m(v) }), tone: 'warn' });
    }
    const delta = tot.total - j17;
    diag.push({ text: t(delta <= 0 ? 'diagFaster' : 'diagSlower', { delta: m(Math.abs(delta)) }), tone: delta <= 0 ? 'ok' : 'warn' });
    if (run.endedAt) {
      const readyInTime = run.readyAt != null && run.readyAt <= run.endedAt;
      diag.push({ text: t(readyInTime ? 'diagReady' : 'diagNotReady'), tone: readyInTime ? 'ok' : 'warn' });
    }
    if (run.incidents.length) diag.push({ text: t('diagIncidents', { n: run.incidents.length, min: m(tot.incidents) }), tone: 'warn' });
    if (run.delays.length) {
      const top = [...run.delays].sort((a, b) => b.minutes - a.minutes)[0];
      diag.push({ text: t('diagDelays', { min: m(tot.delays), reason: top.reason }), tone: 'info' });
    }
  }

  const download = (
    <Btn tone="ink" data-testid="button-analytics-report" disabled={!run} className="w-full min-h-[52px] text-[16px] font-black" onClick={() => { if (run) { downloadReport(run, config, lang, session); notify(t('reportReady')); } }}>
      <FileDown className="size-5" />{t('downloadReport')}
    </Btn>
  );

  return (
    <div className="pt-1 space-y-2.5">
      <div className="flex items-center justify-between gap-2">
        <h1 className="text-[22px] font-black tracking-tight leading-none">{t('anTitle')}</h1>
        <div className="flex rounded-full bg-muted p-1 border-2 border-foreground/10" role="tablist">
          {(['overview', 'archive'] as const).map((v) => (
            <button key={v} role="tab" aria-selected={view === v} data-testid={`tab-analytics-${v}`} onClick={() => setView(v)}
              className={cn('h-9 px-3 rounded-full text-[13.5px] font-black', view === v ? 'bg-foreground text-background' : 'text-foreground')}>
              {t(v === 'overview' ? 'viewOverview' : 'viewArchive')}
            </button>
          ))}
        </div>
      </div>
      {view === 'archive' ? <ReportsArchive /> : (<>

      <div className="rounded-[22px] bg-foreground text-background px-4 pt-3.5 pb-3 relative overflow-hidden">
        <div className="absolute inset-x-0 top-0 h-1.5 hazard-stripe" />
        <div className="flex items-end justify-between gap-2 mt-0.5">
          <div className="text-[15px] font-black leading-tight">{t('totalChangeover')}</div>
          <div className="font-num text-[36px] font-black text-accent leading-none" data-testid="text-total-changeover">{m(tot.total)}</div>
        </div>
        <div className="text-[14px] font-bold mt-1.5">{t('totalBreakdown', { s: m(tot.stages), d: m(tot.delays), i: m(tot.incidents) })}</div>
      </div>

      <div className="grid grid-cols-3 gap-2">
        {[
          { k: t('jb16'), v: j16, c: 'bg-[hsl(var(--chart-1))]', ill: true },
          { k: t('jb17'), v: j17, c: 'bg-[hsl(var(--chart-2))]', ill: true },
          { k: t('currentRun'), v: tot.total, c: 'bg-[hsl(var(--chart-3))]', ill: false },
        ].map((x) => (
          <div key={x.k} className="rounded-[16px] bg-card border-2 border-foreground/12 px-2.5 py-2">
            <span className={cn('block h-2 w-7 rounded-full', x.c)} />
            <div className="font-num font-black text-[19px] mt-1.5 leading-none">{m(x.v)}</div>
            <div className="text-[13px] font-extrabold leading-tight mt-1">{x.k}</div>
            {x.ill && <div className="text-[11.5px] font-black text-[hsl(32_80%_28%)] mt-0.5">* {t('illustrativeShort')}</div>}
          </div>
        ))}
      </div>

      <div className="rounded-[18px] bg-card border-2 border-foreground/12 p-2.5">
        <h2 className="text-[15px] font-black mb-1">{t('chartTitle')}</h2>
        <ComparisonChart perStage={tot.perStage} />
      </div>

      <div className="rounded-[18px] bg-card border-2 border-primary/40 p-3">
        <div className="flex items-center gap-2 mb-1.5 text-primary text-[16px] font-black"><Stethoscope className="size-5" />{t('diagnostic')}</div>
        {!hasData ? (
          <div className="flex items-center gap-3"><BarChart3 className="size-7 text-primary shrink-0" /><div><div className="text-[16px] font-black">{t('noData')}</div><div className="text-[14px] font-bold">{run ? t('noDataBody') : t('diagNoData')}</div></div></div>
        ) : (
          <ul className="space-y-2" data-testid="list-diagnostics">
            {diag.map((d, i) => (
              <li key={i} className={cn('text-[15px] font-bold leading-snug ps-3 border-s-4 text-foreground', d.tone === 'warn' ? 'border-accent font-black' : d.tone === 'ok' ? 'border-[hsl(150_40%_36%)]' : 'border-primary')}>{d.text}</li>
            ))}
          </ul>
        )}
      </div>
      </>)}
      {slot && view === 'overview' ? createPortal(download, slot) : null}
    </div>
  );
}
