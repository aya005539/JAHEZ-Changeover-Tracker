import { Check, ShieldCheck } from 'lucide-react';
import { useStore } from '@/lib/store';
import { label } from '@/lib/model';
import { stopBuzzer } from '@/lib/audio';
import { timeOnly } from '@/lib/format';
import { Btn, Card } from './kit';
import { cn } from '@/lib/utils';

export function ReadinessChecklist() {
  const { t, lang, run, config, updateRun } = useStore();
  if (!run) return null;
  const items = config.checklist;
  const done = items.filter((c) => run.checked.includes(c.id)).length;
  const all = done === items.length;
  const ready = !!run.readyAt;

  const toggle = (id: string) => {
    if (ready) return;
    updateRun((r) => ({ ...r, checked: r.checked.includes(id) ? r.checked.filter((x) => x !== id) : [...r.checked, id] }));
  };
  const confirm = () => {
    const at = Date.now();
    stopBuzzer();
    updateRun((r) => ({ ...r, readyAt: at }));
  };

  return (
    <Card className="p-4 rise">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold">{t('checklist')}</h3>
        <span className="text-[12px] font-num font-bold text-primary" data-testid="text-checklist-progress">{t('checklistProgress', { done, total: items.length })}</span>
      </div>
      <div className="h-1.5 rounded-full bg-muted overflow-hidden mb-3">
        <div className="h-full bg-primary origin-left rtl:origin-right transition-transform duration-500" style={{ transform: `scaleX(${items.length ? done / items.length : 1})` }} />
      </div>
      {items.length === 0 && <p className="text-sm text-muted-foreground mb-3">{t('checklistEmpty')}</p>}
      <ul className="space-y-2">
        {items.map((c) => {
          const on = run.checked.includes(c.id);
          return (
            <li key={c.id}>
              <button data-testid={`checkbox-item-${c.id}`} onClick={() => toggle(c.id)} disabled={ready}
                className={cn('w-full min-h-14 flex items-center gap-3 rounded-2xl border px-3 py-2.5 text-start transition-colors', on ? 'bg-primary/8 border-primary/40' : 'bg-background border-border')}>
                <span className={cn('size-7 rounded-lg border-2 grid place-items-center shrink-0 transition-colors', on ? 'bg-primary border-primary text-primary-foreground' : 'border-input')}>
                  {on && <Check className="size-4" strokeWidth={3} />}
                </span>
                <span className={cn('text-[14px] leading-snug', on && 'text-muted-foreground')}>{label(c, lang)}</span>
              </button>
            </li>
          );
        })}
      </ul>
      {ready ? (
        <div className="mt-4 rounded-2xl bg-[hsl(150_40%_36%)] text-background p-3.5 flex items-center gap-3" data-testid="status-ready">
          <ShieldCheck className="size-6 shrink-0" />
          <div><div className="font-bold">{t('readyConfirmed')}</div><div className="text-[12px] opacity-80">{t('readyAtLabel')} {timeOnly(run.readyAt, lang)}</div></div>
        </div>
      ) : (
        <Btn data-testid="button-confirm-ready" tone="primary" disabled={!all} onClick={confirm} className="w-full mt-4 text-[14px] leading-tight py-3">
          <ShieldCheck className="size-5 shrink-0" />{t('confirmReady')}
        </Btn>
      )}
    </Card>
  );
}
