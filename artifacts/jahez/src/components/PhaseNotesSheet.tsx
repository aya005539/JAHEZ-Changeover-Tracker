import { useEffect, useState } from 'react';
import { Save } from 'lucide-react';
import { useStore } from '@/lib/store';
import { label, setPhaseNote, type Label } from '@/lib/model';
import { Btn, Sheet } from './kit';

/** Phase notes save independently of timings (no reason required, no edit flag). */
export function PhaseNotesSheet({ stage, open, onClose }: { stage: Label; open: boolean; onClose: () => void }) {
  const { t, lang, run, updateRun, notify } = useStore();
  const [text, setText] = useState('');
  useEffect(() => { if (open) setText(run?.phaseNotes?.[stage.id] ?? ''); }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <Sheet open={open} onClose={onClose} title={`${t('phaseNotes')} · ${label(stage, lang)}`}>
      <div className="space-y-3">
        <textarea data-testid={`input-phase-note-${stage.id}`} value={text} maxLength={1000} rows={6} onChange={(e) => setText(e.target.value)} placeholder={t('phaseNotesPh')}
          className="w-full rounded-2xl border-2 border-foreground/20 bg-background p-3 text-[16px] font-bold leading-snug outline-none focus:border-foreground resize-none" />
        <Btn className="w-full text-[16px] font-black" data-testid={`button-save-phase-note-${stage.id}`} onClick={() => { updateRun((r) => setPhaseNote(r, stage.id, text)); notify(t('noteSaved')); onClose(); }}>
          <Save className="size-5" />{t('saveNote')}
        </Btn>
      </div>
    </Sheet>
  );
}
