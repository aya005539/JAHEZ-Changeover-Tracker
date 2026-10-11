import { useState } from 'react';
import { Plus, Trash2, ChevronUp, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { useStore } from '@/lib/store';
import { uid, type Label } from '@/lib/model';
import { TextInput } from './kit';
import { cn } from '@/lib/utils';

/** Pages one bilingual entry at a time so inputs stay full-size inside fixed-height sheets. */
export function LabelListEditor({ items, onChange, addLabel, showErrors, prefix, numbered, fixed }: {
  items: Label[]; onChange: (l: Label[]) => void; addLabel: string; showErrors: boolean; prefix: string; numbered?: boolean; fixed?: boolean;
}) {
  const { t } = useStore();
  const [idx, setIdx] = useState(0);
  const i = Math.min(idx, Math.max(0, items.length - 1));
  const it = items[i];
  const isBad = (x: Label) => showErrors && (!x.en.trim() || !x.ar.trim());
  const patch = (id: string, p: Partial<Label>) => onChange(items.map((x) => (x.id === id ? { ...x, ...p } : x)));
  const move = (d: -1 | 1) => {
    const j = i + d;
    if (j < 0 || j >= items.length) return;
    const n = [...items];
    [n[i], n[j]] = [n[j], n[i]];
    onChange(n);
    setIdx(j);
  };
  const add = () => { onChange([...items, { id: uid(), en: '', ar: '' }]); setIdx(items.length); };
  const remove = () => { if (!it) return; onChange(items.filter((x) => x.id !== it.id)); setIdx(Math.max(0, i - 1)); };

  return (
    <div className="space-y-3">
      {items.length > 0 && (
        <div className="flex flex-wrap gap-1.5" role="tablist">
          {items.map((x, k) => (
            <button key={x.id} role="tab" aria-selected={k === i} data-testid={`button-page-${prefix}-${k + 1}`} onClick={() => setIdx(k)}
              className={cn('size-10 rounded-xl font-num text-[15px] font-black border-2', k === i ? 'bg-foreground text-background border-foreground' : isBad(x) ? 'border-destructive text-destructive' : 'border-foreground/20 bg-card')}>
              {k + 1}
            </button>
          ))}
        </div>
      )}
      {!it ? (
        <p className="text-[15px] font-bold p-2">{t('emptyList')}</p>
      ) : (
        <div key={it.id} className={cn('rounded-[18px] border-2 bg-card p-3.5 space-y-3', isBad(it) ? 'border-destructive' : 'border-foreground/15')} data-testid={`card-${prefix}-${it.id}`}>
          <div className="flex items-center gap-1.5">
            <span className="text-[15px] font-black">{numbered ? `#${i + 1}` : ''} <span className="font-num">{t('entryOf', { i: i + 1, n: items.length })}</span></span>
            <span className="flex-1" />
            {!fixed && <>
            <button data-testid={`button-up-${prefix}-${it.id}`} aria-label={t('moveUp')} disabled={i === 0} onClick={() => move(-1)} className="size-10 rounded-full grid place-items-center bg-muted disabled:opacity-30"><ChevronUp className="size-5" /></button>
            <button data-testid={`button-down-${prefix}-${it.id}`} aria-label={t('moveDown')} disabled={i === items.length - 1} onClick={() => move(1)} className="size-10 rounded-full grid place-items-center bg-muted disabled:opacity-30"><ChevronDown className="size-5" /></button>
            <button data-testid={`button-delete-${prefix}-${it.id}`} aria-label={t('remove')} onClick={remove} className="size-10 rounded-full grid place-items-center bg-destructive/12 text-destructive"><Trash2 className="size-5" /></button>
            </>}
          </div>
          <label className="block">
            <span className="block text-[14px] font-black mb-1">{t('labelAr')}</span>
            <TextInput data-testid={`input-${prefix}-ar-${it.id}`} dir="rtl" value={it.ar} onChange={(e) => patch(it.id, { ar: e.target.value })} error={showErrors && !it.ar.trim()} className="text-[17px] font-bold font-['IBM_Plex_Sans_Arabic'] border-2" />
          </label>
          <label className="block">
            <span className="block text-[14px] font-black mb-1">{t('labelEn')}</span>
            <TextInput data-testid={`input-${prefix}-en-${it.id}`} dir="ltr" value={it.en} onChange={(e) => patch(it.id, { en: e.target.value })} error={showErrors && !it.en.trim()} className="text-[17px] font-bold border-2" />
          </label>
          {isBad(it) && <p role="alert" className="text-[14px] font-bold text-destructive">{t('errLabels')}</p>}
          <div className="grid grid-cols-2 gap-2">
            <button data-testid={`button-prev-${prefix}`} disabled={i === 0} onClick={() => setIdx(i - 1)} className="min-h-11 rounded-xl border-2 border-foreground/20 font-black text-[14px] inline-flex items-center justify-center gap-1 disabled:opacity-30"><ChevronLeft className="size-5 rtl:-scale-x-100" />{t('prev')}</button>
            <button data-testid={`button-next-${prefix}`} disabled={i >= items.length - 1} onClick={() => setIdx(i + 1)} className="min-h-11 rounded-xl border-2 border-foreground/20 font-black text-[14px] inline-flex items-center justify-center gap-1 disabled:opacity-30">{t('next')}<ChevronRight className="size-5 rtl:-scale-x-100" /></button>
          </div>
        </div>
      )}
      {!fixed && <button data-testid={`button-add-${prefix}`} onClick={add}
        className="w-full min-h-12 rounded-2xl border-2 border-dashed border-primary text-primary text-[16px] font-black flex items-center justify-center gap-2 active:scale-[.98] transition-transform">
        <Plus className="size-5" />{addLabel}
      </button>}
    </div>
  );
}
