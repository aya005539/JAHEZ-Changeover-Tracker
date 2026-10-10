import type { ButtonHTMLAttributes, InputHTMLAttributes, ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { FitView } from './FitView';
import { X } from 'lucide-react';
import { cn } from '@/lib/utils';

type Tone = 'primary' | 'accent' | 'danger' | 'ghost' | 'ink';
const tones: Record<Tone, string> = {
  primary: 'bg-primary text-primary-foreground shadow-[0_6px_16px_-8px_hsl(190_58%_20%/.7)]',
  accent: 'bg-accent text-accent-foreground shadow-[0_6px_16px_-8px_hsl(39_96%_40%/.8)]',
  danger: 'bg-destructive text-destructive-foreground shadow-[0_6px_16px_-8px_hsl(6_78%_40%/.8)]',
  ink: 'bg-foreground text-background',
  ghost: 'bg-card text-foreground border border-card-border',
};

export function Btn({ tone = 'primary', className, children, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { tone?: Tone }) {
  return (
    <button
      {...p}
      className={cn(
        'min-h-12 rounded-2xl px-4 font-semibold text-[15px] inline-flex items-center justify-center gap-2 transition-transform active:scale-[.97] disabled:opacity-40 disabled:active:scale-100 disabled:cursor-not-allowed',
        tones[tone],
        className,
      )}
    >
      {children}
    </button>
  );
}

export function Field({ label, hint, error, children }: { label: string; hint?: string; error?: string; children: ReactNode }) {
  return (
    <label className="block">
      <span className="block text-[12px] font-semibold uppercase tracking-[.08em] text-muted-foreground mb-1.5">{label}</span>
      {children}
      {error ? (
        <span role="alert" className="block text-[12px] text-destructive mt-1.5 font-medium">{error}</span>
      ) : hint ? (
        <span className="block text-[12px] text-muted-foreground mt-1.5">{hint}</span>
      ) : null}
    </label>
  );
}

export const inputCls = (err?: boolean) =>
  cn(
    'w-full min-h-12 rounded-xl bg-background border px-3.5 text-[15px] outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/20',
    err ? 'border-destructive' : 'border-input',
  );

export function TextInput({ error, className, ...p }: InputHTMLAttributes<HTMLInputElement> & { error?: boolean }) {
  return <input {...p} className={cn(inputCls(error), className)} />;
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn('rounded-[22px] bg-card border border-card-border', className)}>{children}</div>;
}

export function SectionTitle({ children, right }: { children: ReactNode; right?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 mb-3 mt-6">
      <h2 className="text-[12px] font-bold uppercase tracking-[.14em] text-primary">{children}</h2>
      {right}
    </div>
  );
}

/** Bottom sheet rendered inside the phone screen (never portals out of the frame). */
export function Sheet({ open, onClose, title, children, tone = 'default' }: { open: boolean; onClose: () => void; title: string; children: ReactNode; tone?: 'default' | 'danger' }) {
  if (!open) return null;
  const target = document.getElementById('phone-overlays');
  if (!target) return null;
  return createPortal(
    <div className="absolute inset-0 z-50 flex flex-col justify-end pointer-events-auto">
      <button aria-label="close" data-testid="button-sheet-backdrop" className="absolute inset-0 bg-foreground/45 backdrop-blur-[2px] animate-in fade-in" onClick={onClose} />
      <div className="relative rounded-t-[28px] bg-card max-h-[92%] h-[88%] overflow-hidden">
        <FitView>
        {tone === 'danger' && <div className="h-2 hazard-stripe rounded-t-[28px]" />}
        <div className="sticky top-0 bg-card/95 backdrop-blur px-5 pt-3 pb-3 flex items-center justify-between z-10">
          <div className="absolute left-1/2 -translate-x-1/2 top-1.5 w-10 h-1 rounded-full bg-border" />
          <h3 className={cn('text-[18px] font-black mt-2 leading-tight pe-2', tone === 'danger' && 'text-destructive')}>{title}</h3>
          <button onClick={onClose} data-testid="button-sheet-close" className="mt-2 size-10 rounded-full bg-muted grid place-items-center"><X className="size-4" /></button>
        </div>
        <div className="px-4 pb-4">{children}</div>
        </FitView>
      </div>
    </div>, target
  );
}

export function Empty({ icon, title, body, children }: { icon: ReactNode; title: string; body: string; children?: ReactNode }) {
  return (
    <div className="flex flex-col items-center text-center py-10 px-6 rise">
      <div className="size-16 rounded-2xl bg-muted grid place-items-center text-primary mb-4">{icon}</div>
      <h3 className="text-lg font-bold">{title}</h3>
      <p className="text-sm text-muted-foreground mt-1.5 max-w-[260px]">{body}</p>
      {children && <div className="mt-5 w-full">{children}</div>}
    </div>
  );
}
