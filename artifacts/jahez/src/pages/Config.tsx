import { useState } from 'react';
import { Save, RotateCcw, ShieldAlert } from 'lucide-react';
import { useStore } from '@/lib/store';
import { defaultConfig, type Config as Cfg, type IndustryKey } from '@/lib/model';
import { LabelListEditor } from '@/components/LabelListEditor';
import { Btn, Card, Empty, Field, SectionTitle, TextInput, inputCls } from '@/components/kit';

export default function Config() {
  const { t, config, setConfig, session, notify } = useStore();
  const [draft, setDraft] = useState<Cfg>(config);
  const [showErr, setShowErr] = useState(false);

  if (session?.role !== 'admin') return <Empty icon={<ShieldAlert className="size-7" />} title={t('adminOnly')} body={t('adminOnlyBody')} />;

  const dirty = JSON.stringify(draft) !== JSON.stringify(config);
  const save = () => {
    const bad = (draft.industry === 'custom' && !draft.customIndustry.trim()) || [...draft.stages, ...draft.checklist].some((x) => !x.en.trim() || !x.ar.trim());
    setShowErr(true);
    if (bad) return;
    const clean = { ...draft, customIndustry: draft.customIndustry.trim(), stages: draft.stages.map((s) => ({ ...s, en: s.en.trim(), ar: s.ar.trim() })), checklist: draft.checklist.map((s) => ({ ...s, en: s.en.trim(), ar: s.ar.trim() })) };
    setConfig(clean);
    setDraft(clean);
    setShowErr(false);
    notify(t('configSaved'));
  };

  return (
    <div className="pt-2 pb-24">
      <h1 className="text-[22px] font-black tracking-tight rise">{t('cfgTitle')}</h1>
      <p className="text-[13px] text-muted-foreground">{t('cfgSub')}</p>

      <Card className="p-4 mt-4 space-y-3">
        <Field label={t('industry')}>
          <select data-testid="select-industry" value={draft.industry} onChange={(e) => setDraft({ ...draft, industry: e.target.value as IndustryKey })} className={inputCls()}>
            {(['plastics', 'food', 'packaging', 'custom'] as const).map((k) => <option key={k} value={k}>{t(`ind_${k}`)}</option>)}
          </select>
        </Field>
        {draft.industry === 'custom' && (
          <Field label={t('customIndustry')} error={showErr && !draft.customIndustry.trim() ? t('errCustom') : undefined}>
            <TextInput data-testid="input-custom-industry" autoFocus placeholder={t('customPlaceholder')} value={draft.customIndustry} onChange={(e) => setDraft({ ...draft, customIndustry: e.target.value })} error={showErr && !draft.customIndustry.trim()} />
          </Field>
        )}
      </Card>

      <SectionTitle right={<span className="font-num text-[12px] text-muted-foreground">{draft.stages.length}</span>}>{t('stagesCfg')}</SectionTitle>
      <LabelListEditor prefix="stage" numbered items={draft.stages} onChange={(stages) => setDraft({ ...draft, stages })} addLabel={t('addStage')} showErrors={showErr} />

      <SectionTitle right={<span className="font-num text-[12px] text-muted-foreground">{draft.checklist.length}</span>}>{t('checklistCfg')}</SectionTitle>
      <LabelListEditor prefix="item" items={draft.checklist} onChange={(checklist) => setDraft({ ...draft, checklist })} addLabel={t('addItem')} showErrors={showErr} />

      <button data-testid="button-reset-defaults" onClick={() => { setDraft(defaultConfig()); setShowErr(false); }} className="mt-5 w-full min-h-11 text-[13px] font-semibold text-muted-foreground flex items-center justify-center gap-2">
        <RotateCcw className="size-4" />{t('resetDefaults')}
      </button>

      <div className="sticky bottom-0 -mx-4 mt-3 px-4 pt-3 pb-1 bg-gradient-to-t from-background via-background to-background/0">
        {dirty && <div className="text-[11px] font-bold uppercase tracking-wider text-[hsl(32_80%_36%)] mb-1.5 text-center">{t('unsaved')}</div>}
        <Btn data-testid="button-save-config" className="w-full" disabled={!dirty} onClick={save}><Save className="size-4" />{t('saveConfig')}</Btn>
      </div>
    </div>
  );
}
