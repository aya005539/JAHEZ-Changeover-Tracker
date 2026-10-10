import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Play, Factory } from 'lucide-react';
import { useStore } from '@/lib/store';
import { uid } from '@/lib/model';
import { fromLocalInput, toLocalInput } from '@/lib/format';
import { unlockAudio } from '@/lib/audio';
import { Btn, Card, Field, TextInput } from './kit';
import type { DictKey } from '@/lib/i18n';

const isPosInt = (v: string) => /^\d+$/.test(v.trim()) && Number(v) > 0;

export function ProductionForm() {
  const { t, setRun } = useStore();
  const [v, setV] = useState({ start: toLocalInput(Date.now()), duration: '45', target: '1200', lead: '10' });
  const [errs, setErrs] = useState<Partial<Record<keyof typeof v, DictKey>>>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    unlockAudio();
    const er: typeof errs = {};
    const startAt = fromLocalInput(v.start);
    if (!v.start) er.start = 'errRequired'; else if (startAt == null) er.start = 'errDate';
    (['duration', 'target', 'lead'] as const).forEach((k) => {
      if (!v[k].trim()) er[k] = 'errRequired';
      else if (!isPosInt(v[k])) er[k] = 'errPositiveInt';
    });
    if (!er.duration && !er.lead && Number(v.lead) >= Number(v.duration)) er.lead = 'errLeadTooBig';
    setErrs(er);
    if (Object.keys(er).length || startAt == null) return;
    setRun({
      id: uid(), startAt, durationMin: Number(v.duration), target: Number(v.target), leadMin: Number(v.lead),
      endedAt: null, endedBy: null, checked: [], readyAt: null, stageLogs: {}, delays: [], incidents: [],
    });
  };

  const set = (k: keyof typeof v) => (e: ChangeEvent<HTMLInputElement>) => setV({ ...v, [k]: e.target.value });

  return (
    <form onSubmit={submit} noValidate className="production-form rise">
      <div className="production-heading flex items-start gap-3">
        <div className="size-11 rounded-2xl bg-accent grid place-items-center shrink-0"><Factory className="size-5" /></div>
        <div>
          <h1 className="text-[22px] font-black tracking-tight leading-tight">{t('newOrder')}</h1>
          <p className="text-[13px] text-muted-foreground mt-0.5">{t('newOrderSub')}</p>
        </div>
      </div>
      <Card className="production-fields">
        <Field label={t('startTime')} error={errs.start && t(errs.start)}>
          <TextInput data-testid="input-start-time" type="datetime-local" value={v.start} onChange={set('start')} error={!!errs.start} />
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label={t('duration')} error={errs.duration && t(errs.duration)}>
            <TextInput data-testid="input-duration" inputMode="numeric" value={v.duration} onChange={set('duration')} error={!!errs.duration} className="font-num" />
          </Field>
          <Field label={t('target')} error={errs.target && t(errs.target)}>
            <TextInput data-testid="input-target" inputMode="numeric" value={v.target} onChange={set('target')} error={!!errs.target} className="font-num" />
          </Field>
        </div>
        <div className="production-lead rounded-2xl bg-accent/12 border border-accent/40">
          <Field label={t('leadTime')} hint={t('leadHint')} error={errs.lead && t(errs.lead)}>
            <TextInput data-testid="input-lead" inputMode="numeric" value={v.lead} onChange={set('lead')} error={!!errs.lead} className="font-num bg-card" />
          </Field>
        </div>
        <Btn type="submit" data-testid="button-start-run" className="w-full"><Play className="size-4 rtl:-scale-x-100" />{t('startRun')}</Btn>
      </Card>
    </form>
  );
}
