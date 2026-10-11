import { useState, type FormEvent } from 'react';
import { useLocation } from 'wouter';
import { ArrowRight, Eye, EyeOff, ShieldCheck, HardHat } from 'lucide-react';
import { useStore } from '@/lib/store';
import { USERS } from '@/lib/model';
import { unlockAudio } from '@/lib/audio';
import { apiLogin, HttpError } from '@/lib/archive';
import { getFactorySettings } from '@/lib/api';
import { Btn, Field, TextInput } from '@/components/kit';
import { BrandMark } from '@/components/Brand';
import { LangToggle } from '@/components/AppShell';
import { cn } from '@/lib/utils';

export default function Login() {
  const { t, setSession, applyShared } = useStore();
  const [, setLoc] = useLocation();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [show, setShow] = useState(false);
  const [errs, setErrs] = useState<{ email?: boolean; password?: boolean; creds?: boolean; net?: boolean }>({});
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    unlockAudio();
    if (busy) return;
    const next = { email: !/^\S+@\S+\.\S+$/.test(email.trim()), password: !password };
    if (next.email || next.password) return setErrs(next);
    setBusy(true);
    try {
      const u = await apiLogin(email.trim().toLowerCase(), password);
      setSession({ email: u.email, role: u.role });
      getFactorySettings().then(applyShared).catch(() => undefined);
      setLoc('/dashboard');
    } catch (err) {
      setErrs(err instanceof HttpError && (err.status === 401 || err.status === 400 || err.status === 403) ? { creds: true } : { net: true });
    } finally {
      setBusy(false);
    }
  };

  const fill = (i: number) => { setEmail(USERS[i].email); setPassword(USERS[i].password); setErrs({}); };

  return (
    <div className="login-screen flex-1 min-h-0 overflow-hidden flex flex-col">
      <div className="login-hero relative shrink-0 bg-foreground text-background overflow-hidden">
        <div className="absolute inset-x-0 bottom-0 h-2 hazard-stripe" />
        <svg className="absolute -bottom-10 ltr:-right-12 rtl:-left-12 opacity-[.12]" width="220" height="220" viewBox="0 0 100 100" aria-hidden>
          <g fill="none" stroke="hsl(39 96% 54%)" strokeWidth="2">
            <circle cx="50" cy="50" r="30" /><circle cx="50" cy="50" r="12" />
            {Array.from({ length: 12 }).map((_, i) => (
              <rect key={i} x="46" y="10" width="8" height="12" transform={`rotate(${i * 30} 50 50)`} />
            ))}
          </g>
        </svg>
        <div dir="ltr" className="relative grid grid-cols-[80px_minmax(0,1fr)_80px] items-center gap-2 rise">
          <LangToggle className="justify-self-start bg-background/10 border-background/15 text-background" />
            <div className="min-w-0 text-center leading-tight">
              <div className="font-black text-xl tracking-tight">JAHEZ</div>
              <div lang="ar" className="text-[15px] font-black font-['IBM_Plex_Sans_Arabic']">جاهز</div>
            </div>
          <div className="justify-self-end">
            <BrandMark size={36} />
          </div>
        </div>
      </div>

      <form onSubmit={submit} noValidate className="login-form rise" style={{ animationDelay: '200ms' }}>
        <p className="text-sm text-muted-foreground -mt-1">{t('loginSub')}</p>
        <Field label={t('email')}>
          <TextInput data-testid="input-email" type="email" dir="ltr" autoComplete="username" value={email} error={errs.email || errs.creds} onChange={(e) => setEmail(e.target.value)} placeholder="name@factory.com" />
        </Field>
        <Field label={t('password')}>
          <div className="relative">
            <TextInput data-testid="input-password" type={show ? 'text' : 'password'} dir="ltr" autoComplete="current-password" value={password} error={errs.password || errs.creds} onChange={(e) => setPassword(e.target.value)} className="pe-12" />
            <button type="button" data-testid="button-toggle-password" onClick={() => setShow(!show)} className="absolute top-1/2 -translate-y-1/2 end-1 size-10 grid place-items-center text-muted-foreground">
              {show ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
            </button>
          </div>
        </Field>
        <div role="alert" data-testid="text-login-error" className="login-error text-destructive font-semibold">
          {errs.email ? t('errEmail') : errs.password ? t('errPassword') : errs.creds ? t('errCreds') : errs.net ? t('loginNet') : ''}
        </div>
        <Btn type="submit" data-testid="button-sign-in" className="w-full" disabled={busy}>
          {t('signIn')} <ArrowRight className="size-4 rtl:-scale-x-100" />
        </Btn>

        <div className="login-demo">
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[.14em] text-primary mb-2.5">
            <span className="h-px flex-1 bg-border" />{t('demoAccess')}<span className="h-px flex-1 bg-border" />
          </div>
          <div className="grid grid-cols-2 gap-2.5">
            {USERS.map((u, i) => {
              const Icon = u.role === 'admin' ? ShieldCheck : HardHat;
              return (
                <button type="button" key={u.email} data-testid={`button-demo-${u.role}`} onClick={() => fill(i)}
                  className={cn('text-start rounded-2xl border p-3 active:scale-[.97] transition-transform', u.role === 'admin' ? 'bg-accent/15 border-accent/40' : 'bg-primary/8 border-primary/25')}>
                  <Icon className={cn('size-5', u.role === 'admin' ? 'text-[hsl(32_80%_36%)]' : 'text-primary')} />
                  <div className="text-[13px] font-bold mt-1.5">{u.role === 'admin' ? t('roleAdmin') : t('roleWorker')}</div>
                  <div dir="ltr" className="text-[10.5px] font-num text-muted-foreground mt-0.5 text-start break-all">{u.email}</div>
                  <div dir="ltr" className="text-[10.5px] font-num text-muted-foreground text-start">{u.password}</div>
                </button>
              );
            })}
          </div>
        </div>
      </form>
    </div>
  );
}
