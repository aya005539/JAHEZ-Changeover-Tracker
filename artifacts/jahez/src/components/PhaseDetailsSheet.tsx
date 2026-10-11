import { useStore } from '@/lib/store';
import { baselineRows, label, type Config, type Run } from '@/lib/model';
import { phaseRows, type VarClass } from '@/lib/diagnostics';
import { minutesLabel } from '@/lib/format';
import type { DictKey } from '@/lib/i18n';
import { Sheet } from './kit';
import { cn } from '@/lib/utils';

const tone: Record<VarClass, string> = {
  minor: 'bg-muted text-foreground', gain: 'bg-[hsl(150_42%_30%)] text-[hsl(40_30%_97%)]', slower: 'bg-accent text-accent-foreground',
  critical: 'bg-destructive text-destructive-foreground', missing: 'border-2 border-dashed border-foreground/30',
};

export function PhaseDetailsSheet({ run, config, now, open, onClose }: { run: Run; config: Config; now: number; open: boolean; onClose: () => void }) {
  const { t, lang } = useStore();
  const rows = phaseRows(run, config, now);
  const base = baselineRows(run, config);
  const m = (x: number | null) => (x == null ? '—' : minutesLabel(Math.round(x * 10) / 10, lang));
  const d = (a: number | null, b: number | null) => (a == null || b == null ? '' : `${a - b > 0 ? '+' : a - b < 0 ? '−' : '±'}${m(Math.abs(a - b))}`);
  return (
    <Sheet open={open} onClose={onClose} title={t('phaseDetails')}>
      <div className="space-y-2" data-testid="sheet-phase-details">
        {rows.map((r) => (
          <div key={r.id} className="rounded-[16px] border-2 border-foreground/15 bg-card p-2.5" data-testid={`row-phase-${r.id}`}>
            <div className="flex items-center justify-between gap-2">
              <span className="text-[16px] font-black leading-tight">{label(config.stages[r.idx], lang)}</span>
              <span className="font-num text-[17px] font-black">{m(r.actual)}</span>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-1.5">
              {([['jb16', r.jb16, r.c16], ['jb17', r.jb17, r.c17]] as const).map(([k, b, c]) => (
                <div key={k} className="flex items-center justify-between gap-1 rounded-xl bg-background px-2 py-1.5">
                  <span className="text-[12.5px] font-black">{t(k)}* <span className="font-num">{m(b)}</span></span>
                  <span className={cn('rounded-full px-2 py-0.5 text-[11.5px] font-black whitespace-nowrap', tone[c])}>{c === 'missing' ? t('cls_missing') : `${t(`cls_${c}` as DictKey)} ${d(r.actual, b)}`}</span>
                </div>
              ))}
            </div>
            <div className="mt-1.5 flex items-center justify-between rounded-xl border-2 border-foreground/15 px-2 py-1.5 text-[12.5px] font-black" data-testid={`row-target-${r.id}`}>
              <span>{t('colTarget')}: <span className="font-num">{base[r.idx].target == null ? t('targetUnset') : m(base[r.idx].target)}</span></span>
              <span className={cn('font-num', (base[r.idx].delta ?? 0) > 0 && 'text-destructive')}>{base[r.idx].delta == null ? '—' : d(r.actual, base[r.idx].target)}</span>
            </div>
          </div>
        ))}
        <p className="text-[13px] font-bold leading-snug pt-1" data-testid="text-thresholds">{t('thresholdsNote')} * {t('illustrativeShort')}</p>
      </div>
    </Sheet>
  );
}
