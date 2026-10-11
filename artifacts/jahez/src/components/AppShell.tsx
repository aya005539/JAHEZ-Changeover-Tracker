import { useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Gauge, Wrench, BarChart3, SlidersHorizontal, LogOut, Languages, HardDrive } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';
import { runTimes } from '@/lib/model';
import { startBuzzer, stopBuzzer } from '@/lib/audio';
import { cn } from '@/lib/utils';
import { FitView } from './FitView';
import { ReadinessModal } from './ReadinessChecklist';
import { apiLogout } from '@/lib/archive';

export function LangToggle({ className }: { className?: string }) {
  const { lang, setLang, t } = useStore();
  return (
    <button
      data-testid="button-lang-toggle"
      onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
      className={cn('h-9 px-3 rounded-full bg-card border border-card-border text-[13px] font-semibold inline-flex items-center gap-1.5 active:scale-95 transition-transform', className)}
    >
      <Languages className="size-3.5 text-primary" />
      <span className={lang === 'ar' ? 'font-sans' : "font-['IBM_Plex_Sans_Arabic']"}>{t('langToggle')}</span>
    </button>
  );
}

/** Keeps the readiness buzzer running on every tab, and stamps timer-based run end. */
function AlertController() {
  const { run, updateRun } = useStore();
  const now = useNow(1000);
  const rt = run ? runTimes(run, now) : null;
  const buzzing = !!rt && rt.alertReached && !run?.readyAt;

  useEffect(() => {
    if (buzzing) startBuzzer();
    else stopBuzzer();
  }, [buzzing]);
  useEffect(() => () => stopBuzzer(), []);

  useEffect(() => {
    if (run && !run.endedAt && rt && rt.phase === 'ended') {
      const at = rt.plannedEnd;
      updateRun((r) => (r.endedAt ? r : { ...r, endedAt: at, endedBy: 'timer' }));
    }
  }, [run, rt?.phase, rt?.plannedEnd, updateRun]);
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  const { t, session, setSession, notice, run, notify } = useStore();
  const [loc, setLoc] = useLocation();
  const tabs = [
    { href: '/dashboard', icon: Gauge, label: t('tabDashboard'), id: 'dashboard' },
    { href: '/changeover', icon: Wrench, label: t('tabChangeover'), id: 'changeover' },
    { href: '/analytics', icon: BarChart3, label: t('tabAnalytics'), id: 'analytics' },
    ...(session?.role === 'admin' ? [{ href: '/config', icon: SlidersHorizontal, label: t('tabConfig'), id: 'config' }] : []),
  ];
  return (
    <>
      <AlertController />
      <header className="shrink-0 px-4 pb-2 pt-1">
        <div dir="ltr" className="grid grid-cols-[80px_minmax(0,1fr)_80px] items-center gap-2">
          <LangToggle className="justify-self-start whitespace-nowrap px-2" />
          <div className="min-w-0 text-center font-black leading-tight">
            <div className="tracking-tight text-[19px]">JAHEZ</div>
            <div lang="ar" className="text-[15px] font-black">جاهز</div>
          </div>
          <button
            data-testid="button-logout"
            aria-label={t('logout')}
            title={t('logout')}
            onClick={async () => {
              try {
                await apiLogout();
                stopBuzzer(); setSession(null); setLoc('/');
              } catch { notify(t('logoutError'), 'danger'); }
            }}
            className="size-9 justify-self-end rounded-full bg-card border border-card-border grid place-items-center active:scale-95"
          >
            <LogOut className="size-4" />
          </button>
        </div>
          <div className="mt-2 text-[11px] text-muted-foreground flex flex-wrap justify-center items-center gap-1" data-testid="text-session">
            <span className={cn('inline-block size-1.5 rounded-full', session?.role === 'admin' ? 'bg-accent' : 'bg-primary')} />
            {session?.role === 'admin' ? t('roleAdmin') : t('roleWorker')}
            <span className="opacity-50">·</span>
            <HardDrive className="size-3" />{t('localData')}
          </div>
      </header>
      <main className={cn('flex-1 min-h-0 px-3 relative overflow-hidden pb-2', loc === '/dashboard' && !run ? 'production-viewport' : 'bold-screen')}>
        {loc === '/dashboard' && !run ? children : <FitView>{children}</FitView>}
      </main>
      <div id="pinned-action" className="shrink-0 px-3 empty:hidden pb-2" />
      <div id="phone-overlays" className="absolute inset-0 z-50 pointer-events-none" />
      <ReadinessModal />
      {notice && (
        <div key={notice.id} className={cn('absolute z-50 left-4 right-4 bottom-[92px] rounded-2xl px-4 py-3 text-sm font-semibold rise shadow-lg', notice.tone === 'danger' ? 'bg-destructive text-destructive-foreground' : 'bg-foreground text-background')} data-testid="status-notice">
          {notice.text}
        </div>
      )}
      <nav className="shrink-0 border-t border-border bg-card/90 backdrop-blur px-2 pt-1.5 pb-5 flex">
        {tabs.map(({ href, icon: Icon, label, id }) => {
          const active = loc === href;
          return (
            <Link key={href} href={href} data-testid={`link-tab-${id}`} className="flex-1 flex flex-col items-center gap-0.5 py-1.5 relative">
              <span className={cn('h-8 w-14 rounded-full grid place-items-center transition-colors', active ? 'bg-primary text-primary-foreground' : 'text-muted-foreground')}>
                <Icon className="size-[19px]" />
              </span>
              <span className={cn('text-[11px] font-semibold', active ? 'text-foreground' : 'text-muted-foreground')}>{label}</span>
            </Link>
          );
        })}
      </nav>
    </>
  );
}
