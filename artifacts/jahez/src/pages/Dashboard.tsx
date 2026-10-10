import { useEffect, useRef, useState } from 'react';
import { Link } from 'wouter';
import { FileDown, Power, Wrench, RotateCcw, Package, Timer, BellRing, ArrowRight } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';
import { runTimes } from '@/lib/model';
import { stopBuzzer, unlockAudio } from '@/lib/audio';
import { downloadReport } from '@/lib/report';
import { dateTime } from '@/lib/format';
import { ProductionForm } from '@/components/ProductionForm';
import { Countdown } from '@/components/Countdown';
import { CriticalBanner, ReadinessAlert } from '@/components/Banners';
import { ReadinessChecklist } from '@/components/ReadinessChecklist';
import { Btn, Card, Sheet } from '@/components/kit';

export default function Dashboard() {
  const { t, lang, run, config, session, setRun, updateRun, notify } = useStore();
  const now = useNow(1000);
  const [checkOpen, setCheckOpen] = useState(false);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const rt = run ? runTimes(run, now) : null;
  const alertActive = !!rt?.alertReached && !run?.readyAt;
  const wasAlert = useRef(false);

  useEffect(() => {
    if (alertActive && !wasAlert.current) setCheckOpen(false);
    wasAlert.current = alertActive;
  }, [alertActive]);

  if (!run || !rt) return <ProductionForm />;

  const isAdmin = session?.role === 'admin';
  const override = () => {
    const at = Date.now();
    updateRun((r) => ({ ...r, endedAt: at, endedBy: 'override' }));
    setOverrideOpen(false);
  };

  return (
    <div className="space-y-3 pt-2">
      <div className="flex items-end justify-between rise">
        <h1 className="text-[22px] font-black tracking-tight">{t('dashTitle')}</h1>
        <span className="text-[11px] text-muted-foreground font-num">#{run.id.toUpperCase()}</span>
      </div>

      <CriticalBanner run={run} now={now} />

      {alertActive && <ReadinessAlert open={checkOpen} onToggle={() => { unlockAudio(); setCheckOpen(!checkOpen); }} />}
      {alertActive && checkOpen && <ReadinessChecklist />}

      <Countdown run={run} now={now} />

      <div className="grid grid-cols-3 gap-2">
        {[
          { icon: Package, k: t('target'), v: `${run.target}` },
          { icon: Timer, k: t('duration'), v: `${run.durationMin}` },
          { icon: BellRing, k: t('leadTime'), v: `${run.leadMin}` },
        ].map(({ icon: Icon, k, v }) => (
          <Card key={k} className="p-3">
            <Icon className="size-4 text-primary" />
            <div className="font-num text-[20px] font-bold mt-1.5">{v}</div>
            <div className="text-[10.5px] text-muted-foreground leading-tight mt-0.5 line-clamp-2">{k}</div>
          </Card>
        ))}
      </div>

      {!alertActive && rt.phase !== 'scheduled' && (run.readyAt || run.checked.length > 0 || rt.phase === 'ended') && <ReadinessChecklist />}

      {rt.phase === 'ended' ? (
        <Card className="p-4 border-primary/30 bg-primary/5 rise">
          <div className="text-[12px] font-semibold text-muted-foreground">{t('endedAt')} {dateTime(rt.end, lang)}</div>
          <div className="text-[13px] font-semibold mt-0.5">{t(run.endedBy === 'override' ? 'endedBy_override' : 'endedBy_timer')}</div>
          <Link href="/changeover" data-testid="link-go-changeover" className="mt-3 min-h-12 rounded-2xl bg-primary text-primary-foreground font-semibold flex items-center justify-center gap-2">
            <Wrench className="size-4" />{t('goChangeover')}<ArrowRight className="size-4 rtl:-scale-x-100" />
          </Link>
        </Card>
      ) : isAdmin ? (
        <button data-testid="button-override" onClick={() => setOverrideOpen(true)}
          className="w-full rounded-[22px] border-2 border-dashed border-destructive/50 bg-destructive/5 p-4 flex items-center gap-3 text-start active:scale-[.98] transition-transform">
          <span className="size-11 rounded-2xl bg-destructive text-destructive-foreground grid place-items-center shrink-0"><Power className="size-5" /></span>
          <span><span className="block font-bold text-destructive">{t('override')}</span><span className="block text-[13px] text-muted-foreground">{t('overrideSub')}</span></span>
        </button>
      ) : null}

      <div className="grid grid-cols-2 gap-2 pt-1">
        <Btn tone="ink" data-testid="button-download-report" onClick={() => { downloadReport(run, config, lang, session); notify(t('reportReady')); }}>
          <FileDown className="size-4" />{t('downloadReport')}
        </Btn>
        <Btn tone="ghost" data-testid="button-new-run" onClick={() => setResetOpen(true)}>
          <RotateCcw className="size-4" />{t('newRun')}
        </Btn>
      </div>

      <Sheet open={overrideOpen} onClose={() => setOverrideOpen(false)} title={t('overrideConfirmTitle')} tone="danger">
        <p className="text-sm text-muted-foreground">{t('overrideConfirmBody')}</p>
        <div className="grid gap-2 mt-5">
          <Btn tone="danger" data-testid="button-confirm-override" onClick={override}><Power className="size-4" />{t('overrideDo')}</Btn>
          <Btn tone="ghost" onClick={() => setOverrideOpen(false)}>{t('cancel')}</Btn>
        </div>
      </Sheet>
      <Sheet open={resetOpen} onClose={() => setResetOpen(false)} title={t('newRunConfirmTitle')}>
        <p className="text-sm text-muted-foreground">{t('newRunConfirmBody')}</p>
        <div className="grid gap-2 mt-5">
          <Btn tone="primary" data-testid="button-confirm-new-run" onClick={() => { stopBuzzer(); setRun(null); setResetOpen(false); }}>{t('newRunDo')}</Btn>
          <Btn tone="ghost" onClick={() => setResetOpen(false)}>{t('cancel')}</Btn>
        </div>
      </Sheet>
    </div>
  );
}
