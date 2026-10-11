import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { translate, type DictKey, type Lang } from './i18n';
import type { FactorySettings } from './api';
import { defaultConfig, migrateConfig, migrateRun, type Config, type Run, type Session } from './model';

const K = { lang: 'jahez.lang', config: 'jahez.config', run: 'jahez.run' };

function load<T>(key: string, fallback: T): T {
  try {
    const v = localStorage.getItem(key);
    return v ? (JSON.parse(v) as T) : fallback;
  } catch {
    return fallback;
  }
}
function save(key: string, v: unknown) {
  try {
    if (v == null) localStorage.removeItem(key);
    else localStorage.setItem(key, JSON.stringify(v));
  } catch {
    /* storage unavailable */
  }
}

export interface Notice { id: number; text: string; tone: 'ok' | 'danger' }

interface StoreValue {
  lang: Lang;
  dir: 'rtl' | 'ltr';
  setLang: (l: Lang) => void;
  t: (k: DictKey, vars?: Record<string, string | number>) => string;
  session: Session | null;
  setSession: (s: Session | null) => void;
  config: Config;
  setConfig: (c: Config) => void;
  run: Run | null;
  setRun: (r: Run | null) => void;
  updateRun: (fn: (r: Run) => Run) => void;
  notice: Notice | null;
  /** Merges server-shared factory settings into config, preserving all local fields. */
  applyShared: (s: FactorySettings) => void;
  notify: (text: string, tone?: 'ok' | 'danger') => void;
}

/** Loads + idempotently migrates local data to the four-phase model (archived snapshots are never touched). */
function loadMigrated(): { config: Config; run: Run | null } {
  const raw = load<Config | null>(K.config, null);
  const config = migrateConfig(raw ?? defaultConfig());
  const r = load<Run | null>(K.run, null);
  const run = r ? migrateRun(r, raw ?? { ...defaultConfig(), stages: [...defaultConfig().stages, { id: 's4', en: 'Spare-part Wait', ar: 'انتظار قطع الغيار' }] }) : null;
  if (raw && JSON.stringify(raw) !== JSON.stringify(config)) save(K.config, config);
  if (r && run !== r) save(K.run, run);
  return { config, run };
}

const Ctx = createContext<StoreValue | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [lang, setLangS] = useState<Lang>(() => load<Lang>(K.lang, 'en'));
  const [initial] = useState(loadMigrated);
  const [config, setConfigS] = useState<Config>(initial.config);
  const [run, setRunS] = useState<Run | null>(initial.run);
  const [session, setSession] = useState<Session | null>(null);
  const [notice, setNotice] = useState<Notice | null>(null);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === K.run || e.key === K.config) { const m = loadMigrated(); setRunS(m.run); setConfigS(m.config); }
      if (e.key === K.lang) setLangS(load<Lang>(K.lang, 'en'));
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const setLang = useCallback((l: Lang) => { setLangS(l); save(K.lang, l); }, []);
  const setConfig = useCallback((c: Config) => { const m = migrateConfig(c); setConfigS(m); save(K.config, m); }, []);
  const setRun = useCallback((r: Run | null) => { setRunS(r); save(K.run, r); }, []);
  const updateRun = useCallback((fn: (r: Run) => Run) => {
    setRunS((prev) => {
      if (!prev) return prev;
      const next = fn(prev);
      save(K.run, next);
      return next;
    });
  }, []);
  const applyShared = useCallback((fs: FactorySettings) => {
    setConfigS((c) => {
      const next: Config = { ...c, branding: { factoryName: fs.factoryName ?? '', logoPath: fs.logoPath ?? null }, baselines: { ...(fs.baselines ?? {}) } };
      if (JSON.stringify(next) === JSON.stringify(c)) return c;
      save(K.config, next);
      return next;
    });
  }, []);
  const t = useCallback((k: DictKey, vars?: Record<string, string | number>) => translate(lang, k, vars), [lang]);
  const notify = useCallback((text: string, tone: 'ok' | 'danger' = 'ok') => {
    const id = Date.now();
    setNotice({ id, text, tone });
    window.setTimeout(() => setNotice((n) => (n?.id === id ? null : n)), 2600);
  }, []);

  return (
    <Ctx.Provider value={{ lang, dir: lang === 'ar' ? 'rtl' : 'ltr', setLang, t, session, setSession, config, setConfig, run, setRun, updateRun, notice, notify, applyShared }}>
      {children}
    </Ctx.Provider>
  );
}

export function useStore() {
  const v = useContext(Ctx);
  if (!v) throw new Error('StoreProvider missing');
  return v;
}

export function useNow(interval = 1000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), interval);
    const onVis = () => setNow(Date.now());
    document.addEventListener('visibilitychange', onVis);
    return () => { window.clearInterval(id); document.removeEventListener('visibilitychange', onVis); };
  }, [interval]);
  return now;
}
