import { CheckCircle2, Siren } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';
import { incidentMinutes, isOngoing } from '@/lib/model';
import { dateTime, minutesLabel } from '@/lib/format';
import type { DictKey } from '@/lib/i18n';
import { Btn, Sheet } from './kit';
import { cn } from '@/lib/utils';

export function IncidentsListSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { t, lang, run, updateRun } = useStore();
  const now = useNow(1000);
  if (!run) return null;
  return (
    <Sheet open={open} onClose={onClose} title={t('incidents')} tone="danger">
      <div className="space-y-2">
        {run.incidents.length === 0 && <p className="text-[15px] font-bold py-2">{t('noIncidents')}</p>}
        {[...run.incidents].reverse().map((i) => {
          const live = isOngoing(i);
          return (
            <div key={i.id} className={cn('rounded-2xl border-2 p-3', live ? 'border-destructive bg-destructive/8' : 'border-border bg-card')} data-testid={`row-incident-${i.id}`}>
              <div className="flex items-center gap-3">
                <span className={cn('size-10 rounded-xl grid place-items-center shrink-0', live ? 'bg-destructive text-destructive-foreground' : 'bg-muted')}><Siren className="size-5" /></span>
                <div className="flex-1 min-w-0">
                  <div className="font-black text-[16px]">{t(`type_${i.type}` as DictKey)}</div>
                  <div className="text-[13px] font-bold">{dateTime(i.at, lang)}</div>
                </div>
                <div className="text-end">
                  <div className="font-num font-black text-[16px]">{minutesLabel(Math.floor(incidentMinutes(i, now) * 10) / 10, lang)}</div>
                  <div className={cn('text-[12px] font-black', live ? 'text-destructive' : 'text-[hsl(150_40%_28%)]')}>{live ? t('ongoing') : t('resolved')}</div>
                </div>
              </div>
              {live && (
                <Btn tone="ghost" data-testid={`button-resolve-${i.id}`} className="w-full mt-2.5 font-black" onClick={() => { const at = Date.now(); updateRun((r) => ({ ...r, incidents: r.incidents.map((x) => (x.id === i.id ? { ...x, resolvedAt: at } : x)) })); }}>
                  <CheckCircle2 className="size-5" />{t('resolveBtn')}
                </Btn>
              )}
            </div>
          );
        })}
      </div>
    </Sheet>
  );
}
