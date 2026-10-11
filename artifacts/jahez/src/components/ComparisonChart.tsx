import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '@/lib/store';
import { benchFor, label, type Config } from '@/lib/model';

export function ComparisonChart({ perStage, config: cfg }: { perStage: (number | null)[]; config?: Config }) {
  const { t, lang, config: live } = useStore();
  const config = cfg ?? live;
  const rtl = lang === 'ar';
  const b = benchFor(config);
  const data = config.stages.map((s, i) => ({
    name: label(s, lang),
    jb16: b[i].jb16,
    jb17: b[i].jb17,
    cur: perStage[i] != null ? Math.round((perStage[i] as number) * 10) / 10 : null,
  }));
  const tick = { fontSize: 12, fontWeight: 800, fill: 'hsl(var(--foreground))' };
  return (
    <div className="h-[200px] -mx-1" dir="ltr" data-testid="chart-comparison">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 6, right: 4, left: 4, bottom: 2 }} barCategoryGap="20%">
          <CartesianGrid vertical={false} stroke="hsl(var(--border))" />
          <XAxis dataKey="name" reversed={rtl} tickLine={false} axisLine={false} interval={0} height={30} tick={tick}
            tickFormatter={(v: string) => (v.length > 11 ? `${v.slice(0, 10)}…` : v)} />
          <YAxis orientation={rtl ? 'right' : 'left'} width={32} tickLine={false} axisLine={false} tick={tick} />
          <Tooltip cursor={{ fill: 'hsl(var(--muted))' }}
            contentStyle={{ borderRadius: 12, border: '1px solid hsl(var(--border))', background: 'hsl(var(--card))', fontSize: 13, fontWeight: 700, direction: rtl ? 'rtl' : 'ltr' }}
            formatter={(v) => (v == null ? t("cls_missing") : `${v} ${t("min")}`)} />
          <Legend iconType="circle" iconSize={10} wrapperStyle={{ fontSize: 13, fontWeight: 800, color: 'hsl(var(--foreground))', direction: rtl ? 'rtl' : 'ltr' }} />
          <Bar dataKey="jb16" name={`${t('jb16')}*`} fill="hsl(var(--chart-1))" radius={[4, 4, 0, 0]} />
          <Bar dataKey="jb17" name={`${t('jb17')}*`} fill="hsl(var(--chart-2))" radius={[4, 4, 0, 0]} />
          <Bar dataKey="cur" name={t('currentRun')} fill="hsl(var(--chart-3))" radius={[4, 4, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
