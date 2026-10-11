import { useState } from 'react';
import { Play, Square, Pencil, StickyNote } from 'lucide-react';
import { PhaseNotesSheet } from './PhaseNotesSheet';
import { useStore } from '@/lib/store';
import { isEdited, label, stageLiveMinutes, stageState, type Label, type StageLog } from '@/lib/model';
import { clock, minutesLabel, timeOnly } from '@/lib/format';
import { StageAdjustSheet } from './StageAdjustSheet';
import { cn } from '@/lib/utils';

export function StageRow({ stage, index, log, now }: { stage: Label; index: number; log?: StageLog; now: number }) {
  const { t, lang, updateRun, run } = useStore();
  const [adjust, setAdjust] = useState(false);
  const [notes, setNotes] = useState(false);
  const edited = !!run && isEdited(run, stage.id);
  const hasNote = !!run?.phaseNotes?.[stage.id];
  const state = stageState(log);
  const mins = stageLiveMinutes(log, now);

  const set = (next: StageLog) => updateRun((r) => ({ ...r, stageLogs: { ...r.stageLogs, [stage.id]: next } }));
  const start = () => set({ start: Date.now(), end: null });
  const stop = () => { const at = Date.now(); set({ start: log?.start ?? at, end: at }); };

  const status =
    state === 'running' ? t('stageStartedAt', { time: timeOnly(log?.start, lang) })
    : state === 'done' ? t('stageDone')
    : state === 'invalid' ? t('stageInvalid')
    : t('stageIdle');

  return (
    <div data-testid={`card-stage-${stage.id}`}
      className={cn('rounded-[18px] border-2 px-2.5 py-2 flex items-center gap-2.5 transition-colors',
        state === 'running' ? 'bg-accent/25 border-accent' : state === 'done' ? 'bg-card border-primary/50' : state === 'invalid' ? 'bg-destructive/8 border-destructive/60' : 'bg-card border-foreground/15')}>
      <span className={cn('size-9 shrink-0 rounded-xl grid place-items-center font-num font-black text-[16px]',
        state === 'done' ? 'bg-primary text-primary-foreground' : state === 'running' ? 'bg-foreground text-accent' : 'bg-muted text-foreground')}>{index + 1}</span>
      <div className="flex-1 min-w-0">
        <div className="text-[16.5px] font-black leading-tight text-foreground">{label(stage, lang)}</div>
        <div className="flex items-baseline gap-2 mt-0.5 flex-wrap">
          <span dir="ltr" className={cn('font-num font-black text-[17px] leading-none', state === 'idle' && 'text-foreground/45')} data-testid={`text-stage-duration-${stage.id}`}>
            {state === 'running' && log?.start != null ? clock(now - log.start) : mins != null ? minutesLabel(mins, lang) : '—'}
          </span>
          {edited && <span data-testid={`badge-edited-${stage.id}`} className="text-[10.5px] font-black px-1.5 py-0.5 rounded bg-foreground text-background">{t('editedFlag')}</span>}
          <span className={cn('text-[12px] font-extrabold', state === 'running' ? 'text-[hsl(32_80%_28%)]' : state === 'invalid' ? 'text-destructive' : 'text-foreground/70')}>{status}</span>
        </div>
      </div>
      {state === 'idle' && (
        <button data-testid={`button-stage-start-${stage.id}`} onClick={start} className="shrink-0 h-11 px-3.5 rounded-xl bg-primary text-primary-foreground font-black text-[15px] inline-flex items-center gap-1.5 active:scale-95">
          <Play className="size-4 fill-current" />{t('stageStart')}
        </button>
      )}
      {state === 'running' && (
        <button data-testid={`button-stage-stop-${stage.id}`} onClick={stop} className="shrink-0 h-11 px-3.5 rounded-xl bg-destructive text-destructive-foreground font-black text-[15px] inline-flex items-center gap-1.5 active:scale-95">
          <Square className="size-4 fill-current" />{t('stageStop')}
        </button>
      )}
      <button data-testid={`button-stage-notes-${stage.id}`} onClick={() => setNotes(true)} aria-label={t('phaseNotes')}
        className={cn('shrink-0 size-11 rounded-xl border-2 grid place-items-center active:scale-95', hasNote ? 'border-foreground bg-foreground text-background' : 'border-foreground/20 bg-background')}>
        <StickyNote className="size-4" />
      </button>
      <button data-testid={`button-stage-adjust-${stage.id}`} onClick={() => setAdjust(true)} aria-label={t('stageAdjust')}
        className={cn('shrink-0 h-11 rounded-xl border-2 border-foreground/20 bg-background font-black text-[13px] inline-flex items-center justify-center gap-1 active:scale-95', 'w-11')}>
        <Pencil className="size-4" />
      </button>
      <StageAdjustSheet stage={stage} log={log} open={adjust} onClose={() => setAdjust(false)} />
      <PhaseNotesSheet stage={stage} open={notes} onClose={() => setNotes(false)} />
    </div>
  );
}
