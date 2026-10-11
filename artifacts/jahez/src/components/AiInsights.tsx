import { useEffect, useMemo, useRef, useState } from 'react';
import { Sparkles, RefreshCw } from 'lucide-react';
import { useStore } from '@/lib/store';
import { getAiInsights, type AiInsights as Result } from '@/lib/api';
import { aiSignature } from '@/lib/aiSignature';
import { stageMinutes } from '@/lib/model';
import { dateTime } from '@/lib/format';
import { Btn } from './kit';

const cache = new Map<string, Result>();
const PER_PAGE = 3;

/** Manager-only. Fetches on mount and when the material signature changes (debounced). Never fabricates output. */
export function AiInsights() {
  const { t, lang, run, config } = useStore();
  const hasData = !!run && (run.delays.length > 0 || run.incidents.length > 0 || config.stages.some(s => stageMinutes(run.stageLogs[s.id]) !== null || !!run.phaseNotes?.[s.id]?.trim()));
  const sig = useMemo(() => (run ? aiSignature(run, config, lang) : ''), [run, config, lang]);
  const [state, setState] = useState<{ status: 'idle' | 'loading' | 'ok' | 'error'; data?: Result }>(() => (sig && cache.has(sig) ? { status: 'ok', data: cache.get(sig) } : { status: 'idle' }));
  const [page, setPage] = useState(0);
  const runRef = useRef(run); runRef.current = run;
  const cfgRef = useRef(config); cfgRef.current = config;
  const [nonce, setNonce] = useState(0);

  useEffect(() => {
    if (!sig || !runRef.current || !hasData) return;
    const hit = cache.get(sig);
    if (hit && nonce === 0) { setState({ status: 'ok', data: hit }); return; }
    let alive = true;
    const id = window.setTimeout(() => {
      setState((s) => ({ status: 'loading', data: s.data }));
      getAiInsights(runRef.current!, cfgRef.current, lang)
        .then((r) => { cache.set(sig, r); if (alive) { setState({ status: 'ok', data: r }); setPage(0); } })
        .catch(() => { if (alive) setState({ status: 'error' }); });
    }, nonce ? 0 : 1200);
    return () => { alive = false; window.clearTimeout(id); };
  }, [sig, lang, nonce, hasData]);

  const recs = state.data?.recommendations ?? [];
  const pages = Math.max(1, Math.ceil(recs.length / PER_PAGE));
  const p = Math.min(page, pages - 1);
  const retry = () => { if (sig) cache.delete(sig); setNonce((n) => n + 1); };

  return (
    <div className="rounded-[18px] bg-card border-2 border-foreground/15 p-3 space-y-2" data-testid="section-ai-insights">
      <div className="flex items-center gap-2">
        <Sparkles className="size-5" />
        <h2 className="flex-1 text-[16px] font-black leading-tight">{t('aiTitle')}</h2>
        <button data-testid="button-ai-refresh" disabled={!run || state.status === 'loading'} onClick={retry} aria-label={t('retry')} className="size-9 rounded-full bg-muted grid place-items-center disabled:opacity-40"><RefreshCw className="size-4" /></button>
      </div>
      <p className="text-[12px] font-black uppercase tracking-wide rounded-lg bg-muted px-2 py-1" data-testid="text-ai-advisory">{t('aiAdvisory')}</p>
      {!run || !hasData ? (
        <p className="text-[15px] font-bold py-4 text-center" data-testid="text-ai-empty">{t(run ? 'noDataBody' : 'aiNoRun')}</p>
      ) : state.status === 'error' ? (
        <div className="rounded-2xl border-2 border-destructive p-3 text-center">
          <p role="alert" className="text-[15px] font-black">{t('aiError')}</p>
          <Btn tone="ghost" className="mt-2 font-black" data-testid="button-ai-retry" onClick={retry}><RefreshCw className="size-4" />{t('retry')}</Btn>
        </div>
      ) : state.status !== 'ok' && !state.data ? (
        <div className="space-y-2" data-testid="status-ai-loading">{[0, 1, 2].map((i) => <div key={i} className="h-12 rounded-xl bg-muted animate-pulse" />)}<p className="text-[13px] font-bold text-center">{t('aiLoading')}</p></div>
      ) : !recs.length ? (
        <p className="text-[15px] font-bold py-4 text-center" data-testid="text-ai-none">{t('aiNone')}</p>
      ) : (
        <>
          <ol className="space-y-2 min-h-[150px]" data-testid="list-ai-recommendations">
            {recs.slice(p * PER_PAGE, p * PER_PAGE + PER_PAGE).map((r, i) => (
              <li key={`${p}-${i}`} className="flex gap-2 text-[15px] font-bold leading-snug break-words">
                <span className="size-6 shrink-0 rounded-md bg-foreground text-background grid place-items-center font-num text-[12px] font-black">{p * PER_PAGE + i + 1}</span>{r}
              </li>
            ))}
          </ol>
          <div className="flex items-center justify-between text-[12px] font-bold">
            <span className="font-num">{state.status === 'loading' ? t('aiLoading') : `${t('generated')}: ${dateTime(new Date(state.data!.generatedAt).getTime(), lang)}`}</span>
            {pages > 1 && (
              <span className="flex items-center gap-1.5">
                <button data-testid="button-ai-prev" disabled={p === 0} onClick={() => setPage(p - 1)} className="h-8 px-2.5 rounded-full bg-muted font-black disabled:opacity-30">{t('prev')}</button>
                <span className="font-num font-black">{p + 1}/{pages}</span>
                <button data-testid="button-ai-next" disabled={p >= pages - 1} onClick={() => setPage(p + 1)} className="h-8 px-2.5 rounded-full bg-muted font-black disabled:opacity-30">{t('next')}</button>
              </span>
            )}
          </div>
        </>
      )}
    </div>
  );
}
