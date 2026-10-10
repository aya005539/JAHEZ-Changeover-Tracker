import { useState, type FormEvent } from 'react';
import { Siren } from 'lucide-react';
import { useStore } from '@/lib/store';
import { uid, type IncidentType } from '@/lib/model';
import { fromLocalInput, toLocalInput } from '@/lib/format';
import { playEmergency } from '@/lib/audio';
import { Btn, Field, Sheet, TextInput, inputCls } from './kit';

export function IncidentSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, updateRun, notify } = useStore();
  const [type, setType] = useState<IncidentType>('breakage');
  const [time, setTime] = useState(() => toLocalInput(Date.now()));
  const [dur, setDur] = useState('');
  const [err, setErr] = useState<{ time?: string; dur?: string }>({});

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const at = fromLocalInput(time);
    const er: typeof err = {};
    if (at == null) er.time = t('errDate');
    if (dur.trim() && !(/^\d+$/.test(dur.trim()) && Number(dur) > 0)) er.dur = t('errPositiveInt');
    setErr(er);
    if (Object.keys(er).length || at == null) return;
    const id = uid();
    playEmergency();
    updateRun((r) => ({ ...r, incidents: [...r.incidents, { id, type, at, durationMin: dur.trim() ? Number(dur) : null, resolvedAt: null }] }));
    notify(t('incidentLogged'), 'danger');
    setDur('');
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('emergencyTitle')} tone="danger">
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label={t('incidentType')}>
          <select data-testid="select-incident-type" value={type} onChange={(e) => setType(e.target.value as IncidentType)} className={inputCls()}>
            <option value="breakage">{t('type_breakage')}</option>
            <option value="injury">{t('type_injury')}</option>
            <option value="power">{t('type_power')}</option>
          </select>
        </Field>
        <Field label={t('incidentTime')} error={err.time}>
          <TextInput data-testid="input-incident-time" type="datetime-local" value={time} onChange={(e) => setTime(e.target.value)} error={!!err.time} />
        </Field>
        <Field label={t('incidentDuration')} hint={t('incidentDurationHint')} error={err.dur}>
          <TextInput data-testid="input-incident-duration" inputMode="numeric" value={dur} onChange={(e) => setDur(e.target.value)} error={!!err.dur} className="font-num" />
        </Field>
        <Btn type="submit" tone="danger" data-testid="button-submit-incident" className="w-full"><Siren className="size-4" />{t('submitIncident')}</Btn>
      </form>
    </Sheet>
  );
}
