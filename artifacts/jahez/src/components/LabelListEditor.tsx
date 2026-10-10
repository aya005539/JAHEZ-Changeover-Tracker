import { Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import { useStore } from '@/lib/store';
import { uid, type Label } from '@/lib/model';
import { Card, TextInput } from './kit';

export function LabelListEditor({ items, onChange, addLabel, showErrors, prefix, numbered }: {
  items: Label[]; onChange: (l: Label[]) => void; addLabel: string; showErrors: boolean; prefix: string; numbered?: boolean;
}) {
  const { t } = useStore();
  const patch = (id: string, p: Partial<Label>) => onChange(items.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const move = (i: number, d: -1 | 1) => {
    const n = [...items];
    const j = i + d;
    if (j < 0 || j >= n.length) return;
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
  };
  return (
    <div className="space-y-2">
      {items.length === 0 && <Card className="p-4 text-[13px] text-muted-foreground">{t('emptyList')}</Card>}
      {items.map((it, i) => {
        const bad = showErrors && (!it.en.trim() || !it.ar.trim());
        return (
          <Card key={it.id} className={bad ? 'config-label-row p-2 border-destructive/60' : 'config-label-row p-2'}>
            <div className="flex items-center gap-1">
              {numbered && <span className="size-7 rounded-lg bg-muted grid place-items-center font-num text-[12px] font-bold">{i + 1}</span>}
              <span className="flex-1" />
              <button data-testid={`button-up-${prefix}-${it.id}`} aria-label={t('moveUp')} disabled={i === 0} onClick={() => move(i, -1)} className="size-9 rounded-full grid place-items-center bg-muted disabled:opacity-30"><ChevronUp className="size-4" /></button>
              <button data-testid={`button-down-${prefix}-${it.id}`} aria-label={t('moveDown')} disabled={i === items.length - 1} onClick={() => move(i, 1)} className="size-9 rounded-full grid place-items-center bg-muted disabled:opacity-30"><ChevronDown className="size-4" /></button>
              <button data-testid={`button-delete-${prefix}-${it.id}`} aria-label={t('remove')} onClick={() => onChange(items.filter((x) => x.id !== it.id))} className="size-9 rounded-full grid place-items-center bg-destructive/10 text-destructive"><Trash2 className="size-4" /></button>
            </div>
            <div className="grid grid-cols-2 gap-1">
              <TextInput data-testid={`input-${prefix}-en-${it.id}`} dir="ltr" placeholder={t('labelEn')} aria-label={t('labelEn')} value={it.en} onChange={(e) => patch(it.id, { en: e.target.value })} error={showErrors && !it.en.trim()} className="min-h-11 text-[14px]" />
              <TextInput data-testid={`input-${prefix}-ar-${it.id}`} dir="rtl" placeholder={t('labelAr')} aria-label={t('labelAr')} value={it.ar} onChange={(e) => patch(it.id, { ar: e.target.value })} error={showErrors && !it.ar.trim()} className="min-h-11 text-[14px] font-['IBM_Plex_Sans_Arabic']" />
            </div>
            {bad && <p role="alert" className="text-[12px] text-destructive mt-1.5">{t('errLabels')}</p>}
          </Card>
        );
      })}
      <button data-testid={`button-add-${prefix}`} onClick={() => onChange([...items, { id: uid(), en: '', ar: '' }])}
        className="w-full min-h-12 rounded-2xl border-2 border-dashed border-primary/40 text-primary font-semibold flex items-center justify-center gap-2 active:scale-[.98] transition-transform">
        <Plus className="size-4" />{addLabel}
      </button>
    </div>
  );
}
