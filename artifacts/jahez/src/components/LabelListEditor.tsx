import { Plus, Trash2, ChevronUp, ChevronDown } from 'lucide-react';
import { useStore } from '@/lib/store';
import { uid, type Label } from '@/lib/model';
import { TextInput } from './kit';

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
    <div className="space-y-3">
      {items.length === 0 && <p className="text-[15px] font-bold p-2">{t('emptyList')}</p>}
      {items.map((it, i) => {
        const bad = showErrors && (!it.en.trim() || !it.ar.trim());
        return (
          <div key={it.id} className={`rounded-[18px] border-2 bg-card p-3 space-y-2 ${bad ? 'border-destructive' : 'border-foreground/15'}`}>
            <div className="flex items-center gap-1.5">
              <span className="size-8 rounded-lg bg-foreground text-background grid place-items-center font-num text-[14px] font-black">{numbered ? i + 1 : '•'}</span>
              <span className="flex-1" />
              <button data-testid={`button-up-${prefix}-${it.id}`} aria-label={t('moveUp')} disabled={i === 0} onClick={() => move(i, -1)} className="size-10 rounded-full grid place-items-center bg-muted disabled:opacity-30"><ChevronUp className="size-5" /></button>
              <button data-testid={`button-down-${prefix}-${it.id}`} aria-label={t('moveDown')} disabled={i === items.length - 1} onClick={() => move(i, 1)} className="size-10 rounded-full grid place-items-center bg-muted disabled:opacity-30"><ChevronDown className="size-5" /></button>
              <button data-testid={`button-delete-${prefix}-${it.id}`} aria-label={t('remove')} onClick={() => onChange(items.filter((x) => x.id !== it.id))} className="size-10 rounded-full grid place-items-center bg-destructive/12 text-destructive"><Trash2 className="size-5" /></button>
            </div>
            <TextInput data-testid={`input-${prefix}-ar-${it.id}`} dir="rtl" placeholder={t('labelAr')} aria-label={t('labelAr')} value={it.ar} onChange={(e) => patch(it.id, { ar: e.target.value })} error={showErrors && !it.ar.trim()} className="text-[16px] font-bold font-['IBM_Plex_Sans_Arabic']" />
            <TextInput data-testid={`input-${prefix}-en-${it.id}`} dir="ltr" placeholder={t('labelEn')} aria-label={t('labelEn')} value={it.en} onChange={(e) => patch(it.id, { en: e.target.value })} error={showErrors && !it.en.trim()} className="text-[16px] font-bold" />
            {bad && <p role="alert" className="text-[14px] font-bold text-destructive">{t('errLabels')}</p>}
          </div>
        );
      })}
      <button data-testid={`button-add-${prefix}`} onClick={() => onChange([...items, { id: uid(), en: '', ar: '' }])}
        className="w-full min-h-12 rounded-2xl border-2 border-dashed border-primary text-primary text-[16px] font-black flex items-center justify-center gap-2 active:scale-[.98] transition-transform">
        <Plus className="size-5" />{addLabel}
      </button>
    </div>
  );
}
