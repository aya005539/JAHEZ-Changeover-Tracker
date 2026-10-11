import { useEffect, useRef, useState } from 'react';
import { Save, Upload, Trash2, Factory, Target } from 'lucide-react';
import { useStore } from '@/lib/store';
import { LOGO_MAX, LOGO_TYPES, getFactorySettings, logoUrl, putFactorySettings, uploadLogo, type FactorySettings } from '@/lib/api';
import { label, PHASE_IDS, type Baselines } from '@/lib/model';
import { Btn, TextInput } from './kit';

type Mode = 'factory' | 'targets';
const toDraft = (b?: Baselines) => Object.fromEntries(PHASE_IDS.map((id) => [id, b?.[id] == null ? '' : String(b[id])])) as Record<string, string>;

/** Shared server settings editor (admin). Branding and targets are saved together so neither overwrites the other. */
export function FactoryPanel({ mode }: { mode: Mode }) {
  const { t, lang, config, applyShared, notify } = useStore();
  const [name, setName] = useState(config.branding?.factoryName ?? '');
  const [logo, setLogo] = useState<string | null>(config.branding?.logoPath ?? null);
  const [targets, setTargets] = useState(toDraft(config.baselines));
  const [loading, setLoading] = useState(true);
  const [loadErr, setLoadErr] = useState(false);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);
  const file = useRef<HTMLInputElement>(null);

  const reset = (s: FactorySettings) => { setName(s.factoryName ?? ''); setLogo(s.logoPath ?? null); setTargets(toDraft(s.baselines)); };
  const load = () => {
    setLoading(true); setLoadErr(false);
    getFactorySettings().then((s) => { applyShared(s); reset(s); }).catch(() => setLoadErr(true)).finally(() => setLoading(false));
  };
  useEffect(load, []); // eslint-disable-line react-hooks/exhaustive-deps

  const badTarget = (v: string) => v.trim() !== '' && !(Number.isFinite(Number(v)) && Number(v) >= 0);
  const save = async () => {
    if (PHASE_IDS.some((id) => badTarget(targets[id]))) return setErr(t('errNonNeg'));
    setBusy(true); setErr(null);
    const baselines = Object.fromEntries(PHASE_IDS.map((id) => [id, targets[id].trim() === '' ? null : Number(targets[id])])) as Baselines;
    try { const s = await putFactorySettings({ factoryName: name.trim(), logoPath: logo, baselines }); applyShared(s); reset(s); notify(t('configSaved')); }
    catch { setErr(t('sharedSaveErr')); } finally { setBusy(false); }
  };
  const pick = async (f?: File) => {
    if (!f) return;
    if (!LOGO_TYPES.includes(f.type)) return setErr(t('logoType'));
    if (f.size > LOGO_MAX) return setErr(t('logoSize'));
    setBusy(true); setErr(null);
    try { setLogo(await uploadLogo(f)); } catch { setErr(t('logoUploadErr')); } finally { setBusy(false); if (file.current) file.current.value = ''; }
  };

  if (loading) return <div className="space-y-2">{[0, 1, 2].map((i) => <div key={i} className="h-14 rounded-2xl bg-muted animate-pulse" />)}</div>;
  if (loadErr) return (
    <div className="rounded-2xl border-2 border-destructive p-4 text-center"><p role="alert" className="text-[15px] font-black">{t('sharedLoadErr')}</p><Btn tone="ghost" className="mt-2 font-black" data-testid="button-shared-retry" onClick={load}>{t('retry')}</Btn></div>
  );

  return (
    <div className="space-y-3">
      {mode === 'factory' ? (
        <>
          <p className="text-[13px] font-bold flex items-center gap-1.5"><Factory className="size-4" />{t('brandingHint')}</p>
          <label className="block">
            <span className="block text-[15px] font-black mb-1.5">{t('factoryName')}</span>
            <TextInput data-testid="input-factory-name" value={name} maxLength={80} onChange={(e) => setName(e.target.value)} placeholder={t('factoryNamePh')} className="text-[16px] font-bold" />
          </label>
          <div>
            <span className="block text-[15px] font-black mb-1.5">{t('factoryLogo')}</span>
            <div className="flex items-center gap-3">
              <div className="size-20 rounded-2xl border-2 border-dashed border-foreground/25 bg-card grid place-items-center overflow-hidden shrink-0">
                {logo ? <img src={logoUrl(logo)} alt="" data-testid="img-logo-preview" className="size-full object-contain" /> : <Factory className="size-7 opacity-40" />}
              </div>
              <div className="flex-1 space-y-2">
                <input ref={file} type="file" accept={LOGO_TYPES.join(',')} hidden data-testid="input-logo-file" onChange={(e) => void pick(e.target.files?.[0])} />
                <Btn tone="ghost" className="w-full font-black border-2" data-testid="button-upload-logo" disabled={busy} onClick={() => file.current?.click()}><Upload className="size-4" />{t('uploadLogo')}</Btn>
                {logo && <Btn tone="ghost" className="w-full font-black text-destructive" data-testid="button-remove-logo" disabled={busy} onClick={() => setLogo(null)}><Trash2 className="size-4" />{t('removeLogo')}</Btn>}
              </div>
            </div>
            <p className="text-[12px] font-bold mt-1">{t('logoRules')}</p>
          </div>
        </>
      ) : (
        <>
          <p className="text-[13px] font-bold flex items-center gap-1.5"><Target className="size-4" />{t('targetsHint')}</p>
          <div className="space-y-2">
            {config.stages.map((s, i) => (
              <label key={s.id} className="flex items-center gap-2 rounded-2xl border-2 border-foreground/15 bg-card px-3 py-2">
                <span className="size-7 shrink-0 rounded-lg bg-foreground text-background grid place-items-center font-num text-[14px] font-black">{i + 1}</span>
                <span className="flex-1 min-w-0 text-[15px] font-black leading-tight">{label(s, lang)}</span>
                <TextInput data-testid={`input-target-${s.id}`} inputMode="decimal" value={targets[s.id] ?? ''} error={badTarget(targets[s.id] ?? '')} placeholder={t('targetUnset')}
                  onChange={(e) => setTargets({ ...targets, [s.id]: e.target.value })} className="w-24 font-num text-[16px] font-black text-center" />
                <span className="text-[12px] font-bold">{t('min')}</span>
              </label>
            ))}
          </div>
        </>
      )}
      {err && <p role="alert" className="text-[14px] font-bold text-destructive">{err}</p>}
      <Btn className="w-full text-[16px] font-black" data-testid={`button-save-${mode}`} disabled={busy} onClick={() => void save()}><Save className="size-5" />{busy ? '…' : t('saveShared')}</Btn>
    </div>
  );
}
