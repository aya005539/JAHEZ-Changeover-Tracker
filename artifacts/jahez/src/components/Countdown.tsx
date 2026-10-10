import { useStore } from '@/lib/store';
import { runTimes, type Run } from '@/lib/model';
import { clock, timeOnly } from '@/lib/format';
import { cn } from '@/lib/utils';

export function Countdown({ run, now }: { run: Run; now: number }) {
  const { t, lang } = useStore();
  const rt = runTimes(run, now);
  const total = run.durationMin * 60000;
  const elapsed = rt.phase === 'scheduled' ? 0 : Math.min(total, (rt.phase === 'ended' ? rt.end : now) - run.startAt);
  const pct = Math.max(0, Math.min(1, elapsed / total));
  const alertPct = 1 - run.leadMin / run.durationMin;
  const ticks = 60;
  const hot = rt.alertReached && !run.readyAt;
  const display = rt.phase === 'scheduled' ? clock(run.startAt - now) : clock(rt.remainingMs);
  const statusLabel = rt.phase === 'scheduled' ? t('statusScheduled') : rt.phase === 'running' ? t('statusRunning') : t('statusEnded');

  return (
    <div className={cn('relative rounded-[26px] px-4 py-3 overflow-hidden text-background transition-colors', hot ? 'bg-[hsl(6_60%_22%)]' : 'bg-foreground')}>
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-2 text-[12px] font-bold uppercase tracking-[.12em]" data-testid="status-phase">
          <span className="relative size-2.5">
            {rt.phase === 'running' && <span className="absolute inset-0 rounded-full bg-accent pulse-ring" />}
            <span className={cn('absolute inset-0 rounded-full', rt.phase === 'running' ? 'bg-accent' : rt.phase === 'ended' ? 'bg-background/50' : 'bg-[hsl(190_50%_60%)]')} />
          </span>
          {statusLabel}
        </span>
        <span className="text-[12px] font-bold text-background/80 font-num">{t('alertAt')} {timeOnly(rt.alertAt, lang)}</span>
      </div>

      <div className="relative mx-auto mt-1 size-[176px]">
        <svg viewBox="0 0 200 200" className="absolute inset-0 -rotate-90">
          {Array.from({ length: ticks }).map((_, i) => {
            const f = i / ticks;
            const on = f < pct;
            const inAlert = f >= alertPct;
            return (
              <line key={i} x1="100" y1="8" x2="100" y2={i % 5 === 0 ? 22 : 18} transform={`rotate(${f * 360} 100 100)`}
                stroke={on ? (inAlert ? 'hsl(6 80% 58%)' : 'hsl(39 96% 54%)') : inAlert ? 'hsl(6 60% 50% / .45)' : 'hsl(40 30% 97% / .18)'}
                strokeWidth={i % 5 === 0 ? 3 : 2} strokeLinecap="round" />
            );
          })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="text-[12px] font-bold text-background/80 max-w-[120px] leading-tight">
            {rt.phase === 'scheduled' ? t('startsIn') : rt.phase === 'ended' ? t('endedAt') : t('remaining')}
          </span>
          <span dir="ltr" data-testid="text-countdown" className={cn('font-num font-bold mt-1 whitespace-nowrap', rt.phase === 'ended' || display.length > 5 ? 'text-[30px]' : 'text-[42px]', hot && 'text-[hsl(6_90%_70%)]')}>
            {rt.phase === 'ended' ? timeOnly(rt.end, lang) : display}
          </span>
        </div>
      </div>
    </div>
  );
}
