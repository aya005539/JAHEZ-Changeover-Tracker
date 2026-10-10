import { useStore } from '@/lib/store';
import { label, stageMinutes, type Label, type StageLog } from '@/lib/model';
import { fromLocalInput, minutesLabel, toLocalInput } from '@/lib/format';
import { Card, inputCls } from './kit';
import { cn } from '@/lib/utils';

export function StageRow({ stage, index, log }: { stage: Label; index: number; log?: StageLog }) {
  const { t, lang, updateRun } = useStore();
  const mins = stageMinutes(log);
  const bad = log?.start != null && log?.end != null && log.end < log.start;

  const set = (field: 'start' | 'end', value: number | null) =>
    updateRun((r) => {
      const prev = r.stageLogs[stage.id] ?? { start: null, end: null };
      return { ...r, stageLogs: { ...r.stageLogs, [stage.id]: { ...prev, [field]: value } } };
    });

  const input = (field: 'start' | 'end', lbl: string) => {
    const v = log?.[field] ?? null;
    return (
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-1">
          <span className="text-[11px] font-semibold uppercase tracking-[.08em] text-muted-foreground">{lbl}</span>
          <button data-testid={`button-now-${field}-${stage.id}`} onClick={() => set(field, Date.now())} className="text-[11px] font-bold text-primary px-1.5 py-0.5 rounded">{t('nowBtn')}</button>
        </div>
        <input data-testid={`input-${field}-${stage.id}`} type="datetime-local" value={v != null ? toLocalInput(v) : ''} onChange={(e) => set(field, fromLocalInput(e.target.value))}
          className={cn(inputCls(field === 'end' && bad), 'text-[12.5px] px-2 min-h-11')} />
      </div>
    );
  };

  return (
    <Card className="p-3.5">
      <div className="flex items-center gap-3 mb-3">
        <span className={cn('size-8 rounded-xl grid place-items-center font-num font-bold text-sm', mins != null ? 'bg-primary text-primary-foreground' : 'bg-muted')}>{index + 1}</span>
        <span className="flex-1 font-bold text-[15px]">{label(stage, lang)}</span>
        <span className={cn('font-num text-[13px] font-bold', mins != null ? 'text-foreground' : 'text-muted-foreground')} data-testid={`text-stage-duration-${stage.id}`}>
          {mins != null ? minutesLabel(mins, lang) : t('notLogged')}
        </span>
      </div>
      <div className="flex gap-2">{input('start', t('actualStart'))}{input('end', t('actualEnd'))}</div>
      {bad && <p role="alert" className="text-[12px] text-destructive font-medium mt-1.5">{t('errEndBeforeStart')}</p>}
    </Card>
  );
}
