import { useState } from 'react';
import { Save, RotateCcw, ShieldAlert, Pencil, ListChecks, ListOrdered } from 'lucide-react';
import { useStore } from '@/lib/store';
import { defaultConfig, label, type Config as Cfg, type IndustryKey, type Label } from '@/lib/model';
import { LabelListEditor } from '@/components/LabelListEditor';
import { FactoryPanel } from '@/components/FactoryPanel';
import { Btn, Empty, Sheet, TextInput, inputCls } from '@/components/kit';
import { cn } from '@/lib/utils';

const badLabel = (x: Label) => !x.en.trim() || !x.ar.trim();

export default function Config() {
  const { t, lang, config, setConfig, session, notify } = useStore();
  const [draft, setDraft] = useState<Cfg>(config);
  const [showErr, setShowErr] = useState(false);
  const [editing, setEditing] = useState<'stages' | 'checklist' | null>(null);
  const [tab, setTab] = useState<'general' | 'factory' | 'targets'>('general');

  if (session?.role !== 'admin') return <Empty icon={<ShieldAlert className="size-7" />} title={t('adminOnly')} body={t('adminOnlyBody')} />;

  const dirty = JSON.stringify(draft) !== JSON.stringify(config);
  const customBad = draft.industry === 'custom' && !draft.customIndustry.trim();
  const checklistBad = draft.checklist.some(badLabel);
  const save = () => {
    const bad = customBad || [...draft.stages, ...draft.checklist].some(badLabel);
    setShowErr(true);
    if (bad) return;
    const clean = { ...draft, customIndustry: draft.customIndustry.trim(), stages: draft.stages.map((s) => ({ ...s, en: s.en.trim(), ar: s.ar.trim() })), checklist: draft.checklist.map((s) => ({ ...s, en: s.en.trim(), ar: s.ar.trim() })) };
    setConfig(clean);
    setDraft(clean);
    setShowErr(false);
    notify(t('configSaved'));
  };
  const other = lang === 'ar' ? 'en' : 'ar';

  return (
    <div className="pt-1 pb-1 space-y-3">
      <h1 className="text-[22px] font-black tracking-tight leading-none">{t('cfgTitle')}</h1>
      <div className="flex rounded-full bg-muted p-1 border-2 border-foreground/10" role="tablist">
        {(['general', 'factory', 'targets'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} data-testid={`tab-settings-${k}`} onClick={() => setTab(k)}
            className={cn('flex-1 h-9 rounded-full text-[13.5px] font-black', tab === k ? 'bg-foreground text-background' : '')}>{t(k === 'general' ? 'tabGeneral' : k === 'factory' ? 'tabFactory' : 'tabTargets')}</button>
        ))}
      </div>
      {tab !== 'general' ? <FactoryPanel key={tab} mode={tab} /> : (<>

      <div className="space-y-2">
        <label className="block">
          <span className="block text-[15px] font-black mb-1.5">{t('industry')}</span>
          <select data-testid="select-industry" value={draft.industry} onChange={(e) => setDraft({ ...draft, industry: e.target.value as IndustryKey })} className={cn(inputCls(), 'text-[16px] font-bold border-2 border-foreground/20')}>
            {(['plastics', 'food', 'packaging', 'custom'] as const).map((k) => <option key={k} value={k}>{t(`ind_${k}`)}</option>)}
          </select>
        </label>
        {draft.industry === 'custom' && (
          <label className="block">
            <span className="block text-[15px] font-black mb-1.5">{t('customIndustry')}</span>
            <TextInput data-testid="input-custom-industry" placeholder={t('customPlaceholder')} value={draft.customIndustry} onChange={(e) => setDraft({ ...draft, customIndustry: e.target.value })} error={showErr && customBad} className="text-[16px] font-bold" />
            {showErr && customBad && <span role="alert" className="block text-[14px] font-bold text-destructive mt-1">{t('errCustom')}</span>}
          </label>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-2">
          <h2 className="text-[16px] font-black flex items-center gap-2"><ListOrdered className="size-5 text-primary" />{t('stagesCfg')} <span className="font-num">({draft.stages.length})</span></h2>
          <button data-testid="button-edit-stages" onClick={() => setEditing('stages')} className="h-10 px-3.5 rounded-full bg-primary text-primary-foreground text-[14px] font-black inline-flex items-center gap-1.5"><Pencil className="size-4" />{t('stageAdjust')}</button>
        </div>
        <ol className="space-y-2">
          {draft.stages.map((s, i) => (
            <li key={s.id}>
              <button data-testid={`row-stage-${s.id}`} onClick={() => setEditing('stages')}
                className={cn('w-full min-h-[52px] rounded-[16px] border-2 bg-card px-3 py-2 flex items-center gap-3 text-start', showErr && badLabel(s) ? 'border-destructive' : 'border-foreground/15')}>
                <span className="size-8 shrink-0 rounded-lg bg-foreground text-background grid place-items-center font-num text-[15px] font-black">{i + 1}</span>
                <span className="flex-1 min-w-0">
                  <span className="block text-[17px] font-black leading-tight">{label(s, lang) || '—'}</span>
                  <span dir={other === 'ar' ? 'rtl' : 'ltr'} className="block text-[13.5px] font-bold leading-tight mt-0.5 text-foreground/80">{s[other] || '—'}</span>
                </span>
              </button>
            </li>
          ))}
        </ol>
      </div>

      <button data-testid="button-edit-checklist" onClick={() => setEditing('checklist')}
        className={cn('w-full min-h-[60px] rounded-[18px] border-2 bg-card px-3 flex items-center gap-3 text-start', showErr && checklistBad ? 'border-destructive' : 'border-foreground/15')}>
        <ListChecks className="size-6 text-primary shrink-0" />
        <span className="flex-1 min-w-0">
          <span className="block text-[16px] font-black leading-tight">{t('checklistCfg')}</span>
          <span className="block text-[14px] font-bold">{t('itemsCount', { n: draft.checklist.length })}</span>
        </span>
        <span className="h-10 px-3.5 rounded-full bg-primary text-primary-foreground text-[14px] font-black inline-flex items-center gap-1.5"><Pencil className="size-4" />{t('stageAdjust')}</span>
      </button>

      <div className="grid grid-cols-[auto_1fr] gap-2 pt-1">
        <Btn tone="ghost" data-testid="button-reset-defaults" className="font-black border-2" onClick={() => { setDraft({ ...defaultConfig(), branding: config.branding, baselines: config.baselines }); setShowErr(false); }} aria-label={t('resetDefaults')}>
          <RotateCcw className="size-5" />
        </Btn>
        <Btn data-testid="button-save-config" className="w-full text-[16px] font-black" disabled={!dirty} onClick={save}><Save className="size-5" />{dirty ? `${t('saveConfig')} •` : t('saveConfig')}</Btn>
      </div>
      {dirty && <div className="text-[14px] font-black text-[hsl(32_80%_30%)] text-center -mt-1">{t('unsaved')}</div>}
      </>)}

      <Sheet open={editing === 'stages'} onClose={() => setEditing(null)} title={t('stagesCfg')}>
        <p className="text-[14px] font-black mb-2" data-testid="text-phases-fixed">{t('phasesFixed')}</p>
        <LabelListEditor prefix="stage" numbered fixed items={draft.stages} onChange={(stages) => setDraft({ ...draft, stages })} addLabel={t('addStage')} showErrors={showErr} />
        <Btn className="w-full mt-3 text-[16px] font-black" data-testid="button-done-stages" onClick={() => setEditing(null)}>{t('done')}</Btn>
      </Sheet>
      <Sheet open={editing === 'checklist'} onClose={() => setEditing(null)} title={t('checklistCfg')}>
        <LabelListEditor prefix="item" items={draft.checklist} onChange={(checklist) => setDraft({ ...draft, checklist })} addLabel={t('addItem')} showErrors={showErr} />
        <Btn className="w-full mt-3 text-[16px] font-black" data-testid="button-done-checklist" onClick={() => setEditing(null)}>{t('done')}</Btn>
      </Sheet>
    </div>
  );
}
