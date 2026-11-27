import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { TrendingUp } from 'lucide-react';
import { fcfa } from '@/lib/format';
import { usePreferences } from '@/lib/preferences';

export default function SalesChart({ series = [] }) {
  const { tr, lang } = usePreferences();
  const data = series.map((point) => {
    const date = new Date(`${point.day}T00:00:00`);
    return {
      ...point,
      label: date.toLocaleDateString(lang === 'en' ? 'en-GB' : 'fr-FR', { day: '2-digit', month: 'short' }),
    };
  });

  const total = data.reduce((sum, point) => sum + Number(point.amount || 0), 0);
  const orders = data.reduce((sum, point) => sum + Number(point.orders || 0), 0);

  return (
    <section className="soft-card flex flex-col p-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold">{tr('Activité des 7 derniers jours', 'Last 7 days activity')}</h2>
          <p className="text-[11px] text-muted-foreground">
            {tr('Montants encaissés à chaque remise validée', 'Amounts collected on each confirmed handover')}
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-500/10 px-3 py-1.5 text-[11px] font-semibold text-emerald-700">
          <TrendingUp className="h-3.5 w-3.5" /> {fcfa(total)}
        </span>
      </div>

      <div className="mt-4 h-52 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 6, right: 6, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="merchantRevenue" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity={0.34} />
                <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 4" stroke="hsl(var(--border))" vertical={false} />
            <XAxis
              dataKey="label"
              tickLine={false}
              axisLine={false}
              tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }}
              dy={6}
            />
            <YAxis hide domain={[0, 'auto']} />
            <Tooltip
              formatter={(value) => [fcfa(value), tr('Encaissé', 'Collected')]}
              contentStyle={{
                borderRadius: 12,
                border: '1px solid hsl(var(--border))',
                background: 'hsl(var(--popover))',
                color: 'hsl(var(--popover-foreground))',
                fontSize: 12,
              }}
            />
            <Area
              type="monotone"
              dataKey="amount"
              stroke="hsl(var(--primary))"
              strokeWidth={2.5}
              fill="url(#merchantRevenue)"
              dot={{ r: 2.5, fill: 'hsl(var(--primary))', strokeWidth: 0 }}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      <p className="mt-2 text-[11px] font-medium text-muted-foreground">
        {tr(`${orders} course(s) créée(s) cette semaine`, `${orders} delivery(ies) created this week`)}
      </p>
    </section>
  );
}