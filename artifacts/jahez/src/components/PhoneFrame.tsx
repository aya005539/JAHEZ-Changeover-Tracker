import type { ReactNode } from 'react';
import { Signal, Wifi, BatteryFull } from 'lucide-react';
import { useNow, useStore } from '@/lib/store';

export function PhoneFrame({ children }: { children: ReactNode }) {
  const now = useNow(15000);
  const { dir } = useStore();
  const time = new Date(now).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  return (
    <div className="desk-bg min-h-[100dvh] w-full grid place-items-center p-2 sm:p-6 overflow-hidden">
      <div
        className="relative rounded-[56px] p-[11px] bg-[linear-gradient(145deg,hsl(210_14%_30%),hsl(210_20%_12%)_40%,hsl(210_14%_24%))] shadow-[0_40px_80px_-30px_hsl(210_40%_10%/.6),0_0_0_1px_hsl(210_10%_40%),inset_0_0_0_2px_hsl(210_10%_8%)]"
        style={{ width: 'min(415px, calc(100vw - 16px), calc((100dvh - 16px) * 0.4615))', aspectRatio: '415 / 899' }}
      >
        <span className="absolute -left-[3px] top-[22%] w-[3px] h-12 rounded-l bg-[hsl(210_14%_22%)]" />
        <span className="absolute -left-[3px] top-[31%] w-[3px] h-16 rounded-l bg-[hsl(210_14%_22%)]" />
        <span className="absolute -right-[3px] top-[27%] w-[3px] h-20 rounded-r bg-[hsl(210_14%_22%)]" />
        <div dir={dir} className="screen-grain relative h-full w-full rounded-[46px] overflow-hidden bg-background flex flex-col isolate">
          <div dir="ltr" className="relative z-40 h-14 pt-2 shrink-0 grid grid-cols-[1fr_minmax(0,104px)_1fr] items-center gap-2 px-5 text-[13px] leading-none font-semibold">
            <span className="font-num justify-self-center whitespace-nowrap">{time}</span>
            <span aria-hidden="true" className="h-[28px] w-full rounded-full bg-[hsl(210_25%_6%)]" />
            <span className="flex items-center justify-self-center gap-1"><Signal className="size-3.5 shrink-0" /><Wifi className="size-3.5 shrink-0" /><BatteryFull className="size-4 shrink-0" /></span>
          </div>
          <div className="relative flex-1 min-h-0 flex flex-col">{children}</div>
          <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-32 h-1 rounded-full bg-foreground/70 z-50 pointer-events-none" />
        </div>
      </div>
    </div>
  );
}
