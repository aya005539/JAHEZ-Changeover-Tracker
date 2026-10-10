import { useState, type FormEvent } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { useStore } from '@/lib/store';
import { uid } from '@/lib/model';
import { minutesLabel } from '@/lib/format';
import { Btn, Sheet, TextInput } from './kit';

export function DelaysSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang, run, updateRun } = useStore();
  const [reason, setReason] = useState('');
  const [mins, setMins] = useState('');
  const [err, setErr] = useState<{ reason?: boolean; mins?: boolean }>({});
  if (!run) return null;

  const add = (e: FormEvent) => {
    e.preventDefault();
    const er = { reason: !reason.trim(), mins: !(/^\d+$/.test(mins.trim()) && Number(mins) > 0) };
    setErr(er);
    if (er.reason || er.mins) return;
    const id = uid();
    updateRun((r) => ({ ...r, delays: [...r.delays, { id, reason: reason.trim(), minutes: Number(mins) }] }));
    setReason(''); setMins('');
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('delays')}>
      <form onSubmit={add} noValidate className="flex gap-2 items-start">
        <TextInput data-testid="input-delay-reason" placeholder={t('delayReason')} value={reason} onChange={(e) => setReason(e.target.value)} error={err.reason} className="flex-1 text-[16px] font-bold" />
        <TextInput data-testid="input-delay-minutes" inputMode="numeric" placeholder={t('delayMinutes')} value={mins} onChange={(e) => setMins(e.target.value)} error={err.mins} className="w-20 font-num px-2 text-center text-[16px] font-bold" />
        <Btn type="submit" data-testid="button-add-delay" className="w-12 px-0" aria-label={t('addDelay')}><Plus className="size-5" /></Btn>
      </form>
      {err.reason && <p role="alert" className="text-[14px] font-bold text-destructive mt-1.5">{t('errReason')}</p>}
      {err.mins && <p role="alert" className="text-[14px] font-bold text-destructive mt-1.5">{t('errPositiveInt')}</p>}
      <ul className="mt-3 divide-y-2 divide-border">
        {run.delays.length === 0 && <li className="text-[15px] font-bold py-3">{t('noDelays')}</li>}
        {run.delays.map((d) => (
          <li key={d.id} className="flex items-center gap-3 py-2.5" data-testid={`row-delay-${d.id}`}>
            <span className="flex-1 text-[16px] font-bold break-words min-w-0">{d.reason}</span>
            <span className="font-num text-[16px] font-black">{minutesLabel(d.minutes, lang)}</span>
            <button data-testid={`button-remove-delay-${d.id}`} aria-label={t('remove')} onClick={() => updateRun((r) => ({ ...r, delays: r.delays.filter((x) => x.id !== d.id) }))} className="size-10 grid place-items-center rounded-full bg-muted"><Trash2 className="size-4" /></button>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
