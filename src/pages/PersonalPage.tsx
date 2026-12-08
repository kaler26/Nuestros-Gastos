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
  ArrowDownLeft,
  ArrowUpRight,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Lock,
  Pencil,
  Plus,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { getPersonalCategoryMeta } from '../constants/personalCategories';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { deletePersonalMovement } from '../services/firestoreService';
import type { PersonalMovement, StatsPeriod } from '../types/domain';
import {
  formatDateES,
  formatEuroCents,
  formatMonthLabelES,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../utils/formatters';
import {
  calculatePersonalOverview,
  type PersonalFeedItem,
} from '../utils/personal';

interface PersonalPageProps {
  onAddPersonal: () => void;
  onEditPersonal: (movement: PersonalMovement) => void;
}

type FeedFilter = 'all' | 'income' | 'fixed' | 'variable' | 'shared_only';

const PERIOD_OPTIONS: { value: StatsPeriod; label: string }[] = [
  { value: '1m', label: 'Mensual' },
  { value: '3m', label: '3 meses' },
  { value: '6m', label: '6 meses' },
  { value: '1y', label: '1 año' },
  { value: 'all', label: 'Histórico' },
];

export function PersonalPage({
  onAddPersonal,
  onEditPersonal,
}: PersonalPageProps) {
  const { user } = useAuth();
  const {
    personalMovements,
    expenses,
    categories,
    loading,
    isOnline,
    getCategoryById,
  } = useData();
  const { showToast } = useToast();

  const [period, setPeriod] = useState<StatsPeriod>('1m');
  const [monthKey, setMonthKey] = useState(getCurrentMonthKey);
  const [feedFilter, setFeedFilter] = useState<FeedFilter>('all');
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);

  const currentMonthKey = getCurrentMonthKey();
  const referenceMonth = period === '1m' ? monthKey : currentMonthKey;

  const overview = useMemo(
    () =>
      calculatePersonalOverview(
        personalMovements,
        expenses,
        categories,
        user?.uid ?? '',
        period,
        referenceMonth
      ),
    [
      personalMovements,
      expenses,
      categories,
      user?.uid,
      period,
      referenceMonth,
    ]
  );

  const filteredFeed = useMemo(() => {
    return overview.feed.filter((item) => {
      if (feedFilter === 'all') return true;
      if (feedFilter === 'income') {
        return item.source === 'personal' && item.movement.kind === 'income';
      }
      if (feedFilter === 'shared_only') {
        return item.source === 'shared_share';
      }
      if (feedFilter === 'fixed') {
        if (item.source === 'shared_share') return item.costType === 'fixed';
        return (
          item.movement.kind === 'expense' && item.movement.costType === 'fixed'
        );
      }
      if (feedFilter === 'variable') {
        if (item.source === 'shared_share') return item.costType === 'variable';
        return (
          item.movement.kind === 'expense' &&
          item.movement.costType === 'variable'
        );
      }
      return true;
    });
  }, [overview.feed, feedFilter]);

  const barData = useMemo(
    () =>
      overview.monthlySeries.map((pt) => ({
        name: pt.label,
        ingresos: Number((pt.incomeCents / 100).toFixed(2)),
        gastos: Number((pt.totalExpensesCents / 100).toFixed(2)),
        fijos: Number((pt.fixedCents / 100).toFixed(2)),
        variables: Number((pt.variableCents / 100).toFixed(2)),
      })),
    [overview.monthlySeries]
  );

  const pieData = useMemo(
    () =>
      overview.categoryDistribution.map((c) => ({
        name: c.name,
        value: Number((c.totalCents / 100).toFixed(2)),
        color: c.color,
      })),
    [overview.categoryDistribution]
  );

  const handleDelete = async (movement: PersonalMovement) => {
    try {
      await deletePersonalMovement(movement.id);
      setConfirmDeleteId(null);
      showToast('Movimiento personal eliminado.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No se pudo eliminar.',
        'error'
      );
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-40 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/70" />
        <div className="h-56 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/70" />
      </div>
    );
  }

  const { summary } = overview;
  const isPositiveNet = summary.netBalanceCents >= 0;

  return (
    <div className="space-y-5">
      {/* Aviso de privacidad */}
      <div className="flex items-center gap-2.5 rounded-2xl border border-violet-200/80 bg-violet-50/70 px-3.5 py-2.5 text-xs text-violet-950 dark:border-violet-900/60 dark:bg-violet-950/35 dark:text-violet-200">
        <Lock className="h-4 w-4 shrink-0 text-violet-600 dark:text-violet-300" />
        <span>
          <strong>Espacio privado:</strong> solo tú ves tus ingresos y gastos
          personales. Tu pareja no tiene acceso a esta pestaña.
        </span>
      </div>

      {/* Selector de periodo */}
      <section className="flex gap-1.5 overflow-x-auto rounded-2xl border border-slate-200/80 bg-white p-1.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        {PERIOD_OPTIONS.map((opt) => (
          <button
            key={opt.value}
            type="button"
            onClick={() => setPeriod(opt.value)}
            className={`flex-1 whitespace-nowrap rounded-xl px-3 py-2 text-xs font-semibold transition ${
              period === opt.value
                ? 'bg-violet-500 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
            }`}
          >
            {opt.label}
          </button>
        ))}
      </section>

      {/* Navegación mensual cuando está en vista Mensual */}
      {period === '1m' && (
        <section className="flex items-center justify-between rounded-3xl border border-slate-200/80 bg-white p-2.5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
          <button
            type="button"
            onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
            aria-label="Mes anterior"
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
          >
            <ChevronLeft className="h-5 w-5" />
          </button>
          <div className="text-center">
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              {formatMonthLabelES(monthKey)}
            </h2>
            {monthKey !== currentMonthKey && (
              <button
                type="button"
                onClick={() => setMonthKey(currentMonthKey)}
                className="text-[11px] font-semibold text-violet-600 hover:underline dark:text-violet-300"
              >
                Ir al mes actual
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
            aria-label="Mes siguiente"
            className="flex h-10 w-10 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-200"
          >
            <ChevronRight className="h-5 w-5" />
          </button>
        </section>
      )}

      {/* Tarjeta resumen personal */}
      <section
        aria-label="Balance personal"
        className={`rounded-3xl p-5 text-white shadow-lg transition-all ${
          isPositiveNet
            ? 'bg-gradient-to-br from-violet-400 via-violet-500 to-purple-500 shadow-violet-500/25'
            : 'bg-gradient-to-br from-rose-500 to-rose-600 shadow-rose-600/20'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider">
              <Wallet className="h-3.5 w-3.5" />
              Balance personal neto
            </span>
            <div className="tabular-nums mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
              {formatEuroCents(summary.netBalanceCents, { showSign: true })}
            </div>
            <p className="mt-1 text-xs text-white/85">
              {summary.savingsRatePct !== null
                ? `Ahorro del ${Math.round(summary.savingsRatePct)}% sobre tus ingresos`
                : 'Añade tus ingresos para calcular tu tasa de ahorro'}
            </p>
          </div>

          <button
            type="button"
            disabled={!isOnline}
            onClick={onAddPersonal}
            className="flex shrink-0 items-center gap-1.5 rounded-2xl bg-white px-3.5 py-2.5 text-xs font-bold text-slate-900 shadow-sm transition hover:bg-slate-50 active:scale-95 disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            Añadir
          </button>
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2">
          <div className="rounded-2xl bg-white/15 p-2.5 backdrop-blur-xs">
            <div className="text-[10px] font-medium uppercase text-white/80">
              Ingresos
            </div>
            <div className="tabular-nums mt-0.5 text-sm font-bold">
              {formatEuroCents(summary.incomeCents)}
            </div>
          </div>
          <div className="rounded-2xl bg-white/15 p-2.5 backdrop-blur-xs">
            <div className="text-[10px] font-medium uppercase text-white/80">
              Gastos propios
            </div>
            <div className="tabular-nums mt-0.5 text-sm font-bold">
              {formatEuroCents(summary.totalOwnExpensesCents)}
            </div>
          </div>
          <div className="rounded-2xl bg-white/15 p-2.5 backdrop-blur-xs">
            <div className="text-[10px] font-medium uppercase text-white/80">
              Tu parte comp.
            </div>
            <div className="tabular-nums mt-0.5 text-sm font-bold">
              {formatEuroCents(summary.totalSharedExpensesCents)}
            </div>
          </div>
        </div>
      </section>

      {/* Tabla resumen: Ingresos, Gastos fijos y Gastos variables */}
      <section
        aria-label="Tabla resumen financiero personal"
        className="overflow-hidden rounded-3xl border border-slate-200/80 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900"
      >
        <div className="border-b border-slate-100 px-4 py-3.5 dark:border-slate-800">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Resumen: Ingresos, Fijos y Variables
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Suma tus movimientos propios y tu parte proporcional de los gastos
            compartidos
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/80 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <th className="px-4 py-2.5">Concepto</th>
                <th className="px-3 py-2.5 text-right">Propio</th>
                <th className="px-3 py-2.5 text-right">Compartido</th>
                <th className="px-4 py-2.5 text-right">Total</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              <tr>
                <td className="px-4 py-3 font-semibold text-emerald-700 dark:text-emerald-400">
                  Ingresos
                </td>
                <td className="tabular-nums px-3 py-3 text-right text-slate-700 dark:text-slate-300">
                  {formatEuroCents(summary.incomeCents)}
                </td>
                <td className="tabular-nums px-3 py-3 text-right text-slate-400">
                  —
                </td>
                <td className="tabular-nums px-4 py-3 text-right font-bold text-emerald-700 dark:text-emerald-400">
                  {formatEuroCents(summary.incomeCents)}
                </td>
              </tr>

              <tr>
                <td className="px-4 py-3 font-semibold text-violet-700 dark:text-violet-300">
                  Gastos fijos
                </td>
                <td className="tabular-nums px-3 py-3 text-right text-slate-700 dark:text-slate-300">
                  {formatEuroCents(summary.fixedOwnCents)}
                </td>
                <td className="tabular-nums px-3 py-3 text-right text-slate-700 dark:text-slate-300">
                  {formatEuroCents(summary.fixedSharedCents)}
                </td>
                <td className="tabular-nums px-4 py-3 text-right font-bold text-slate-900 dark:text-slate-100">
                  {formatEuroCents(summary.fixedTotalCents)}
                </td>
              </tr>

              <tr>
                <td className="px-4 py-3 font-semibold text-sky-700 dark:text-sky-300">
                  Gastos variables
                </td>
                <td className="tabular-nums px-3 py-3 text-right text-slate-700 dark:text-slate-300">
                  {formatEuroCents(summary.variableOwnCents)}
                </td>
                <td className="tabular-nums px-3 py-3 text-right text-slate-700 dark:text-slate-300">
                  {formatEuroCents(summary.variableSharedCents)}
                </td>
                <td className="tabular-nums px-4 py-3 text-right font-bold text-slate-900 dark:text-slate-100">
                  {formatEuroCents(summary.variableTotalCents)}
                </td>
              </tr>

              <tr className="bg-slate-50/70 dark:bg-slate-800/40">
                <td className="px-4 py-3 font-bold text-slate-800 dark:text-slate-200">
                  Total gastos
                </td>
                <td className="tabular-nums px-3 py-3 text-right font-semibold text-slate-700 dark:text-slate-300">
                  {formatEuroCents(summary.totalOwnExpensesCents)}
                </td>
                <td className="tabular-nums px-3 py-3 text-right font-semibold text-slate-700 dark:text-slate-300">
                  {formatEuroCents(summary.totalSharedExpensesCents)}
                </td>
                <td className="tabular-nums px-4 py-3 text-right font-extrabold text-slate-900 dark:text-slate-50">
                  {formatEuroCents(summary.totalExpensesCents)}
                </td>
              </tr>

              <tr className="bg-violet-50/60 dark:bg-violet-950/30">
                <td
                  colSpan={3}
                  className="px-4 py-3 font-bold text-violet-950 dark:text-violet-200"
                >
                  Resultado neto (Ingresos − Gastos)
                </td>
                <td
                  className={`tabular-nums px-4 py-3 text-right text-sm font-extrabold ${
                    summary.netBalanceCents >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-rose-600 dark:text-rose-400'
                  }`}
                >
                  {formatEuroCents(summary.netBalanceCents, { showSign: true })}
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <p className="border-t border-slate-100 px-4 py-2.5 text-[11px] text-slate-400 dark:border-slate-800">
          De los gastos compartidos se clasifican como <strong>fijos</strong>{' '}
          alquiler/hipoteca, luz/agua/gas, internet/teléfono y suscripciones; el
          resto como <strong>variables</strong>.
        </p>
      </section>

      {/* Estadísticas y gráficos */}
      {(summary.incomeCents > 0 || summary.totalExpensesCents > 0) && (
        <>
          <section className="grid grid-cols-2 gap-3">
            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Media ingresos / mes
              </div>
              <div className="tabular-nums mt-1 text-lg font-extrabold text-emerald-700 dark:text-emerald-400">
                {formatEuroCents(overview.averageMonthlyIncomeCents)}
              </div>
            </div>
            <div className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Media gastos / mes
              </div>
              <div className="tabular-nums mt-1 text-lg font-extrabold text-violet-600 dark:text-violet-300">
                {formatEuroCents(overview.averageMonthlyExpensesCents)}
              </div>
            </div>
          </section>

          {/* Gráfico 1: Ingresos vs Gastos totales */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              Ingresos vs Gastos personales
            </h3>
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
              Incluye tu parte proporcional de los gastos compartidos (€)
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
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
                    dataKey="ingresos"
                    name="Ingresos"
                    fill="#10B981"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="gastos"
                    name="Gastos"
                    fill="#A78BFA"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Gráfico 2: Fijos vs Variables */}
          <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-slate-100">
              Gastos Fijos vs Variables
            </h3>
            <p className="mb-4 text-xs text-slate-500 dark:text-slate-400">
              Comparativa mensual de tus gastos fijos y variables (€)
            </p>
            <div className="h-52 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={barData}>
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
                    dataKey="fijos"
                    name="Gastos fijos"
                    fill="#8B5CF6"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="variables"
                    name="Gastos variables"
                    fill="#38BDF8"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          {/* Gráfico 3: Distribución por categorías */}
          {overview.categoryDistribution.length > 0 && (
            <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
              <h3 className="mb-1 text-sm font-bold text-slate-900 dark:text-slate-100">
                Distribución de tus gastos por categoría
              </h3>
              {overview.topCategory && (
                <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
                  Mayor peso: <strong>{overview.topCategory.name}</strong> (
                  {formatEuroCents(overview.topCategory.totalCents)})
                </p>
              )}

              <div className="h-52 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={pieData}
                      dataKey="value"
                      nameKey="name"
                      innerRadius={48}
                      outerRadius={78}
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

              <div className="mt-2 space-y-2">
                {overview.categoryDistribution.map((cat) => (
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
                      <span className="truncate font-semibold text-slate-800 dark:text-slate-200">
                        {cat.name}
                      </span>
                    </div>
                    <div className="tabular-nums text-right">
                      <span className="font-bold text-slate-900 dark:text-slate-100">
                        {formatEuroCents(cat.totalCents)}
                      </span>{' '}
                      <span className="text-[11px] text-slate-400">
                        ({Math.round(cat.percentage)}%)
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      )}

      {/* Movimientos del periodo */}
      <section className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Movimientos incluidos ({filteredFeed.length})
          </h3>
        </div>

        <div className="flex gap-1.5 overflow-x-auto pb-1">
          {(
            [
              ['all', 'Todos'],
              ['income', 'Ingresos'],
              ['fixed', 'Fijos'],
              ['variable', 'Variables'],
              ['shared_only', 'Parte compartida'],
            ] as [FeedFilter, string][]
          ).map(([val, label]) => (
            <button
              key={val}
              type="button"
              onClick={() => setFeedFilter(val)}
              className={`whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold transition ${
                feedFilter === val
                  ? 'bg-violet-500 text-white'
                  : 'border border-slate-200 bg-white text-slate-600 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filteredFeed.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-700 dark:bg-slate-900/50">
            <Wallet className="mx-auto mb-2 h-8 w-8 text-slate-400" />
            <p className="text-sm font-bold text-slate-800 dark:text-slate-200">
              Sin movimientos personales en este filtro
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Pulsa «Añadir» para registrar tu nómina o tus gastos propios
              privados.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredFeed.map((item) => (
              <PersonalItemRow
                key={item.id}
                item={item}
                expanded={expandedId === item.id}
                confirmingDelete={confirmDeleteId === item.id}
                isOnline={isOnline}
                getSharedCategory={getCategoryById}
                onToggle={() =>
                  setExpandedId((curr) => (curr === item.id ? null : item.id))
                }
                onEdit={onEditPersonal}
                onAskDelete={() => setConfirmDeleteId(item.id)}
                onCancelDelete={() => setConfirmDeleteId(null)}
                onConfirmDelete={(mov) => void handleDelete(mov)}
              />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

interface PersonalItemRowProps {
  item: PersonalFeedItem;
  expanded: boolean;
  confirmingDelete: boolean;
  isOnline: boolean;
  getSharedCategory: (id: string | null) => { name: string; icon: string; color: string } | undefined;
  onToggle: () => void;
  onEdit: (mov: PersonalMovement) => void;
  onAskDelete: () => void;
  onCancelDelete: () => void;
  onConfirmDelete: (mov: PersonalMovement) => void;
}

function PersonalItemRow({
  item,
  expanded,
  confirmingDelete,
  isOnline,
  getSharedCategory,
  onToggle,
  onEdit,
  onAskDelete,
  onCancelDelete,
  onConfirmDelete,
}: PersonalItemRowProps) {
  if (item.source === 'shared_share') {
    const cat = getSharedCategory(item.expense.categoryId);
    return (
      <article className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white/85 shadow-xs dark:border-slate-800 dark:bg-slate-900/75">
        <button
          type="button"
          onClick={onToggle}
          className="flex w-full items-center gap-3.5 p-3.5 text-left"
        >
          <div
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: `${cat?.color ?? '#64748B'}1A`,
              color: cat?.color ?? '#64748B',
            }}
          >
            <CategoryIcon
              name={cat?.icon ?? 'circle-ellipsis'}
              className="h-5 w-5"
            />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                {item.expense.description}
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-700 dark:text-violet-300">
                <Users className="h-2.5 w-2.5" />
                {item.userSharePercentage}%
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
              <span>
                Compartido · {item.costType === 'fixed' ? 'Fijo' : 'Variable'}
              </span>
              <span>·</span>
              <span>{formatDateES(item.date)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <div className="text-right">
              <div className="tabular-nums text-sm font-bold text-slate-900 dark:text-slate-100">
                -{formatEuroCents(item.userShareCents)}
              </div>
              <div className="text-[10px] text-slate-400">
                de {formatEuroCents(item.expense.amount)}
              </div>
            </div>
            {expanded ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </div>
        </button>

        {expanded && (
          <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-2.5 text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-400">
            Parte proporcional automática ({item.userSharePercentage}% de{' '}
            {formatEuroCents(item.expense.amount)}) procedente de vuestros
            gastos compartidos ({cat?.name ?? 'Otros'}). Para modificarlo,
            edítalo en la pestaña Movimientos.
          </div>
        )}
      </article>
    );
  }

  const mov = item.movement;
  const meta = getPersonalCategoryMeta(mov.categoryId);
  const isIncome = mov.kind === 'income';

  return (
    <article
      className={`overflow-hidden rounded-2xl border shadow-xs ${
        isIncome
          ? 'border-emerald-200/80 bg-emerald-50/40 dark:border-emerald-900/50 dark:bg-emerald-950/20'
          : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900/90'
      }`}
    >
      <button
        type="button"
        onClick={onToggle}
        className="flex w-full items-center gap-3.5 p-3.5 text-left"
      >
        <div
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl"
          style={{
            backgroundColor: `${meta?.color ?? '#8B5CF6'}1F`,
            color: meta?.color ?? '#8B5CF6',
          }}
        >
          {isIncome ? (
            <ArrowDownLeft className="h-5 w-5" />
          ) : (
            <CategoryIcon
              name={meta?.icon ?? 'circle-ellipsis'}
              className="h-5 w-5"
            />
          )}
        </div>

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {mov.description}
            </span>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase ${
                isIncome
                  ? 'bg-emerald-600/15 text-emerald-800 dark:text-emerald-300'
                  : mov.costType === 'fixed'
                    ? 'bg-violet-500/15 text-violet-700 dark:text-violet-300'
                    : 'bg-sky-500/15 text-sky-700 dark:text-sky-300'
              }`}
            >
              {isIncome
                ? 'Ingreso'
                : mov.costType === 'fixed'
                  ? 'Fijo'
                  : 'Variable'}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-2 text-xs text-slate-500 dark:text-slate-400">
            <span>{meta?.name ?? 'Personal'}</span>
            <span>·</span>
            <span>{formatDateES(mov.date)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span
            className={`tabular-nums text-sm font-bold ${
              isIncome
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-slate-900 dark:text-slate-100'
            }`}
          >
            {isIncome ? '+' : '-'}
            {formatEuroCents(mov.amount)}
          </span>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
          <div className="flex items-center gap-1.5 text-[11px] text-violet-600 dark:text-violet-300">
            <ArrowUpRight className="h-3.5 w-3.5" />
            <span>Registro privado · Solo visible para ti</span>
          </div>

          {mov.notes && (
            <p className="mt-2 rounded-xl bg-white px-3 py-2 text-slate-700 shadow-2xs dark:bg-slate-900 dark:text-slate-300">
              {mov.notes}
            </p>
          )}

          <div className="mt-3 flex justify-end gap-2">
            {!confirmingDelete ? (
              <>
                <button
                  type="button"
                  disabled={!isOnline}
                  onClick={() => onEdit(mov)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Editar
                </button>
                <button
                  type="button"
                  disabled={!isOnline}
                  onClick={onAskDelete}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Eliminar
                </button>
              </>
            ) : (
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                  ¿Eliminar registro?
                </span>
                <button
                  type="button"
                  onClick={onCancelDelete}
                  className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                >
                  Cancelar
                </button>
                <button
                  type="button"
                  disabled={!isOnline}
                  onClick={() => onConfirmDelete(mov)}
                  className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Confirmar
                </button>
              </div>
            )}
          </div>
        </div>
      )}
    </article>
  );
}
