import { useCallback, useEffect, useState } from 'react';
import { Archive, ChevronLeft, ChevronRight, ClipboardPen, FileDown, RefreshCw } from 'lucide-react';
import { useStore } from '@/lib/store';
import { getHistory, getReport, listReports, type ReportPage } from '@/lib/archive';
import type { HistoryState } from '@/lib/diagnostics';
import { ManagementActionSheet } from './ManagementActionSheet';
import { dateTime, minutesLabel } from '@/lib/format';
import { downloadReport } from '@/lib/report';
import { Btn } from './kit';

const PAGE_SIZE = 3;

export function ReportsArchive() {
  const { t, lang, notify } = useStore();
  const [page, setPage] = useState(1);
  const [data, setData] = useState<ReportPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [actionId, setActionId] = useState<string | null>(null);

  const load = useCallback(async (p: number) => {
    setLoading(true); setError(false);
    try { setData(await listReports(p, PAGE_SIZE)); } catch { setError(true); } finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(page); }, [page, load]);

  const pages = Math.max(1, Math.ceil((data?.total ?? 0) / PAGE_SIZE));
  const download = async (id: string) => {
    if (busy) return;
    setBusy(id);
    try {
      const s = await getReport(id);
      let hist: HistoryState;
      try { hist = { status: 'ok', data: await getHistory(id) }; } catch { hist = { status: 'error' }; }
      const run = { ...s.run, managementAction: s.managementAction ?? s.run.managementAction };
      await downloadReport(run, s.config, lang, s.session, s.archivedAt, hist);
      notify(t('reportReady'));
    } catch { notify(t('downloadFailed'), 'danger'); } finally { setBusy(null); }
  };

  return (
    <div className="space-y-2.5" data-testid="section-archive">
      <h2 className="text-[19px] font-black leading-tight flex items-center gap-2" data-testid="text-archive-title"><Archive className="size-5 text-primary" />{t('archiveTitle')}</h2>
      {loading ? (
        <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-[84px] rounded-[18px] bg-muted animate-pulse" />)}</div>
      ) : error ? (
        <div className="rounded-[18px] border-2 border-destructive bg-destructive/8 p-4 text-center">
          <p className="text-[16px] font-black">{t('archiveError')}</p>
          <Btn tone="ghost" className="mt-3 font-black" data-testid="button-archive-retry" onClick={() => void load(page)}><RefreshCw className="size-4" />{t('retry')}</Btn>
        </div>
      ) : !data || data.items.length === 0 ? (
        <div className="rounded-[18px] border-2 border-dashed border-foreground/25 p-5 text-center">
          <Archive className="size-8 mx-auto text-primary" />
          <p className="text-[15px] font-bold mt-2" data-testid="text-archive-empty">{t('archiveEmpty')}</p>
        </div>
      ) : (
        <ul className="space-y-2">
          {data.items.map((r) => (
            <li key={r.id} data-testid={`row-report-${r.id}`} className="rounded-[18px] border-2 border-foreground/15 bg-card px-3 py-2.5 flex items-center gap-3">
              <div className="flex-1 min-w-0">
                <div className="font-num text-[15px] font-black">#{r.id.toUpperCase()}</div>
                <div className="text-[13.5px] font-bold">{t('startTime')}: <span className="font-num">{dateTime(r.startAt, lang)}</span></div>
                <div className="text-[13.5px] font-bold">{t('archivedAt')}: <span className="font-num">{dateTime(r.archivedAt, lang)}</span></div>
              </div>
              <div className="text-end shrink-0">
                <div className="font-num text-[17px] font-black">{minutesLabel(Math.round(r.totalMinutes * 10) / 10, lang)}</div>
                <div className="flex gap-1.5 mt-1 justify-end">
                <button data-testid={`button-report-action-${r.id}`} onClick={() => setActionId(r.id)} aria-label={t('mgmtTitle')} className="size-10 rounded-xl border-2 border-foreground/20 grid place-items-center"><ClipboardPen className="size-4" /></button>
                <button data-testid={`button-download-report-${r.id}`} disabled={!!busy} onClick={() => void download(r.id)}
                  className="h-10 px-3 rounded-xl bg-foreground text-background text-[13px] font-black inline-flex items-center gap-1.5 disabled:opacity-40">
                  <FileDown className="size-4" />{busy === r.id ? '…' : t('downloadReport')}
                </button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
      <div className="flex items-center justify-between gap-2 pt-1">
        <Btn tone="ghost" className="font-black border-2 min-h-11" data-testid="button-archive-prev" disabled={page <= 1 || loading} onClick={() => setPage((p) => p - 1)}>
          <ChevronLeft className="size-5 rtl:-scale-x-100" />{t('prev')}
        </Btn>
        <span className="font-num text-[15px] font-black" data-testid="text-archive-page">{t('pageOf', { p: page, n: pages })}</span>
        <Btn tone="ghost" className="font-black border-2 min-h-11" data-testid="button-archive-next" disabled={page >= pages || loading} onClick={() => setPage((p) => p + 1)}>
          {t('next')}<ChevronRight className="size-5 rtl:-scale-x-100" />
        </Btn>
      </div>
      {actionId && <ManagementActionSheet reportId={actionId} open onClose={() => setActionId(null)} />}
    </div>
  );
}
