import { useEffect, useState } from 'react';
import { Minus, Plus, Square, Trash2, Save, TimerReset } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';
import { applyManualEdit, label, stageLiveMinutes, stageState, withStageTotal, type Label, type StageLog } from '@/lib/model';
import { minutesLabel } from '@/lib/format';
import { Btn, Sheet, TextInput } from './kit';

const round1 = (n: number) => Math.round(n * 10) / 10;

export function StageAdjustSheet({ stage, log, open, onClose }: { stage: Label; log?: StageLog; open: boolean; onClose: () => void }) {
  const { t, lang, updateRun, notify, session } = useStore();
  const [reason, setReason] = useState('');
  const [reasonErr, setReasonErr] = useState(false);
  const now = useNow(1000);
  const state = stageState(log);
  const current = stageLiveMinutes(log, now);
  const [draft, setDraft] = useState('0');
  const [err, setErr] = useState(false);

  useEffect(() => {
    if (open) { setReason(''); setReasonErr(false); }
    if (open && state !== 'running') { setDraft(String(round1(current ?? 0))); setErr(false); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, state]);

  /** Non-audited write (Stop-now on a running timer is a normal stop, not a manual edit). */
  const write = (next: StageLog) => updateRun((r) => ({ ...r, stageLogs: { ...r.stageLogs, [stage.id]: next } }));
  /** Manual timing change — requires a non-blank reason and appends to editHistory. */
  const manual = (next: StageLog | undefined) => {
    if (!reason.trim()) { setReasonErr(true); return false; }
    updateRun((r) => applyManualEdit(r, stage.id, next, reason, session?.email ?? '—'));
    return true;
  };
  const parsed = draft.trim() === '' ? NaN : Number(draft.replace(',', '.'));
  const valid = Number.isFinite(parsed) && parsed >= 0;
  const bump = (d: number) => {
    const base = Number.isFinite(parsed) ? parsed : 0;
    setDraft(String(round1(Math.max(0, base + d))));
    setErr(false);
  };
  const save = () => {
    if (!valid) { setErr(true); return; }
    if (!manual(withStageTotal(log, parsed, Date.now()))) return;
    notify(t('adjusted'));
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title={`${t('adjustTitle')} · ${label(stage, lang)}`}>
      {state === 'running' ? (
        <div className="space-y-4">
          <div className="rounded-2xl bg-accent/30 border-2 border-accent p-4">
            <div className="text-[13px] font-black uppercase tracking-wide">{t('stageRunning')}</div>
            <div className="font-num text-[34px] font-black mt-1" dir="ltr">{minutesLabel(round1(current ?? 0), lang)}</div>
            <p className="text-[15px] font-bold mt-2 leading-snug">{t('adjustRunning')}</p>
          </div>
          <Btn tone="danger" className="w-full text-[16px] font-black" data-testid={`button-adjust-stop-${stage.id}`}
            onClick={() => { const at = Date.now(); write({ start: log?.start ?? at, end: at }); }}>
            <Square className="size-5" />{t('adjustStopNow')}
          </Btn>
        </div>
      ) : (
        <div className="space-y-4">
          <div className="text-center">
            <div className="font-num text-[44px] font-black leading-none" data-testid="text-adjust-preview">{valid ? minutesLabel(parsed, lang) : '—'}</div>
          </div>
          <div className="grid grid-cols-4 gap-2" dir="ltr">
            {[-5, -1, 1, 5].map((d) => (
              <button key={d} data-testid={`button-adjust-${d > 0 ? 'plus' : 'minus'}-${Math.abs(d)}`} onClick={() => bump(d)}
                className="min-h-14 rounded-2xl border-2 border-foreground/20 bg-card font-num text-[18px] font-black inline-flex items-center justify-center gap-0.5 active:scale-95">
                {d < 0 ? <Minus className="size-4" /> : <Plus className="size-4" />}{Math.abs(d)}
              </button>
            ))}
          </div>
          <label className="block">
            <span className="block text-[14px] font-black mb-1.5">{t('adjustExact')}</span>
            <TextInput data-testid="input-adjust-total" inputMode="decimal" value={draft} error={err}
              onChange={(e) => { setDraft(e.target.value); setErr(false); }} className="font-num text-[22px] font-black text-center min-h-14" />
            {err && <span role="alert" className="block text-[14px] font-bold text-destructive mt-1.5">{t('errNonNeg')}</span>}
          </label>
          <label className="block">
            <span className="block text-[14px] font-black mb-1.5">{t('editReason')} *</span>
            <TextInput data-testid="input-edit-reason" value={reason} maxLength={300} error={reasonErr} placeholder={t('editReasonPh')}
              onChange={(e) => { setReason(e.target.value); setReasonErr(false); }} className="text-[15px] font-bold" />
            {reasonErr && <span role="alert" className="block text-[14px] font-bold text-destructive mt-1.5">{t('editReasonErr')}</span>}
          </label>
          <Btn tone="primary" className="w-full text-[16px] font-black" data-testid="button-adjust-save" onClick={save}><Save className="size-5" />{t('adjustSave')}</Btn>
          {state !== 'idle' && (
            <div className="grid grid-cols-2 gap-2">
              <Btn tone="ghost" className="font-bold" data-testid="button-adjust-restart" onClick={() => { if (manual({ start: Date.now(), end: null })) onClose(); }}><TimerReset className="size-4" />{t('stageStart')}</Btn>
              <Btn tone="ghost" className="font-bold text-destructive" data-testid="button-adjust-clear" onClick={() => { if (manual(undefined)) onClose(); }}><Trash2 className="size-4" />{t('adjustReset')}</Btn>
            </div>
          )}
        </div>
      )}
    </Sheet>
  );
}
