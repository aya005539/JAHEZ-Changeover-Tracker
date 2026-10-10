import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '@/lib/store';
import { JB16, JB17, label } from '@/lib/model';

export function ComparisonChart({ perStage }: { perStage: (number | null)[] }) {
  const { t, lang, config } = useStore();
  const rtl = lang === 'ar';
  const data = config.stages.map((s, i) => ({
    name: label(s, lang),
    jb16: JB16[i] ?? null,
    jb17: JB17[i] ?? null,
    cur: perStage[i] != null ? Math.round((perStage[i] as number) * 10) / 10 : 0,
  }));
  return (
    <div className="h-[212px] -mx-1" dir="ltr" data-testid="chart-comparison">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 4, left: 4, bottom: 4 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
          <XAxis dataKey="name" reversed={rtl} tickLine={false} axisLine={false} interval={0} height={34}
            tick={{ fontSize: 12, fontWeight: 800, fill: 'hsl(var(--foreground))' }}
            tickFormatter={(v: string) => (v.length > 9 ? `${v.slice(0, 8)}…` : v)} />
          <YAxis orientation={rtl ? 'right' : 'left'} width={34} tickLine={false} axisLine={false} tick={{ fontSize: 12, fontWeight: 800, fill: 'hsl(var(--foreground))' }} />
          <Tooltip cursor={{ fill: 'hsl(var(--muted))' }}
            contentStyle={{ borderRadius: 12, border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))', fontSize: 13, fontWeight: 700, direction: rtl ? 'rtl' : 'ltr' }}
            formatter={(v: number) => `${v} ${t('min')}`} />
          <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize: 13, fontWeight: 800, color: 'hsl(var(--foreground))', direction: rtl ? 'rtl' : 'ltr' }} />
          <Bar dataKey="jb16" name={`${t('jb16')}*`} fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
          <Bar dataKey="jb17" name={`${t('jb17')}*`} fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
          <Bar dataKey="cur" name={t('currentRun')} fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
