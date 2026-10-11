import { useEffect, type ReactNode } from 'react';
import { Link, useLocation } from 'wouter';
import { Gauge, Wrench, BarChart3, SlidersHorizontal, LogOut, HardDrive } from 'lucide-react';
import { getFactorySettings, logoUrl } from '@/lib/api';
import { ManagerBroadcast, WorkerBell } from './Broadcasts';
import { useNow, useStore } from '@/lib/store';
import { runTimes } from '@/lib/model';
import { startBuzzer, stopBuzzer } from '@/lib/audio';
import { cn } from '@/lib/utils';
import { FitView } from './FitView';
import { ReadinessModal } from './ReadinessChecklist';
import { apiLogout } from '@/lib/archive';

/** Compact ع / EN toggle — shows the language you will switch to. */
export function LangToggle({ className }: { className?: string }) {
  const { lang, setLang, t } = useStore();
  return (
    <button
      data-testid="button-lang-toggle"
      aria-label={t('langToggle')}
      title={t('langToggle')}
      onClick={() => setLang(lang === 'ar' ? 'en' : 'ar')}
      className={cn('size-9 rounded-full bg-card border border-card-border grid place-items-center text-[14px] font-black active:scale-95 transition-transform', className)}
    >
      <span className={lang === 'ar' ? 'font-sans text-[12px] tracking-wide' : "font-['IBM_Plex_Sans_Arabic'] text-[17px] leading-none"}>{lang === 'ar' ? 'EN' : 'ع'}</span>
    </button>
  );
}

/** Syncs shared factory settings on login, window focus and every 60s. */
function FactorySync() {
  const { applyShared } = useStore();
  useEffect(() => {
    let alive = true;
    const pull = () => { getFactorySettings().then((s) => { if (alive) applyShared(s); }).catch(() => undefined); };
    pull();
    const id = window.setInterval(pull, 60000);
    window.addEventListener('focus', pull);
    return () => { alive = false; window.clearInterval(id); window.removeEventListener('focus', pull); };
  }, [applyShared]);
  return null;
}

/** Fixed JAHEZ wordmark with optional factory logo + name beside it. */
export function HeaderBrand() {
  const { config } = useStore();
  const b = config.branding;
  return (
    <div className="min-w-0 flex items-center justify-center gap-2">
      {b?.logoPath && <img src={logoUrl(b.logoPath)} alt="" data-testid="img-factory-logo" className="h-9 w-9 rounded-lg object-contain bg-card border border-card-border shrink-0" onError={(e) => { e.currentTarget.style.display = 'none'; }} />}
      <div className="min-w-0 text-center font-black leading-tight">
        <div className="tracking-tight text-[18px]">JAHEZ <span lang="ar" className="text-[15px]">جاهز</span></div>
        {b?.factoryName && <div data-testid="text-factory-name" className="text-[11.5px] font-bold truncate max-w-[150px] mx-auto">{b.factoryName}</div>}
      </div>
    </div>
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
      <FactorySync />
      <header className="shrink-0 px-4 pb-2 pt-1">
        <div dir="ltr" className="grid grid-cols-[84px_minmax(0,1fr)_84px] items-center gap-1.5">
          <div className="flex gap-1.5 justify-self-start">
            <LangToggle />
            {session?.role === 'admin' ? <ManagerBroadcast /> : <WorkerBell />}
          </div>
          <HeaderBrand />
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
