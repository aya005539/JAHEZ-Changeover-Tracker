import { Link } from 'wouter';
import { AlertTriangle, Siren, ChevronRight } from 'lucide-react';
import { useStore } from '@/lib/store';
import { incidentMinutes, isOngoing, type Run } from '@/lib/model';
import { minutesLabel, timeOnly } from '@/lib/format';
import type { DictKey } from '@/lib/i18n';

export function ReadinessAlert({ onOpen, ended }: { onOpen: () => void; ended?: boolean }) {
  const { t } = useStore();
  return (
    <button data-testid="button-alert-banner" onClick={onOpen} className="w-full text-start rounded-[20px] overflow-hidden bg-accent text-accent-foreground shadow-[0_12px_26px_-14px_hsl(39_96%_40%)] rise">
      <div className="h-2 hazard-stripe" />
      <div className="px-3 py-2.5 flex items-center gap-3">
        <div className="relative size-10 shrink-0">
          {!ended && <span className="absolute inset-0 rounded-full bg-foreground/30 pulse-ring" />}
          <span className="absolute inset-0 rounded-full bg-foreground text-accent grid place-items-center"><AlertTriangle className="size-5" /></span>
        </div>
        <p className="flex-1 font-black text-[15px] leading-tight" data-testid="text-alert-message">{ended ? t('readyPending') : t('checklist')}</p>
        <span className="shrink-0 rounded-full bg-foreground text-accent px-3 py-1.5 text-[13px] font-black inline-flex items-center gap-1">{t('reopenChecklist')}<ChevronRight className="size-4 rtl:-scale-x-100" /></span>
      </div>
    </button>
  );
}

export function CriticalBanner({ run, now, compact }: { run: Run; now: number; compact?: boolean }) {
  const { t, lang } = useStore();
  const active = run.incidents.filter(isOngoing);
  if (!run.incidents.length) return null;
  if (!active.length) {
    if (compact) return null;
    return (
      <Link href="/changeover" data-testid="link-incidents-summary" className="flex items-center gap-2 rounded-2xl border border-destructive/30 bg-destructive/8 text-destructive px-4 py-3 text-[13px] font-semibold">
        <Siren className="size-4" />{t('criticalResolved')} ({run.incidents.length})
      </Link>
    );
  }
  const i = active[active.length - 1];
  return (
    <div className="rounded-[22px] overflow-hidden bg-destructive text-destructive-foreground shadow-[0_14px_30px_-12px_hsl(6_78%_40%)] rise" data-testid="banner-critical">
      <div className="p-4 flex gap-3">
        <div className="relative size-11 shrink-0">
          <span className="absolute inset-0 rounded-full bg-background/40 pulse-ring" />
          <span className="absolute inset-0 rounded-full bg-background text-destructive grid place-items-center"><Siren className="size-5" /></span>
        </div>
        <div className="flex-1">
          <p className="font-black text-[15px] tracking-tight">{t('criticalTitle')}</p>
          <p className="text-[13px] mt-1 opacity-90">
            {t('criticalBody', { type: t(`type_${i.type}` as DictKey), time: timeOnly(i.at, lang), dur: minutesLabel(Math.floor(incidentMinutes(i, now)), lang) })}
          </p>
          {!compact && (
            <Link href="/changeover" data-testid="link-view-incidents" className="inline-block mt-2.5 rounded-full bg-background/15 px-3.5 py-1.5 text-[12px] font-bold">{t('viewIncidents')}</Link>
          )}
        </div>
      </div>
    </div>
  );
}
