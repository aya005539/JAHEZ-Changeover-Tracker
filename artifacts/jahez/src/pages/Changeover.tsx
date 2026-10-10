import { useState } from 'react';
import { Link } from 'wouter';
import { Lock, Siren, ClipboardList, AlertOctagon, ChevronLeft } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';
import { isOngoing, runTimes, totals } from '@/lib/model';
import { minutesLabel } from '@/lib/format';
import { StageRow } from '@/components/StageRow';
import { IncidentSheet } from '@/components/IncidentSheet';
import { DelaysSheet } from '@/components/DelaysSheet';
import { IncidentsListSheet } from '@/components/IncidentsListSheet';
import { CriticalBanner } from '@/components/Banners';
import { Empty } from '@/components/kit';
import { cn } from '@/lib/utils';

export default function Changeover() {
  const { t, lang, run, config } = useStore();
  const now = useNow(1000);
  const [incOpen, setIncOpen] = useState(false);
  const [delOpen, setDelOpen] = useState(false);
  const [listOpen, setListOpen] = useState(false);

  const rt = run ? runTimes(run, now) : null;
  if (!run || !rt || rt.phase !== 'ended') {
    return (
      <Empty icon={<Lock className="size-7" />} title={t('coLocked')} body={t('coLockedBody')}>
        <Link href="/dashboard" data-testid="link-back-dashboard" className="min-h-12 rounded-2xl bg-primary text-primary-foreground font-semibold flex items-center justify-center">{t('backDashboard')}</Link>
      </Empty>
    );
  }
  const tot = totals(run, config, now);
  const live = run.incidents.filter(isOngoing).length;

  return (
    <div className="pt-1 space-y-2.5 bold-screen">
      <div className="flex items-end justify-between gap-2">
        <h1 className="text-[22px] font-black tracking-tight leading-none">{t('coTitle')}</h1>
        <span className="font-num text-[15px] font-black" data-testid="text-co-total">{minutesLabel(Math.round(tot.total * 10) / 10, lang)}</span>
      </div>

      <button data-testid="button-log-emergency" onClick={() => setIncOpen(true)}
        className="w-full rounded-[20px] overflow-hidden bg-destructive text-destructive-foreground active:scale-[.98] transition-transform shadow-[0_12px_26px_-14px_hsl(6_78%_40%)]">
        <div className="h-2 hazard-stripe" />
        <div className="px-4 py-3 flex items-center gap-3">
          <span className="size-10 rounded-full bg-background text-destructive grid place-items-center shrink-0"><Siren className="size-5" /></span>
          <span className="font-black text-[18px] tracking-tight text-start">{t('emergencyBtn')}</span>
        </div>
      </button>
      <CriticalBanner run={run} now={now} compact />

      <h2 className="text-[15px] font-black pt-0.5">{t('stages')}</h2>
      <div className="space-y-2">
        {config.stages.map((s, i) => <StageRow key={s.id} stage={s} index={i} log={run.stageLogs[s.id]} now={now} />)}
      </div>

      <div className="grid grid-cols-2 gap-2 pt-0.5">
        <button data-testid="button-open-delays" onClick={() => setDelOpen(true)} className="min-h-[56px] rounded-[18px] border-2 border-foreground/15 bg-card px-3 flex items-center gap-2 text-start active:scale-[.98]">
          <ClipboardList className="size-5 shrink-0 text-primary" />
          <span className="flex-1 min-w-0"><span className="block text-[15px] font-black leading-tight">{t('delays')}</span><span className="block font-num text-[13px] font-bold">{run.delays.length} · {minutesLabel(tot.delays, lang)}</span></span>
          <ChevronLeft className="size-4 ltr:rotate-180 shrink-0" />
        </button>
        <button data-testid="button-open-incidents" onClick={() => setListOpen(true)} className={cn('min-h-[56px] rounded-[18px] border-2 px-3 flex items-center gap-2 text-start active:scale-[.98]', live ? 'border-destructive bg-destructive/8' : 'border-foreground/15 bg-card')}>
          <AlertOctagon className="size-5 shrink-0 text-destructive" />
          <span className="flex-1 min-w-0"><span className="block text-[15px] font-black leading-tight">{t('incidents')}</span><span className="block font-num text-[13px] font-bold">{run.incidents.length} · {minutesLabel(Math.round(tot.incidents * 10) / 10, lang)}</span></span>
          <ChevronLeft className="size-4 ltr:rotate-180 shrink-0" />
        </button>
      </div>

      <IncidentSheet open={incOpen} onClose={() => setIncOpen(false)} />
      <DelaysSheet open={delOpen} onClose={() => setDelOpen(false)} />
      <IncidentsListSheet open={listOpen} onClose={() => setListOpen(false)} />
    </div>
  );
}
