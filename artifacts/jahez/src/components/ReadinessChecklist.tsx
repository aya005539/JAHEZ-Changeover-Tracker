import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'wouter';
import { Check, CheckCircle2, ShieldCheck, AlertTriangle, ChevronDown } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';
import { label, runTimes } from '@/lib/model';
import { stopBuzzer, unlockAudio } from '@/lib/audio';
import { FitView } from './FitView';
import { cn } from '@/lib/utils';

const OPEN_EVENT = 'jahez:open-checklist';
const DISMISS_KEY = 'jahez.checklistDismissed';

/** Any screen can reopen the readiness checklist (banner action). */
export function openChecklist() {
  unlockAudio();
  window.dispatchEvent(new Event(OPEN_EVENT));
}

/** Full-screen in-phone checklist. Mounted once by AppShell so automation works on every tab. */
export function ReadinessModal() {
  const { t, lang, run, config, updateRun } = useStore();
  const [, setLoc] = useLocation();
  const now = useNow(1000);
  const [open, setOpen] = useState(false);
  const [success, setSuccess] = useState(false);
  const [dismissed, setDismissed] = useState<string | null>(() => sessionStorage.getItem(DISMISS_KEY));
  const rt = run ? runTimes(run, now) : null;
  const alertActive = !!rt?.alertReached && !run?.readyAt;
  const key = run && rt ? `${run.id}:${rt.alertAt}` : null;

  useEffect(() => {
    if (alertActive && key && dismissed !== key) setOpen(true);
  }, [alertActive, key, dismissed]);
  useEffect(() => {
    const h = () => setOpen(true);
    window.addEventListener(OPEN_EVENT, h);
    return () => window.removeEventListener(OPEN_EVENT, h);
  }, []);
  useEffect(() => { if (!run) { setOpen(false); setSuccess(false); } }, [run]);

  const target = typeof document !== 'undefined' ? document.getElementById('phone-overlays') : null;
  if (!target || !run || (!open && !success)) return null;

  const later = () => {
    if (key) { setDismissed(key); sessionStorage.setItem(DISMISS_KEY, key); }
    setOpen(false);
  };
  const close = () => { setSuccess(false); setOpen(false); setLoc('/dashboard'); };

  if (success) {
    return createPortal(
      <div className="absolute inset-0 z-[60] pointer-events-auto bg-foreground/55 backdrop-blur-[3px] grid place-items-center p-5">
        <div className="pop-in w-full rounded-[30px] bg-[hsl(150_42%_30%)] text-[hsl(40_30%_97%)] p-6 text-center shadow-2xl" data-testid="modal-ready-success">
          <div className="mx-auto size-20 rounded-full bg-[hsl(40_30%_97%)] text-[hsl(150_42%_30%)] grid place-items-center">
            <CheckCircle2 className="size-12" strokeWidth={2.6} />
          </div>
          <p className="mt-5 text-[24px] font-black leading-snug" data-testid="text-ready-success">{t('readySuccess')}</p>
          <button data-testid="button-close-success" onClick={close} className="mt-6 w-full min-h-14 rounded-2xl bg-[hsl(40_30%_97%)] text-[hsl(150_42%_22%)] text-[18px] font-black active:scale-[.97] transition-transform">
            {t('closeBtn')}
          </button>
        </div>
      </div>, target,
    );
  }

  const items = config.checklist;
  const done = items.filter((c) => run.checked.includes(c.id)).length;
  const all = done === items.length;
  const toggle = (id: string) => updateRun((r) => ({ ...r, checked: r.checked.includes(id) ? r.checked.filter((x) => x !== id) : [...r.checked, id] }));
  const confirm = () => {
    if (!all) return;
    const at = Date.now();
    stopBuzzer();
    updateRun((r) => ({ ...r, readyAt: at }));
    setOpen(false);
    setSuccess(true);
  };

  return createPortal(
    <div className="absolute inset-0 z-[60] pointer-events-auto bg-background flex flex-col pop-in" data-testid="modal-checklist" role="dialog" aria-modal="true">
      <div className="h-3 hazard-stripe shrink-0" />
      <div className="px-4 pt-3 pb-2 shrink-0 bg-accent text-accent-foreground flex items-start gap-3">
        <span className="size-10 shrink-0 rounded-full bg-foreground text-accent grid place-items-center"><AlertTriangle className="size-5" /></span>
        <div className="flex-1 min-w-0">
          <h2 className="text-[20px] font-black leading-tight">{t('checklist')}</h2>
          <p className="text-[13px] font-bold leading-snug mt-0.5">{t('alertBanner')}</p>
        </div>
        <button data-testid="button-checklist-later" onClick={later} className="shrink-0 h-9 px-3 rounded-full bg-foreground/10 text-[13px] font-black inline-flex items-center gap-1">
          <ChevronDown className="size-4" />{t('checklistLater')}
        </button>
      </div>
      <div className="px-4 pt-3 shrink-0">
        <div className="flex items-center justify-between text-[15px] font-black">
          <span>{t('checklistProgress', { done, total: items.length })}</span>
          <span className="font-num" data-testid="text-checklist-progress">{done}/{items.length}</span>
        </div>
        <div className="h-2.5 rounded-full bg-muted overflow-hidden mt-1.5">
          <div className="h-full bg-primary origin-left rtl:origin-right transition-transform duration-500" style={{ transform: `scaleX(${items.length ? done / items.length : 1})` }} />
        </div>
      </div>
      <div className="flex-1 min-h-0 px-4 pt-3">
        <FitView>
          {items.length === 0 && <p className="text-[16px] font-bold">{t('checklistEmpty')}</p>}
          <ul className="space-y-2.5 pb-1">
            {items.map((c) => {
              const on = run.checked.includes(c.id);
              return (
                <li key={c.id}>
                  <button data-testid={`checkbox-item-${c.id}`} onClick={() => toggle(c.id)} aria-pressed={on}
                    className={cn('w-full min-h-[64px] flex items-center gap-3 rounded-2xl border-2 px-3.5 py-3 text-start transition-colors active:scale-[.99]', on ? 'bg-primary text-primary-foreground border-primary' : 'bg-card border-foreground/25')}>
                    <span className={cn('size-9 rounded-xl border-[3px] grid place-items-center shrink-0', on ? 'bg-primary-foreground text-primary border-primary-foreground' : 'border-foreground/60 bg-background')}>
                      {on && <Check className="size-5" strokeWidth={3.5} />}
                    </span>
                    <span lang={lang} className="text-[17px] font-black leading-snug">{label(c, lang)}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </FitView>
      </div>
      <div className="px-4 pt-2 pb-6 shrink-0">
        <button data-testid="button-confirm-ready" onClick={confirm} disabled={!all}
          className="w-full min-h-[60px] rounded-2xl bg-[hsl(150_42%_30%)] text-[hsl(40_30%_97%)] text-[17px] font-black leading-tight px-4 inline-flex items-center justify-center gap-2 disabled:opacity-35 active:scale-[.98] transition-transform">
          <ShieldCheck className="size-6 shrink-0" />{t('confirmReady')}
        </button>
      </div>
    </div>, target,
  );
}
