import { useCallback, useEffect, useRef, useState } from 'react';
import { Bell, Megaphone, ChevronLeft, ChevronRight, RefreshCw, Send, Check } from 'lucide-react';
import { useStore } from '@/lib/store';
import { BROADCAST_MAX, listBroadcasts, markBroadcastRead, sendBroadcast, type BroadcastPage } from '@/lib/api';
import { dateTime } from '@/lib/format';
import { Btn, Sheet } from './kit';
import { cn } from '@/lib/utils';

const PAGE_SIZE = 1;

/** Polls every 10s and on focus; returns the current page. */
function useBroadcasts(page: number) {
  const [data, setData] = useState<BroadcastPage | null>(null);
  const [error, setError] = useState(false);
  const [loading, setLoading] = useState(true);
  const pageRef = useRef(page);
  pageRef.current = page;
  const load = useCallback(async (quiet = false) => {
    if (!quiet) setLoading(true);
    try { setData(await listBroadcasts(pageRef.current, PAGE_SIZE)); setError(false); }
    catch { setError(true); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [page, load]);
  useEffect(() => {
    const id = window.setInterval(() => void load(true), 10000);
    const onFocus = () => void load(true);
    window.addEventListener('focus', onFocus);
    document.addEventListener('visibilitychange', onFocus);
    return () => { window.clearInterval(id); window.removeEventListener('focus', onFocus); document.removeEventListener('visibilitychange', onFocus); };
  }, [load]);
  return { data, error, loading, reload: load };
}

function MessageList({ page, setPage, b, canRead }: { page: number; setPage: (p: number) => void; b: ReturnType<typeof useBroadcasts>; canRead: boolean }) {
  const { t, lang, notify } = useStore();
  const [marking, setMarking] = useState<string | null>(null);
  const pages = Math.max(1, Math.ceil((b.data?.total ?? 0) / PAGE_SIZE));
  const mark = async (id: string) => {
    setMarking(id);
    try { await markBroadcastRead(id); await b.reload(true); } catch { notify(t('bcReadErr'), 'danger'); } finally { setMarking(null); }
  };
  return (
    <div className="space-y-2">
      {b.loading && !b.data ? (
        [0, 1, 2].map((i) => <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse" />)
      ) : b.error && !b.data ? (
        <div className="rounded-2xl border-2 border-destructive p-3 text-center">
          <p role="alert" className="text-[15px] font-black">{t('bcLoadErr')}</p>
          <Btn tone="ghost" className="mt-2 font-black" data-testid="button-broadcast-retry" onClick={() => void b.reload()}><RefreshCw className="size-4" />{t('retry')}</Btn>
        </div>
      ) : !b.data?.items.length ? (
        <div className="rounded-2xl border-2 border-dashed border-foreground/25 p-5 text-center text-[15px] font-bold" data-testid="text-broadcast-empty"><Bell className="size-7 mx-auto mb-1.5" />{t('bcEmpty')}</div>
      ) : (
        <>
          {b.error && <p role="alert" className="text-[13px] font-bold text-destructive">{t('bcLoadErr')}</p>}
          <ul className="space-y-2">
            {b.data.items.map((m) => (
              <li key={m.id} data-testid={`row-broadcast-${m.id}`} className={cn('rounded-2xl border-2 p-3', m.read ? 'border-foreground/12 bg-card' : 'border-foreground bg-card')}>
                <div className="flex items-center gap-2 mb-1">
                  {!m.read && <span className="size-2 rounded-full bg-destructive" />}
                  <span className="font-num text-[12.5px] font-black flex-1">{dateTime(new Date(m.createdAt).getTime(), lang)}</span>
                  {canRead && !m.read && (
                    <button data-testid={`button-broadcast-read-${m.id}`} disabled={marking === m.id} onClick={() => void mark(m.id)} className="h-8 px-2.5 rounded-full bg-foreground text-background text-[12px] font-black inline-flex items-center gap-1 disabled:opacity-40"><Check className="size-3.5" />{t('bcMarkRead')}</button>
                  )}
                </div>
                <p className="text-[15px] font-bold leading-snug whitespace-pre-wrap break-words">{m.text}</p>
              </li>
            ))}
          </ul>
        </>
      )}
      {pages > 1 && (
        <div className="flex items-center justify-between">
          <button data-testid="button-broadcast-prev" disabled={page <= 1} onClick={() => setPage(page - 1)} className="size-10 rounded-full bg-muted grid place-items-center disabled:opacity-30" aria-label={t('prev')}><ChevronLeft className="size-5 rtl:-scale-x-100" /></button>
          <span className="font-num text-[14px] font-black">{t('pageOf', { p: page, n: pages })}</span>
          <button data-testid="button-broadcast-next" disabled={page >= pages} onClick={() => setPage(page + 1)} className="size-10 rounded-full bg-muted grid place-items-center disabled:opacity-30" aria-label={t('next')}><ChevronRight className="size-5 rtl:-scale-x-100" /></button>
        </div>
      )}
    </div>
  );
}

const iconBtn = 'relative size-9 rounded-full bg-card border border-card-border grid place-items-center active:scale-95';

export function WorkerBell() {
  const { t } = useStore();
  const [open, setOpen] = useState(false);
  const [page, setPage] = useState(1);
  const b = useBroadcasts(page);
  const unread = b.data?.unread ?? 0;
  return (
    <>
      <button data-testid="button-notifications" aria-label={t('bcInbox')} onClick={() => { setOpen(true); void b.reload(); }} className={iconBtn}>
        <Bell className="size-4" />
        {unread > 0 && <span data-testid="badge-unread" className="absolute -top-1 -end-1 min-w-[18px] h-[18px] px-1 rounded-full bg-destructive text-destructive-foreground font-num text-[10.5px] font-black grid place-items-center">{unread > 99 ? '99+' : unread}</span>}
      </button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('bcInbox')}>
        <MessageList page={page} setPage={setPage} b={b} canRead />
      </Sheet>
    </>
  );
}

export function ManagerBroadcast() {
  const { t, notify } = useStore();
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<'send' | 'sent'>('send');
  const [text, setText] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const [page, setPage] = useState(1);
  const b = useBroadcasts(page);
  const send = async () => {
    const v = text.trim();
    if (!v) return setErr(t('bcEmptyErr'));
    if (v.length > BROADCAST_MAX) return setErr(t('bcTooLong'));
    setBusy(true); setErr(null);
    try { await sendBroadcast(v); setText(''); notify(t('bcSent')); setPage(1); await b.reload(true); setTab('sent'); }
    catch { setErr(t('bcSendErr')); } finally { setBusy(false); }
  };
  return (
    <>
      <button data-testid="button-broadcast" aria-label={t('bcTitle')} onClick={() => setOpen(true)} className={iconBtn}><Megaphone className="size-4" /></button>
      <Sheet open={open} onClose={() => setOpen(false)} title={t('bcTitle')}>
        <div className="flex rounded-full bg-muted p-1 mb-3" role="tablist">
          {(['send', 'sent'] as const).map((k) => (
            <button key={k} role="tab" aria-selected={tab === k} data-testid={`tab-broadcast-${k}`} onClick={() => setTab(k)} className={cn('flex-1 h-9 rounded-full text-[14px] font-black', tab === k ? 'bg-foreground text-background' : '')}>{t(k === 'send' ? 'bcCompose' : 'bcSentTab')}</button>
          ))}
        </div>
        {tab === 'send' ? (
          <div className="space-y-2">
            <textarea data-testid="input-broadcast" value={text} maxLength={BROADCAST_MAX} rows={5} onChange={(e) => { setText(e.target.value); setErr(null); }} placeholder={t('bcPlaceholder')}
              className="w-full rounded-2xl border-2 border-foreground/20 bg-background p-3 text-[16px] font-bold leading-snug outline-none focus:border-foreground resize-none" />
            <div className="flex justify-between text-[12.5px] font-bold"><span role="alert" className="text-destructive">{err}</span><span className="font-num">{text.length}/{BROADCAST_MAX}</span></div>
            <Btn tone="ink" className="w-full text-[16px] font-black" data-testid="button-send-broadcast" disabled={busy} onClick={() => void send()}><Send className="size-5 rtl:-scale-x-100" />{busy ? '…' : t('bcSend')}</Btn>
          </div>
        ) : <MessageList page={page} setPage={setPage} b={b} canRead={false} />}
      </Sheet>
    </>
  );
}
