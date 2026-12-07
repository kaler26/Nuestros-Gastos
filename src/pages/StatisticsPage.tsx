import { useMemo, useState } from 'react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { useData } from '../context/DataContext';
import type { StatsPeriod } from '../types/domain';
import { formatEuroCents } from '../utils/formatters';
import { calculatePeriodStats } from '../utils/stats';

const PERIOD_OPTIONS: { value: StatsPeriod; label: string }[] = [
  { value: '1m', label: 'Último mes' },
  { value: '3m', label: '3 meses' },
  { value: '6m', label: '6 meses' },
  { value: '1y', label: '1 año' },
  { value: 'all', label: 'Histórico' },
];

export function StatisticsPage() {
  const { partnerPair, categories, expenses, loading } = useData();
  const [period, setPeriod] = useState<StatsPeriod>('6m');

  const [memberA, memberB] = partnerPair;

  const stats = useMemo(
    () =>
      calculatePeriodStats(
        expenses,
        categories,
        period,
        memberA.uid,
        memberB.uid
      ),
    [expenses, categories, period, memberA.uid, memberB.uid]
  );

  const chartData = useMemo(
    () =>
      stats.monthlySeries.map((point) => ({
        name: point.label,
        total: Number((point.totalCents / 100).toFixed(2)),
        userA: Number((point.paidByACents / 100).toFixed(2)),
        userB: Number((point.paidByBCents / 100).toFixed(2)),
      })),
    [stats.monthlySeries]
  );

  const pieData = useMemo(
    () =>
      stats.categoryDistribution.map((c) => ({
        name: c.name,
        value: Number((c.totalCents / 100).toFixed(2)),
        color: c.color,
        cents: c.totalCents,
        percentage: c.percentage,
      })),
    [stats.categoryDistribution]
  );

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-12 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        <div className="h-64 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/70" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Selector de periodo */}
      <section className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {PERIOD_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setPeriod(opt.value)}
            className={`flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition ${
              period === opt.value
                ? 'bg-emerald-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </section>

      <p className="px-1 text-[11px] text-slate-500 dark:text-slate-400">
        Las estadísticas analizan únicamente gastos compartidos de consumo
        (excluyen transferencias entre vosotros y liquidaciones).
      </p>

      {/* KPIs principales */}
      <section className="grid grid-cols-2 gap-3">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Total en el periodo
          </div>
          <div className="tabular-nums mt-1 text-xl font-extrabold text-slate-900 dark:text-slate-50">
            {formatEuroCents(stats.totalSpentCents)}
          </div>
          <div className="mt-1 text-[11px] text-slate-400">
            {stats.expenseCount}{' '}
            {stats.expenseCount === 1 ? 'gasto' : 'gastos'}
          </div>
        </div>

        <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <div className="text-xs text-slate-500 dark:text-slate-400">
            Media mensual
          </div>
          <div className="tabular-nums mt-1 text-xl font-extrabold text-emerald-700 dark:text-emerald-400">
            {formatEuroCents(stats.averageMonthlyCents)}
          </div>
          <div className="mt-1 flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400">
            {stats.monthComparisonDeltaCents >= 0 ? (
              <TrendingUp className="h-3.5 w-3.5 text-rose-500" />
            ) : (
              <TrendingDown className="h-3.5 w-3.5 text-emerald-500" />
            )}
            <span>
              Este mes vs anterior:{' '}
              {formatEuroCents(stats.monthComparisonDeltaCents, {
                showSign: true,
              })}
            </span>
          </div>
        </div>
      </section>

      {stats.expenseCount === 0 ? (
        <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-10 text-center dark:border-slate-700 dark:bg-slate-900/50">
          <BarChart3 className="mx-auto mb-3 h-10 w-10 text-slate-400" />
          <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
            Sin datos suficientes en este periodo
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Registra gastos compartidos para ver gráficos de evolución y
            categorías.
          </p>
        </div>
      ) : (
        <>
          {/* Evolución mensual */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              Evolución del gasto mensual
            </h3>
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
              Total de consumo compartido por mes (€)
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#94a3b825"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={45}
                  />
                  <Tooltip
                    formatter={(value: number) =>
                      formatEuroCents(Math.round(value * 100))
                    }
                    contentStyle={{
                      borderRadius: '14px',
                      border: 'none',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="total"
                    name="Total mensual"
                    fill="#059669"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Comparación entre ambos usuarios */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              Comparación entre ambos
            </h3>
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
              Pagado por {memberA.displayName} ({formatEuroCents(stats.paidByACents)}) vs{' '}
              {memberB.displayName} ({formatEuroCents(stats.paidByBCents)})
            </p>
            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="#94a3b825"
                  />
                  <XAxis
                    dataKey="name"
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 11, fill: '#64748b' }}
                    axisLine={false}
                    tickLine={false}
                    width={45}
                  />
                  <Tooltip
                    formatter={(value: number) =>
                      formatEuroCents(Math.round(value * 100))
                    }
                    contentStyle={{
                      borderRadius: '14px',
                      border: 'none',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="userA"
                    name={memberA.displayName}
                    fill="#059669"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="userB"
                    name={memberB.displayName}
                    fill="#38BDF8"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Distribución por categorías */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              Distribución por categorías
            </h3>
            {stats.topCategory && (
              <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                Mayor gasto: <strong>{stats.topCategory.name}</strong> (
                {formatEuroCents(stats.topCategory.totalCents)})
              </p>
            )}

            <div className="h-56 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius={52}
                    outerRadius={82}
                    paddingAngle={2}
                  >
                    {pieData.map((entry) => (
                      <Cell key={entry.name} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value: number) =>
                      formatEuroCents(Math.round(value * 100))
                    }
                    contentStyle={{
                      borderRadius: '14px',
                      border: 'none',
                      boxShadow: '0 10px 25px rgba(0,0,0,0.12)',
                      fontSize: '12px',
                    }}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>

            <div className="mt-2 space-y-2.5">
              {stats.categoryDistribution.map((cat) => (
                <div
                  key={cat.categoryId}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: `${cat.color}20`,
                        color: cat.color,
                      }}
                    >
                      <CategoryIcon name={cat.icon} className="h-3.5 w-3.5" />
                    </span>
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-slate-800 dark:text-slate-200">
                        {cat.name}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {cat.count} {cat.count === 1 ? 'gasto' : 'gastos'}
                      </div>
                    </div>
                  </div>
                  <div className="tabular-nums text-right">
                    <div className="font-bold text-slate-900 dark:text-slate-100">
                      {formatEuroCents(cat.totalCents)}
                    </div>
                    <div className="text-[11px] text-slate-400">
                      {Math.round(cat.percentage)}%
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </>
      )}
    </div>
  );
}
