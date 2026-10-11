import { useState } from 'react';
import { Link } from 'wouter';
import { FileDown, Power, Wrench, RotateCcw, Package, Timer, BellRing, ArrowRight, ShieldCheck } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';
import { runTimes } from '@/lib/model';
import { stopBuzzer } from '@/lib/audio';
import { downloadReport } from '@/lib/report';
import { archiveRun, getFollowup, getHistory } from '@/lib/archive';
import { dateTime, timeOnly } from '@/lib/format';
import { ProductionForm } from '@/components/ProductionForm';
import { Countdown } from '@/components/Countdown';
import { CriticalBanner, ReadinessAlert } from '@/components/Banners';
import { openChecklist } from '@/components/ReadinessChecklist';
import { Btn, Card, Sheet } from '@/components/kit';

export default function Dashboard() {
  const { t, lang, run, config, session, setRun, updateRun, notify } = useStore();
  const now = useNow(1000);
  const [overrideOpen, setOverrideOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [archiveErr, setArchiveErr] = useState(false);
  const rt = run ? runTimes(run, now) : null;
  const alertActive = !!rt?.alertReached && !run?.readyAt;
  const pendingAfterEnd = rt?.phase === 'ended' && !run?.readyAt;

  if (!run || !rt) return <ProductionForm />;

  const isAdmin = session?.role === 'admin';
  const resetRun = async () => {
    if (archiving) return;
    setArchiving(true);
    setArchiveErr(false);
    try {
      await archiveRun(run, config, session);
      stopBuzzer();
      setRun(null);
      setResetOpen(false);
      notify(t('archivedOk'));
    } catch {
      setArchiveErr(true);
    } finally {
      setArchiving(false);
    }
  };
  const override = () => {
    const at = Date.now();
    updateRun((r) => ({ ...r, endedAt: at, endedBy: 'override' }));
    setOverrideOpen(false);
  };

  const metrics = [
    { icon: Package, k: t('mTarget'), v: run.target, u: t('unitPiece'), id: 'target' },
    { icon: Timer, k: t('mDuration'), v: run.durationMin, u: t('unitMinute'), id: 'duration' },
    { icon: BellRing, k: t('mLead'), v: run.leadMin, u: t('unitMinute'), id: 'lead' },
  ];

  return (
    <div className="space-y-2.5 pt-1">
      <div className="flex items-end justify-between rise">
        <h1 className="text-[22px] font-black tracking-tight leading-none">{t('dashTitle')}</h1>
        <span className="text-[12px] font-bold font-num">#{run.id.toUpperCase()}</span>
      </div>

      <CriticalBanner run={run} now={now} />
      {(alertActive || pendingAfterEnd) && <ReadinessAlert onOpen={openChecklist} ended={pendingAfterEnd} />}
      {run.readyAt && (
        <div className="rounded-2xl bg-[hsl(150_42%_30%)] text-[hsl(40_30%_97%)] px-3 py-2 flex items-center gap-2 text-[14px] font-black" data-testid="status-ready">
          <ShieldCheck className="size-5 shrink-0" /><span className="flex-1">{t('readyConfirmed')}</span><span className="font-num">{timeOnly(run.readyAt, lang)}</span>
        </div>
      )}

      <Countdown run={run} now={now} />

      <div className="grid grid-cols-3 gap-2">
        {metrics.map(({ icon: Icon, k, v, u, id }) => {
          const len = String(v).length;
          return (
            <div key={id} data-testid={`metric-${id}`} className="rounded-[18px] bg-card border-2 border-foreground/12 px-2.5 py-2.5 flex flex-col min-w-0">
              <div className="flex items-start gap-1.5">
                <Icon className="size-4 text-primary shrink-0 mt-0.5" />
                <span className="text-[12.5px] font-extrabold leading-tight text-foreground break-words min-w-0">{k}</span>
              </div>
              <div className="mt-auto pt-1.5 flex items-baseline gap-1 flex-wrap">
                <span className={`metric-value font-num font-black leading-none text-foreground ${len > 6 ? 'text-[18px]' : len > 4 ? 'text-[22px]' : 'text-[27px]'}`} data-testid={`text-metric-${id}`}>{v}</span>
                <span className="text-[13px] font-black text-primary">{u}</span>
              </div>
            </div>
          );
        })}
      </div>

      {rt.phase === 'ended' ? (
        <Card className="p-3 border-primary/30 bg-primary/5 rise">
          <div className="text-[13px] font-bold">{t('endedAt')} {dateTime(rt.end, lang)}</div>
          <div className="text-[14px] font-black mt-0.5">{t(run.endedBy === 'override' ? 'endedBy_override' : 'endedBy_timer')}</div>
          <Link href="/changeover" data-testid="link-go-changeover" className="mt-3 min-h-12 rounded-2xl bg-primary text-primary-foreground font-semibold flex items-center justify-center gap-2">
            <Wrench className="size-4" />{t('goChangeover')}<ArrowRight className="size-4 rtl:-scale-x-100" />
          </Link>
        </Card>
      ) : isAdmin ? (
        <button data-testid="button-override" onClick={() => setOverrideOpen(true)}
          className="w-full rounded-[22px] border-2 border-dashed border-destructive/50 bg-destructive/5 p-3 flex items-center gap-3 text-start active:scale-[.98] transition-transform">
          <span className="size-11 rounded-2xl bg-destructive text-destructive-foreground grid place-items-center shrink-0"><Power className="size-5" /></span>
          <span><span className="block font-bold text-destructive">{t('override')}</span><span className="block text-[13px] font-bold">{t('overrideSub')}</span></span>
        </button>
      ) : null}

      <div className="grid grid-cols-2 gap-2">
        <Btn tone="ink" data-testid="button-download-report" onClick={async () => {
          try {
            const [followup, history] = await Promise.all([getFollowup(run.id), getHistory(run.id)]);
            await downloadReport({ ...run, managementAction: followup.action }, config, lang, session, undefined, { status: 'ok', data: history });
            notify(t('reportReady'));
          } catch { notify(t('downloadFailed'), 'danger'); }
        }}>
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
      <Sheet open={resetOpen} onClose={() => { if (!archiving) { setResetOpen(false); setArchiveErr(false); } }} title={t('newRunConfirmTitle')}>
        <p className="text-sm text-muted-foreground">{t('newRunConfirmBody')}</p>
        <div className="grid gap-2 mt-5">
          {archiveErr && <p role="alert" data-testid="text-archive-error" className="text-[14px] font-bold text-destructive">{t('archiveFailed')}</p>}
          <Btn tone="primary" data-testid="button-confirm-new-run" disabled={archiving} onClick={resetRun}>{archiving ? t('archiving') : t('newRunDo')}</Btn>
          <Btn tone="ghost" onClick={() => setResetOpen(false)}>{t('cancel')}</Btn>
        </div>
      </Sheet>
    </div>
  );
}
