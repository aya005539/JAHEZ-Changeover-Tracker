import { useEffect, useState } from 'react';
import { Save, ClipboardPen } from 'lucide-react';
import { useStore } from '@/lib/store';
import { getFollowup, HttpError, putFollowup } from '@/lib/archive';
import { Btn, Sheet } from './kit';

/** Admin edits; worker sees read-only. Loads latest server value on open. */
export function ManagementActionSheet({ reportId, open, onClose, onSaved }: { reportId: string; open: boolean; onClose: () => void; onSaved?: (action: string) => void }) {
  const { t, session, notify } = useStore();
  const admin = session?.role === 'admin';
  const [text, setText] = useState('');
  const [loading, setLoading] = useState(false);
  const [loadErr, setLoadErr] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveErr, setSaveErr] = useState(false);

  useEffect(() => {
    if (!open) return;
    let alive = true;
    setLoading(true); setLoadErr(false); setSaveErr(false);
    getFollowup(reportId)
      .then((f) => { if (alive) setText(f.action ?? ''); })
      .catch((e) => { if (!alive) return; if (e instanceof HttpError && e.status === 404) setText(''); else setLoadErr(true); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [open, reportId]);

  const save = async () => {
    if (saving) return;
    setSaving(true); setSaveErr(false);
    try {
      const r = await putFollowup(reportId, text.trim());
      onSaved?.(r.action);
      notify(t('mgmtSaved'));
      onClose();
    } catch { setSaveErr(true); } finally { setSaving(false); }
  };

  return (
    <Sheet open={open} onClose={onClose} title={t('mgmtTitle')}>
      <div className="space-y-3" data-testid="sheet-management-action">
        <div className="font-num text-[14px] font-black">#{reportId.toUpperCase()}</div>
        {loading ? (
          <div className="h-36 rounded-2xl bg-muted animate-pulse" />
        ) : loadErr ? (
          <p role="alert" className="text-[15px] font-bold text-destructive">{t('mgmtLoadErr')}</p>
        ) : admin ? (
          <textarea data-testid="input-management-action" value={text} onChange={(e) => setText(e.target.value)} maxLength={2000} rows={6}
            placeholder={t('mgmtPlaceholder')}
            className="w-full rounded-2xl border-2 border-foreground/20 bg-background p-3 text-[16px] font-bold leading-snug outline-none focus:border-primary resize-none" />
        ) : (
          <div data-testid="text-management-action" className="rounded-2xl border-2 border-foreground/15 bg-card p-3 text-[16px] font-bold leading-snug whitespace-pre-wrap break-words min-h-24 flex gap-2">
            <ClipboardPen className="size-5 text-primary shrink-0 mt-0.5" />{text.trim() || t('mgmtEmpty')}
          </div>
        )}
        {saveErr && <p role="alert" className="text-[14px] font-bold text-destructive">{t('mgmtSaveErr')}</p>}
        {admin && !loadErr && (
          <Btn className="w-full text-[16px] font-black" data-testid="button-save-management-action" disabled={loading || saving} onClick={save}>
            <Save className="size-5" />{t('mgmtSave')}
          </Btn>
        )}
      </div>
    </Sheet>
  );
}
