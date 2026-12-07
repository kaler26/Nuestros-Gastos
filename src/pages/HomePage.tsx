import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  HandCoins,
  Plus,
  Receipt,
  Sparkles,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { MovementCard } from '../components/MovementCard';
import { SettlementModal } from '../components/SettlementModal';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { deleteExpense, deleteSettlement } from '../services/firestoreService';
import type { Expense, Settlement } from '../types/domain';
import {
  buildUnifiedTimeline,
  calculateMonthlySummary,
  calculatePairBalance,
} from '../utils/balance';
import {
  formatEuroCents,
  formatMonthLabelES,
  getCurrentMonthKey,
} from '../utils/formatters';

interface HomePageProps {
  onAddExpense: () => void;
  onEditExpense: (expense: Expense) => void;
}

export function HomePage({ onAddExpense, onEditExpense }: HomePageProps) {
  const { user } = useAuth();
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

  const [settlementOpen, setSettlementOpen] = useState(false);

  const [memberA, memberB] = partnerPair;
  const currentMonthKey = getCurrentMonthKey();

  const overallBalance = useMemo(
    () => calculatePairBalance(expenses, settlements, memberA.uid, memberB.uid),
    [expenses, settlements, memberA.uid, memberB.uid]
  );

  const currentMonthSummary = useMemo(
    () =>
      calculateMonthlySummary(
        expenses,
        settlements,
        categories,
        currentMonthKey,
        memberA.uid,
        memberB.uid
      ),
    [expenses, settlements, categories, currentMonthKey, memberA.uid, memberB.uid]
  );

  const recentItems = useMemo(
    () => buildUnifiedTimeline(expenses, settlements).slice(0, 6),
    [expenses, settlements]
  );

  const handleDeleteExpense = async (expense: Expense) => {
    try {
      await deleteExpense(expense.id);
      showToast('Movimiento eliminado.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No se pudo eliminar.',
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
        err instanceof Error ? err.message : 'No se pudo eliminar.',
        'error'
      );
    }
  };

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-44 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/70" />
        <div className="h-36 animate-pulse rounded-3xl bg-slate-200/70 dark:bg-slate-800/70" />
        <div className="h-24 animate-pulse rounded-2xl bg-slate-200/70 dark:bg-slate-800/70" />
      </div>
    );
  }

  const debtor = overallBalance.debtorUid
    ? getMemberByUid(overallBalance.debtorUid)
    : null;
  const creditor = overallBalance.creditorUid
    ? getMemberByUid(overallBalance.creditorUid)
    : null;
  const isUserDebtor = debtor?.uid === user?.uid;
  const isSettled = overallBalance.amountOwedCents === 0;

  const paidAPercent =
    currentMonthSummary.sharedTotalCents > 0
      ? Math.round(
          (currentMonthSummary.paidByACents /
            currentMonthSummary.sharedTotalCents) *
            100
        )
      : 50;

  return (
    <div className="space-y-5">
      {/* Tarjeta destacada: Balance acumulado de la pareja */}
      <section
        aria-label="Balance de pareja"
        className={`relative overflow-hidden rounded-3xl p-5 text-white shadow-lg transition-all ${
          isSettled
            ? 'bg-gradient-to-br from-emerald-600 to-emerald-800 shadow-emerald-700/20'
            : isUserDebtor
              ? 'bg-gradient-to-br from-rose-600 to-rose-700 shadow-rose-700/20'
              : 'bg-gradient-to-br from-emerald-600 via-emerald-700 to-teal-800 shadow-emerald-700/25'
        }`}
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider backdrop-blur-xs">
              <Sparkles className="h-3.5 w-3.5" />
              Balance acumulado
            </span>

            {isSettled ? (
              <div className="mt-3">
                <div className="flex items-center gap-2 text-2xl font-extrabold tracking-tight">
                  <CheckCircle2 className="h-7 w-7" />
                  <span>¡Estáis en paz!</span>
                </div>
                <p className="mt-1 text-sm text-white/85">
                  No hay deudas pendientes entre vosotros (0,00 €).
                </p>
              </div>
            ) : (
              <div className="mt-3">
                <p className="text-sm font-medium text-white/90">
                  <strong>{debtor?.displayName}</strong> debe a{' '}
                  <strong>{creditor?.displayName}</strong>
                </p>
                <div className="tabular-nums mt-1 text-3xl font-extrabold tracking-tight sm:text-4xl">
                  {formatEuroCents(overallBalance.amountOwedCents)}
                </div>
              </div>
            )}
          </div>

          <div className="flex -space-x-2">
            <Avatar
              name={memberA.displayName}
              photoURL={memberA.photoURL}
              size="md"
              tone="emerald"
            />
            <Avatar
              name={memberB.displayName}
              photoURL={memberB.photoURL}
              size="md"
              tone="sky"
            />
          </div>
        </div>

        <div className="mt-5 flex flex-wrap gap-2.5">
          <button
            type="button"
            disabled={!isOnline}
            onClick={onAddExpense}
            className="flex flex-1 items-center justify-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-bold text-slate-900 shadow-sm transition hover:bg-slate-50 active:scale-[0.98] disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            Añadir gasto
          </button>

          {!isSettled && (
            <button
              type="button"
              disabled={!isOnline}
              onClick={() => setSettlementOpen(true)}
              className="flex items-center justify-center gap-2 rounded-2xl bg-white/20 px-4 py-3 text-sm font-semibold text-white backdrop-blur-xs transition hover:bg-white/30 active:scale-[0.98] disabled:opacity-60"
            >
              <HandCoins className="h-4 w-4" />
              Liquidar
            </button>
          )}
        </div>
      </section>

      {/* Resumen del mes actual */}
      <section
        aria-label="Resumen del mes actual"
        className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90"
      >
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Resumen de {formatMonthLabelES(currentMonthKey)}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Gastos comunes compartidos este mes
            </p>
          </div>
          <div className="tabular-nums text-right">
            <div className="text-lg font-extrabold text-slate-900 dark:text-slate-50">
              {formatEuroCents(currentMonthSummary.sharedTotalCents)}
            </div>
            <div className="text-[11px] text-slate-400">Total común</div>
          </div>
        </div>

        {/* Barra visual de aportación */}
        <div className="mt-4 h-2.5 w-full overflow-hidden rounded-full bg-sky-100 dark:bg-sky-950">
          <div
            className="h-full rounded-full bg-emerald-600 transition-all duration-500"
            style={{ width: `${paidAPercent}%` }}
          />
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          {[
            {
              member: memberA,
              paid: currentMonthSummary.paidByACents,
              share: currentMonthSummary.shareOfACents,
              tone: 'emerald' as const,
            },
            {
              member: memberB,
              paid: currentMonthSummary.paidByBCents,
              share: currentMonthSummary.shareOfBCents,
              tone: 'sky' as const,
            },
          ].map(({ member, paid, share, tone }) => (
            <div
              key={member.uid}
              className="rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60"
            >
              <div className="flex items-center gap-2">
                <Avatar
                  name={member.displayName}
                  photoURL={member.photoURL}
                  size="xs"
                  tone={tone}
                />
                <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {member.displayName}
                </span>
              </div>
              <div className="mt-2">
                <div className="tabular-nums text-sm font-bold text-slate-900 dark:text-slate-100">
                  {formatEuroCents(paid)}
                </div>
                <div className="text-[11px] text-slate-500 dark:text-slate-400">
                  Le corresponde: {formatEuroCents(share)}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Actividad reciente */}
      <section aria-label="Actividad reciente" className="space-y-3">
        <div className="flex items-center justify-between px-1">
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Actividad reciente
          </h2>
          <Link
            to="/movimientos"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
          >
            Ver todo
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        {recentItems.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white/70 p-8 text-center dark:border-slate-700 dark:bg-slate-900/50">
            <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-400">
              <Receipt className="h-6 w-6" />
            </div>
            <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Todavía no hay movimientos
            </h3>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Registra vuestro primer gasto compartido y empezad a llevar las
              cuentas al día.
            </p>
            <button
              type="button"
              disabled={!isOnline}
              onClick={onAddExpense}
              className="mt-4 inline-flex items-center gap-1.5 rounded-2xl bg-emerald-600 px-4 py-2.5 text-xs font-semibold text-white hover:bg-emerald-700"
            >
              <Plus className="h-4 w-4" />
              Registrar primer gasto
            </button>
          </div>
        ) : (
          <div className="space-y-2.5">
            {recentItems.map((item) => (
              <MovementCard
                key={item.id}
                item={item}
                disabled={!isOnline}
                onEditExpense={onEditExpense}
                onDeleteExpense={(exp) => void handleDeleteExpense(exp)}
                onDeleteSettlement={(set) => void handleDeleteSettlement(set)}
              />
            ))}
          </div>
        )}
      </section>

      <SettlementModal
        open={settlementOpen}
        balance={overallBalance}
        onClose={() => setSettlementOpen(false)}
      />
    </div>
  );
}
