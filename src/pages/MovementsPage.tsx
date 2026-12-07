import { useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  Filter,
  Search,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { CategoryIcon } from '../components/CategoryIcon';
import { MovementCard } from '../components/MovementCard';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { deleteExpense, deleteSettlement } from '../services/firestoreService';
import type { Expense, Settlement } from '../types/domain';
import { calculateMonthlySummary } from '../utils/balance';
import {
  formatEuroCents,
  formatMonthLabelES,
  getCurrentMonthKey,
  shiftMonthKey,
} from '../utils/formatters';

interface MovementsPageProps {
  onEditExpense: (expense: Expense) => void;
}

type TypeFilter = 'all' | 'shared' | 'transfer' | 'settlement';

export function MovementsPage({ onEditExpense }: MovementsPageProps) {
  const {
    partnerPair,
    categories,
    expenses,
    settlements,
    loading,
    isOnline,
    getMemberByUid,
  } = useData();
  const { showToast } = useToast();

  const [monthKey, setMonthKey] = useState(getCurrentMonthKey);
  const [search, setSearch] = useState('');
  const [payerFilter, setPayerFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<TypeFilter>('all');
  const [showFilters, setShowFilters] = useState(false);

  const [memberA, memberB] = partnerPair;
  const currentMonthKey = getCurrentMonthKey();

  const monthlySummary = useMemo(
    () =>
      calculateMonthlySummary(
        expenses,
        settlements,
        categories,
        monthKey,
        memberA.uid,
        memberB.uid
      ),
    [expenses, settlements, categories, monthKey, memberA.uid, memberB.uid]
  );

  const filteredItems = useMemo(() => {
    const queryText = search.trim().toLowerCase();

    return monthlySummary.items.filter((item) => {
      if (item.kind === 'settlement') {
        if (typeFilter !== 'all' && typeFilter !== 'settlement') return false;
        if (categoryFilter !== 'all') return false;
        if (payerFilter !== 'all' && item.settlement.fromUid !== payerFilter) {
          return false;
        }
        if (queryText) {
          const text =
            `liquidación ${item.settlement.notes}`.toLowerCase();
          if (!text.includes(queryText)) return false;
        }
        return true;
      }

      const exp = item.expense;
      if (typeFilter === 'settlement') return false;
      if (typeFilter === 'shared' && exp.type !== 'shared') return false;
      if (typeFilter === 'transfer' && exp.type !== 'transfer') return false;

      if (payerFilter !== 'all' && exp.paidBy !== payerFilter) return false;
      if (categoryFilter !== 'all') {
        if (exp.type !== 'shared' || exp.categoryId !== categoryFilter) {
          return false;
        }
      }

      if (queryText) {
        const text = `${exp.description} ${exp.notes}`.toLowerCase();
        if (!text.includes(queryText)) return false;
      }

      return true;
    });
  }, [monthlySummary.items, search, payerFilter, categoryFilter, typeFilter]);

  const activeFiltersCount =
    (payerFilter !== 'all' ? 1 : 0) +
    (categoryFilter !== 'all' ? 1 : 0) +
    (typeFilter !== 'all' ? 1 : 0);

  const clearFilters = () => {
    setSearch('');
    setPayerFilter('all');
    setCategoryFilter('all');
    setTypeFilter('all');
  };

  const handleDeleteExpense = async (expense: Expense) => {
    try {
      await deleteExpense(expense.id);
      showToast('Movimiento eliminado.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al eliminar.',
        'error'
      );
    }
  };

  const handleDeleteSettlement = async (settlement: Settlement) => {
    try {
      await deleteSettlement(settlement.id);
      showToast('Liquidación eliminada.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al eliminar.',
        'error'
      );
    }
  };

  const acc = monthlySummary.accumulatedBalance;
  const accDebtor = acc.debtorUid ? getMemberByUid(acc.debtorUid) : null;
  const accCreditor = acc.creditorUid ? getMemberByUid(acc.creditorUid) : null;

  return (
    <div className="space-y-4">
      {/* Navegación mensual */}
      <section className="flex items-center justify-between rounded-3xl border border-slate-200/80 bg-white p-3 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <button
          type="button"
          onClick={() => setMonthKey((m) => shiftMonthKey(m, -1))}
          aria-label="Mes anterior"
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 transition hover:bg-slate-200 active:scale-95 dark:bg-slate-800 dark:text-slate-200"
        >
          <ChevronLeft className="h-5 w-5" />
        </button>

        <div className="text-center">
          <h2 className="text-base font-bold text-slate-900 dark:text-slate-100">
            {formatMonthLabelES(monthKey)}
          </h2>
          {monthKey !== currentMonthKey && (
            <button
              type="button"
              onClick={() => setMonthKey(currentMonthKey)}
              className="mt-0.5 text-[11px] font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
            >
              Ir al mes actual
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setMonthKey((m) => shiftMonthKey(m, 1))}
          aria-label="Mes siguiente"
          className="flex h-11 w-11 items-center justify-center rounded-2xl bg-slate-100 text-slate-700 transition hover:bg-slate-200 active:scale-95 dark:bg-slate-800 dark:text-slate-200"
        >
          <ChevronRight className="h-5 w-5" />
        </button>
      </section>

      {/* Resumen mensual y balance acumulado */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="grid grid-cols-3 gap-2 text-center">
          <div className="rounded-2xl bg-slate-50 p-2.5 dark:bg-slate-800/60">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Total común
            </div>
            <div className="tabular-nums mt-0.5 text-sm font-extrabold text-slate-900 dark:text-slate-50">
              {formatEuroCents(monthlySummary.sharedTotalCents)}
            </div>
          </div>

          <div className="rounded-2xl bg-emerald-50/70 p-2.5 dark:bg-emerald-950/30">
            <div className="flex items-center justify-center gap-1 text-[11px] text-emerald-800 dark:text-emerald-300">
              <Avatar
                name={memberA.displayName}
                photoURL={memberA.photoURL}
                size="xs"
                tone="emerald"
              />
              <span className="truncate">{memberA.displayName}</span>
            </div>
            <div className="tabular-nums mt-0.5 text-sm font-bold text-emerald-900 dark:text-emerald-200">
              {formatEuroCents(monthlySummary.paidByACents)}
            </div>
          </div>

          <div className="rounded-2xl bg-sky-50/70 p-2.5 dark:bg-sky-950/30">
            <div className="flex items-center justify-center gap-1 text-[11px] text-sky-800 dark:text-sky-300">
              <Avatar
                name={memberB.displayName}
                photoURL={memberB.photoURL}
                size="xs"
                tone="sky"
              />
              <span className="truncate">{memberB.displayName}</span>
            </div>
            <div className="tabular-nums mt-0.5 text-sm font-bold text-sky-900 dark:text-sky-200">
              {formatEuroCents(monthlySummary.paidByBCents)}
            </div>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between rounded-2xl border border-slate-100 bg-slate-50/70 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/40">
          <span className="text-slate-500 dark:text-slate-400">
            Balance acumulado hasta fin de mes:
          </span>
          {acc.amountOwedCents === 0 ? (
            <span className="font-bold text-emerald-700 dark:text-emerald-400">
              En paz (0,00 €)
            </span>
          ) : (
            <span className="tabular-nums font-bold text-slate-900 dark:text-slate-100">
              {accDebtor?.displayName} debe{' '}
              {formatEuroCents(acc.amountOwedCents)} a{' '}
              {accCreditor?.displayName}
            </span>
          )}
        </div>

        {/* Desglose por categorías del mes */}
        {monthlySummary.categoryBreakdown.length > 0 && (
          <div className="mt-4 space-y-2 border-t border-slate-100 pt-3 dark:border-slate-800">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Desglose por categorías
            </h3>
            <div className="space-y-2">
              {monthlySummary.categoryBreakdown.slice(0, 5).map((cat) => (
                <div key={cat.categoryId} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-medium text-slate-700 dark:text-slate-200">
                      <span
                        className="flex h-5 w-5 items-center justify-center rounded-lg"
                        style={{
                          backgroundColor: `${cat.color}20`,
                          color: cat.color,
                        }}
                      >
                        <CategoryIcon name={cat.icon} className="h-3 w-3" />
                      </span>
                      <span className="truncate">{cat.name}</span>
                    </span>
                    <span className="tabular-nums font-semibold text-slate-900 dark:text-slate-100">
                      {formatEuroCents(cat.totalCents)} (
                      {Math.round(cat.percentage)}%)
                    </span>
                  </div>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                    <div
                      className="h-full rounded-full transition-all"
                      style={{
                        width: `${Math.min(100, cat.percentage)}%`,
                        backgroundColor: cat.color,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Buscador y filtros */}
      <section className="space-y-2.5">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="search"
              placeholder="Buscar por descripción o nota..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-900 outline-none focus:border-emerald-500 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>

          <button
            type="button"
            onClick={() => setShowFilters((v) => !v)}
            className={`relative flex items-center gap-1.5 rounded-2xl border px-3.5 py-2.5 text-xs font-semibold transition ${
              showFilters || activeFiltersCount > 0
                ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-500 dark:bg-emerald-950/40 dark:text-emerald-200'
                : 'border-slate-200 bg-white text-slate-700 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
            }`}
          >
            <SlidersHorizontal className="h-4 w-4" />
            <span>Filtros</span>
            {activeFiltersCount > 0 && (
              <span className="flex h-4 w-4 items-center justify-center rounded-full bg-emerald-600 text-[10px] font-bold text-white">
                {activeFiltersCount}
              </span>
            )}
          </button>
        </div>

        {showFilters && (
          <div className="space-y-3 rounded-3xl border border-slate-200/80 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-slate-900">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div>
                <label
                  htmlFor="filter-payer"
                  className="mb-1 block text-[11px] font-semibold uppercase text-slate-500"
                >
                  Pagado por
                </label>
                <select
                  id="filter-payer"
                  value={payerFilter}
                  onChange={(e) => setPayerFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="all">Ambos</option>
                  <option value={memberA.uid}>{memberA.displayName}</option>
                  <option value={memberB.uid}>{memberB.displayName}</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-category"
                  className="mb-1 block text-[11px] font-semibold uppercase text-slate-500"
                >
                  Categoría
                </label>
                <select
                  id="filter-category"
                  value={categoryFilter}
                  onChange={(e) => setCategoryFilter(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="all">Todas</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="filter-type"
                  className="mb-1 block text-[11px] font-semibold uppercase text-slate-500"
                >
                  Tipo de movimiento
                </label>
                <select
                  id="filter-type"
                  value={typeFilter}
                  onChange={(e) => setTypeFilter(e.target.value as TypeFilter)}
                  className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-800"
                >
                  <option value="all">Todos</option>
                  <option value="shared">Gastos compartidos</option>
                  <option value="transfer">Pagos entre personas</option>
                  <option value="settlement">Liquidaciones</option>
                </select>
              </div>
            </div>

            {activeFiltersCount > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={clearFilters}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-rose-600 hover:underline dark:text-rose-400"
                >
                  <X className="h-3.5 w-3.5" />
                  Limpiar filtros
                </button>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Lista cronológica */}
      <section className="space-y-2.5">
        {loading ? (
          <div className="h-32 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
        ) : filteredItems.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-700 dark:bg-slate-900/50">
            <Filter className="mx-auto mb-2 h-8 w-8 text-slate-400" />
            <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
              No hay movimientos en {formatMonthLabelES(monthKey)}
            </p>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              {activeFiltersCount > 0 || search
                ? 'Prueba a limpiar los filtros o cambiar el texto de búsqueda.'
                : 'Cambia de mes con las flechas o registra un nuevo movimiento.'}
            </p>
          </div>
        ) : (
          filteredItems.map((item) => (
            <MovementCard
              key={item.id}
              item={item}
              disabled={!isOnline}
              onEditExpense={onEditExpense}
              onDeleteExpense={(exp) => void handleDeleteExpense(exp)}
              onDeleteSettlement={(set) => void handleDeleteSettlement(set)}
            />
          ))
        )}
      </section>
    </div>
  );
}
