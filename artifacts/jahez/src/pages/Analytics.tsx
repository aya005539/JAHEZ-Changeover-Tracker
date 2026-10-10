import { FileDown, Stethoscope, Info, BarChart3 } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';
import { JB16, JB17, label, sum, totals } from '@/lib/model';
import { minutesLabel } from '@/lib/format';
import { downloadReport } from '@/lib/report';
import { ComparisonChart } from '@/components/ComparisonChart';
import { Btn, Card, Empty, SectionTitle } from '@/components/kit';
import { cn } from '@/lib/utils';

export default function Analytics() {
  const { t, lang, run, config, session, notify } = useStore();
  const now = useNow(5000);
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

  return (
    <div className="pt-2">
      <h1 className="text-[22px] font-black tracking-tight rise">{t('anTitle')}</h1>

      <div className="mt-3 rounded-[26px] bg-foreground text-background p-5 relative overflow-hidden rise">
        <div className="absolute inset-x-0 top-0 h-1.5 hazard-stripe" />
        <div className="text-[11px] uppercase tracking-[.14em] text-background/60 mt-1">{t('totalChangeover')}</div>
        <div className="font-num text-[44px] font-bold text-accent leading-none mt-2" data-testid="text-total-changeover">{m(tot.total)}</div>
        <div className="text-[12px] text-background/65 mt-3">{t('totalBreakdown', { s: m(tot.stages), d: m(tot.delays), i: m(tot.incidents) })}</div>
      </div>

      <SectionTitle right={<span className="text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full bg-accent/25 text-[hsl(32_80%_30%)]">{t('illustrative')}</span>}>{t('comparison')}</SectionTitle>
      <div className="grid grid-cols-3 gap-2">
        {[
          { k: `${t('jb16')}*`, v: j16, c: 'bg-[hsl(var(--chart-1))]' },
          { k: `${t('jb17')}*`, v: j17, c: 'bg-[hsl(var(--chart-2))]' },
          { k: t('currentRun'), v: tot.total, c: 'bg-[hsl(var(--chart-3))]' },
        ].map((x) => (
          <Card key={x.k} className="p-3">
            <span className={cn('block h-1.5 w-6 rounded-full', x.c)} />
            <div className="font-num font-bold text-[17px] mt-2">{m(x.v)}</div>
            <div className="text-[10.5px] text-muted-foreground leading-tight mt-0.5">{x.k}</div>
          </Card>
        ))}
      </div>
      <p className="text-[11px] text-muted-foreground mt-2 flex gap-1.5"><Info className="size-3.5 shrink-0 mt-px" />* {t('illustrativeNote')} ({Math.round((1 - j17 / j16) * 1000) / 10}% {t('reduction')})</p>

      <SectionTitle>{t('chartTitle')}</SectionTitle>
      <Card className="p-3">
        <ComparisonChart perStage={tot.perStage} />
      </Card>

      <SectionTitle>{t('diagnostic')}</SectionTitle>
      {!hasData ? (
        <Card><Empty icon={<BarChart3 className="size-7" />} title={t('noData')} body={t('noDataBody')} /></Card>
      ) : (
        <Card className="p-4 border-primary/30">
          <div className="flex items-center gap-2 mb-2 text-primary font-bold"><Stethoscope className="size-4" />{t('diagnostic')}</div>
          <ul className="space-y-2.5" data-testid="list-diagnostics">
            {diag.map((d, i) => (
              <li key={i} className={cn('text-[14px] leading-snug ps-3 border-s-[3px]', d.tone === 'warn' ? 'border-accent font-semibold' : d.tone === 'ok' ? 'border-[hsl(150_40%_36%)]' : 'border-primary/40 text-muted-foreground')}>{d.text}</li>
            ))}
          </ul>
        </Card>
      )}
      {!run && <p className="text-[12px] text-muted-foreground mt-2">{t('diagNoData')}</p>}

      <Btn tone="ink" data-testid="button-analytics-report" disabled={!run} className="w-full mt-5" onClick={() => { if (run) { downloadReport(run, config, lang, session); notify(t('reportReady')); } }}>
        <FileDown className="size-4" />{t('downloadReport')}
      </Btn>
    </div>
  );
}
