import { useState, type FormEvent } from 'react';
import { Link } from 'wouter';
import { Lock, Siren, Plus, Trash2, CheckCircle2, ClipboardList } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';
import { incidentMinutes, isOngoing, runTimes, uid } from '@/lib/model';
import { dateTime, minutesLabel } from '@/lib/format';
import type { DictKey } from '@/lib/i18n';
import { StageRow } from '@/components/StageRow';
import { IncidentSheet } from '@/components/IncidentSheet';
import { CriticalBanner } from '@/components/Banners';
import { Btn, Card, Empty, SectionTitle, TextInput } from '@/components/kit';
import { cn } from '@/lib/utils';

export default function Changeover() {
  const { t, lang, run, config, updateRun } = useStore();
  const now = useNow(1000);
  const [incOpen, setIncOpen] = useState(false);
  const [reason, setReason] = useState('');
  const [mins, setMins] = useState('');
  const [err, setErr] = useState<{ reason?: boolean; mins?: boolean }>({});

  const rt = run ? runTimes(run, now) : null;
  if (!run || !rt || rt.phase !== 'ended') {
    return (
      <Empty icon={<Lock className="size-7" />} title={t('coLocked')} body={t('coLockedBody')}>
        <Link href="/dashboard" data-testid="link-back-dashboard" className="min-h-12 rounded-2xl bg-primary text-primary-foreground font-semibold flex items-center justify-center">{t('backDashboard')}</Link>
      </Empty>
    );
  }

  const addDelay = (e: FormEvent) => {
    e.preventDefault();
    const er = { reason: !reason.trim(), mins: !(/^\d+$/.test(mins.trim()) && Number(mins) > 0) };
    setErr(er);
    if (er.reason || er.mins) return;
    const id = uid();
    updateRun((r) => ({ ...r, delays: [...r.delays, { id, reason: reason.trim(), minutes: Number(mins) }] }));
    setReason(''); setMins('');
  };

  return (
    <div className="pt-2">
      <h1 className="text-[22px] font-black tracking-tight rise">{t('coTitle')}</h1>
      <div className="mt-3 space-y-3">
        <CriticalBanner run={run} now={now} compact />
        <button data-testid="button-log-emergency" onClick={() => setIncOpen(true)}
          className="w-full rounded-[22px] overflow-hidden bg-destructive text-destructive-foreground active:scale-[.98] transition-transform shadow-[0_14px_30px_-14px_hsl(6_78%_40%)]">
          <div className="h-2 hazard-stripe" />
          <div className="p-4 flex items-center gap-3">
            <span className="size-11 rounded-full bg-background text-destructive grid place-items-center"><Siren className="size-5" /></span>
            <span className="font-black text-[17px] tracking-tight">{t('emergencyBtn')}</span>
          </div>
        </button>
      </div>

      <SectionTitle>{t('stages')}</SectionTitle>
      <p className="text-[13px] text-muted-foreground -mt-2 mb-3">{t('stagesHint')}</p>
      <div className="space-y-2.5">
        {config.stages.map((s, i) => <StageRow key={s.id} stage={s} index={i} log={run.stageLogs[s.id]} />)}
      </div>

      <SectionTitle>{t('delays')}</SectionTitle>
      <Card className="p-3.5">
        <form onSubmit={addDelay} noValidate className="flex gap-2 items-start">
          <div className="flex-1">
            <TextInput data-testid="input-delay-reason" placeholder={t('delayReason')} value={reason} onChange={(e) => setReason(e.target.value)} error={err.reason} />
            {err.reason && <p role="alert" className="text-[12px] text-destructive mt-1">{t('errReason')}</p>}
          </div>
          <div className="w-20">
            <TextInput data-testid="input-delay-minutes" inputMode="numeric" placeholder={t('delayMinutes')} value={mins} onChange={(e) => setMins(e.target.value)} error={err.mins} className="font-num px-2 text-center" />
          </div>
          <Btn type="submit" data-testid="button-add-delay" className="w-12 px-0" aria-label={t('addDelay')}><Plus className="size-5" /></Btn>
        </form>
        {err.mins && <p role="alert" className="text-[12px] text-destructive mt-1">{t('errPositiveInt')}</p>}
        <ul className="mt-3 divide-y divide-border">
          {run.delays.length === 0 && <li className="text-[13px] text-muted-foreground py-2">{t('noDelays')}</li>}
          {run.delays.map((d) => (
            <li key={d.id} className="flex items-center gap-3 py-2.5" data-testid={`row-delay-${d.id}`}>
              <ClipboardList className="size-4 text-accent-foreground/60 shrink-0" />
              <span className="flex-1 text-[14px] break-words min-w-0">{d.reason}</span>
              <span className="font-num text-[13px] font-bold">{minutesLabel(d.minutes, lang)}</span>
              <button data-testid={`button-remove-delay-${d.id}`} aria-label={t('remove')} onClick={() => updateRun((r) => ({ ...r, delays: r.delays.filter((x) => x.id !== d.id) }))} className="size-9 grid place-items-center rounded-full text-muted-foreground"><Trash2 className="size-4" /></button>
            </li>
          ))}
        </ul>
      </Card>

      <SectionTitle>{t('incidents')}</SectionTitle>
      <div className="space-y-2">
        {run.incidents.length === 0 && <Card className="p-4 text-[13px] text-muted-foreground">{t('noIncidents')}</Card>}
        {[...run.incidents].reverse().map((i) => {
          const live = isOngoing(i);
          return (
            <Card key={i.id} className={cn('p-3.5', live && 'border-destructive/50 bg-destructive/5')}>
              <div className="flex items-center gap-3" data-testid={`row-incident-${i.id}`}>
                <span className={cn('size-9 rounded-xl grid place-items-center', live ? 'bg-destructive text-destructive-foreground' : 'bg-muted text-muted-foreground')}><Siren className="size-4" /></span>
                <div className="flex-1 min-w-0">
                  <div className="font-bold text-[14px]">{t(`type_${i.type}` as DictKey)}</div>
                  <div className="text-[12px] text-muted-foreground">{dateTime(i.at, lang)}</div>
                </div>
                <div className="text-end">
                  <div className="font-num font-bold text-[14px]">{minutesLabel(Math.floor(incidentMinutes(i, now) * 10) / 10, lang)}</div>
                  <div className={cn('text-[11px] font-bold uppercase', live ? 'text-destructive' : 'text-[hsl(150_40%_32%)]')}>{live ? t('ongoing') : t('resolved')}</div>
                </div>
              </div>
              {live && (
                <Btn tone="ghost" data-testid={`button-resolve-${i.id}`} className="w-full mt-3 min-h-11 text-[14px]" onClick={() => { const at = Date.now(); updateRun((r) => ({ ...r, incidents: r.incidents.map((x) => (x.id === i.id ? { ...x, resolvedAt: at } : x)) })); }}>
                  <CheckCircle2 className="size-4" />{t('resolveBtn')}
                </Btn>
              )}
            </Card>
          );
        })}
      </div>
      <IncidentSheet open={incOpen} onClose={() => setIncOpen(false)} />
    </div>
  );
}
