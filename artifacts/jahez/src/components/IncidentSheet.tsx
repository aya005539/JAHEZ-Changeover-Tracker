import { useState, type FormEvent } from 'react';
import { Siren, Clock } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';
import { uid, type IncidentType } from '@/lib/model';
import { timeOnly } from '@/lib/format';
import { playEmergency } from '@/lib/audio';
import { Btn, Sheet, TextInput } from './kit';
import { cn } from '@/lib/utils';

const TYPES: IncidentType[] = ['breakage', 'injury', 'power'];

export function IncidentSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang, updateRun, notify } = useStore();
  const now = useNow(15000);
  const [type, setType] = useState<IncidentType>('breakage');
  const [dur, setDur] = useState('');
  const [err, setErr] = useState(false);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const bad = !!dur.trim() && !(/^\d+$/.test(dur.trim()) && Number(dur) > 0);
    setErr(bad);
    if (bad) return;
    const id = uid();
    const at = Date.now();
    playEmergency();
    updateRun((r) => ({ ...r, incidents: [...r.incidents, { id, type, at, durationMin: dur.trim() ? Number(dur) : null, resolvedAt: null }] }));
    notify(t('incidentLogged'), 'danger');
    setDur('');
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('emergencyTitle')} tone="danger">
      <form onSubmit={submit} noValidate className="space-y-4">
        <div>
          <span className="block text-[14px] font-black mb-2">{t('incidentType')}</span>
          <div className="grid gap-2">
            {TYPES.map((k) => (
              <button type="button" key={k} data-testid={`button-incident-type-${k}`} onClick={() => setType(k)} aria-pressed={type === k}
                className={cn('min-h-12 rounded-2xl border-2 px-4 text-start text-[16px] font-black transition-colors', type === k ? 'bg-destructive text-destructive-foreground border-destructive' : 'bg-card border-foreground/20')}>
                {t(`type_${k}`)}
              </button>
            ))}
          </div>
        </div>
        <div className="flex items-center gap-2 rounded-2xl bg-muted px-4 py-3 text-[15px] font-black" data-testid="text-incident-time">
          <Clock className="size-4" />{t('incidentNow')} · <span className="font-num">{timeOnly(now, lang)}</span>
        </div>
        <label className="block">
          <span className="block text-[14px] font-black mb-1.5">{t('incidentDuration')}</span>
          <TextInput data-testid="input-incident-duration" inputMode="numeric" value={dur} onChange={(e) => { setDur(e.target.value); setErr(false); }} error={err} className="font-num text-[18px] font-bold" />
          {err && <span role="alert" className="block text-[14px] font-bold text-destructive mt-1.5">{t('errPositiveInt')}</span>}
        </label>
        <Btn type="submit" tone="danger" data-testid="button-submit-incident" className="w-full text-[16px] font-black"><Siren className="size-5" />{t('submitIncident')}</Btn>
      </form>
    </Sheet>
  );
}
