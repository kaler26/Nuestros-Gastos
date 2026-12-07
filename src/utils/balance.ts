import type {
  Category,
  CategoryBreakdownItem,
  Expense,
  MonthlySummary,
  PairBalance,
  Settlement,
  TimelineItem,
} from '../types/domain';
import { getEndOfMonthDate, getMonthKeyFromDate } from './formatters';

/**
 * Calcula el reparto exacto en céntimos enteros para un gasto compartido.
 * Garantiza que payerShareCents + partnerShareCents === amountCents.
 */
export function computeSharedSplit(
  amountCents: number,
  splitPercentage = 50
): { payerShareCents: number; partnerShareCents: number } {
  const safeAmount = Math.max(0, Math.round(amountCents));
  const clampedPct = Math.min(100, Math.max(0, Math.round(splitPercentage)));
  const payerShareCents = Math.round((safeAmount * clampedPct) / 100);
  const partnerShareCents = safeAmount - payerShareCents;
  return { payerShareCents, partnerShareCents };
}

/**
 * Calcula el balance acumulado exacto entre dos usuarios a partir de todos los
 * gastos compartidos, pagos entre personas y liquidaciones.
 *
 * Convención:
 * - netCentsForA > 0 => B debe dinero a A
 * - netCentsForA < 0 => A debe dinero a B
 * - netCentsForA === 0 => En paz (0,00 €)
 */
export function calculatePairBalance(
  expenses: readonly Expense[],
  settlements: readonly Settlement[],
  uidA: string,
  uidB: string
): PairBalance {
  let netCentsForA = 0;
  let sharedTotalCents = 0;
  let paidByACents = 0;
  let paidByBCents = 0;
  let shareOfACents = 0;
  let shareOfBCents = 0;
  let transfersAToBCents = 0;
  let transfersBToACents = 0;
  let settlementsAToBCents = 0;
  let settlementsBToACents = 0;

  for (const expense of expenses) {
    if (expense.type === 'shared') {
      sharedTotalCents += expense.amount;
      const { payerShareCents, partnerShareCents } = computeSharedSplit(
        expense.amount,
        expense.splitPercentage
      );

      if (expense.paidBy === uidA) {
        paidByACents += expense.amount;
        shareOfACents += payerShareCents;
        shareOfBCents += partnerShareCents;
        netCentsForA += partnerShareCents;
      } else if (expense.paidBy === uidB) {
        paidByBCents += expense.amount;
        shareOfBCents += payerShareCents;
        shareOfACents += partnerShareCents;
        netCentsForA -= partnerShareCents;
      }
    } else if (expense.type === 'transfer') {
      // Pago directo entre personas: no suma a consumo ni categorías, pero ajusta el balance
      if (expense.paidBy === uidA && expense.receivedBy === uidB) {
        transfersAToBCents += expense.amount;
        netCentsForA += expense.amount;
      } else if (expense.paidBy === uidB && expense.receivedBy === uidA) {
        transfersBToACents += expense.amount;
        netCentsForA -= expense.amount;
      }
    }
  }

  for (const settlement of settlements) {
    if (settlement.fromUid === uidB && settlement.toUid === uidA) {
      settlementsBToACents += settlement.amount;
      netCentsForA -= settlement.amount;
    } else if (settlement.fromUid === uidA && settlement.toUid === uidB) {
      settlementsAToBCents += settlement.amount;
      netCentsForA += settlement.amount;
    }
  }

  let debtorUid: string | null = null;
  let creditorUid: string | null = null;
  const amountOwedCents = Math.abs(netCentsForA);

  if (netCentsForA > 0) {
    debtorUid = uidB;
    creditorUid = uidA;
  } else if (netCentsForA < 0) {
    debtorUid = uidA;
    creditorUid = uidB;
  }

  return {
    uidA,
    uidB,
    netCentsForA,
    debtorUid,
    creditorUid,
    amountOwedCents,
    sharedTotalCents,
    paidByACents,
    paidByBCents,
    shareOfACents,
    shareOfBCents,
    transfersAToBCents,
    transfersBToACents,
    settlementsAToBCents,
    settlementsBToACents,
  };
}

/**
 * Une gastos y liquidaciones en una lista cronológica ordenada de más reciente a más antiguo.
 */
export function buildUnifiedTimeline(
  expenses: readonly Expense[],
  settlements: readonly Settlement[]
): TimelineItem[] {
  const items: TimelineItem[] = [
    ...expenses.map((expense) => ({
      kind: 'expense' as const,
      id: `exp-${expense.id}`,
      date: expense.date,
      createdAt: expense.createdAt,
      expense,
    })),
    ...settlements.map((settlement) => ({
      kind: 'settlement' as const,
      id: `set-${settlement.id}`,
      date: settlement.date,
      createdAt: settlement.createdAt,
      settlement,
    })),
  ];

  return items.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt - a.createdAt;
  });
}

/**
 * Calcula el desglose por categorías de un conjunto de gastos compartidos.
 * Excluye explícitamente pagos entre personas ('transfer') y liquidaciones.
 */
export function buildCategoryBreakdown(
  expenses: readonly Expense[],
  categories: readonly Category[]
): CategoryBreakdownItem[] {
  const categoryMap = new Map<string, Category>();
  for (const cat of categories) {
    categoryMap.set(cat.id, cat);
  }

  const sharedExpenses = expenses.filter((e) => e.type === 'shared');
  const totalShared = sharedExpenses.reduce((acc, e) => acc + e.amount, 0);
  const totals = new Map<string, { totalCents: number; count: number }>();

  for (const exp of sharedExpenses) {
    const key = exp.categoryId ?? 'otros';
    const current = totals.get(key) ?? { totalCents: 0, count: 0 };
    current.totalCents += exp.amount;
    current.count += 1;
    totals.set(key, current);
  }

  const result: CategoryBreakdownItem[] = [];
  for (const [categoryId, stats] of totals.entries()) {
    const cat = categoryMap.get(categoryId);
    result.push({
      categoryId,
      name: cat?.name ?? 'Otros',
      icon: cat?.icon ?? 'circle-ellipsis',
      color: cat?.color ?? '#64748B',
      totalCents: stats.totalCents,
      percentage: totalShared > 0 ? (stats.totalCents / totalShared) * 100 : 0,
      count: stats.count,
    });
  }

  return result.sort((a, b) => b.totalCents - a.totalCents);
}

/**
 * Calcula el resumen completo de un mes específico (`YYYY-MM`):
 * - Consumo compartido del mes (excluye transferencias y liquidaciones)
 * - Desglose por categorías del mes
 * - Balance ACUMULADO desde el inicio hasta el cierre del mes seleccionado
 * - Movimientos cronológicos del mes
 */
export function calculateMonthlySummary(
  expenses: readonly Expense[],
  settlements: readonly Settlement[],
  categories: readonly Category[],
  monthKey: string,
  uidA: string,
  uidB: string
): MonthlySummary {
  const monthExpenses = expenses.filter(
    (e) => getMonthKeyFromDate(e.date) === monthKey
  );
  const monthSettlements = settlements.filter(
    (s) => getMonthKeyFromDate(s.date) === monthKey
  );

  // Balance solo del consumo mensual (para totales de gasto del mes)
  const monthSharedOnly = calculatePairBalance(
    monthExpenses.filter((e) => e.type === 'shared'),
    [],
    uidA,
    uidB
  );

  // Balance acumulado hasta el último día del mes seleccionado (no se reinicia cada mes)
  const endOfMonth = getEndOfMonthDate(monthKey);
  const expensesUpToMonth = expenses.filter((e) => e.date <= endOfMonth);
  const settlementsUpToMonth = settlements.filter((s) => s.date <= endOfMonth);
  const accumulatedBalance = calculatePairBalance(
    expensesUpToMonth,
    settlementsUpToMonth,
    uidA,
    uidB
  );

  return {
    monthKey,
    sharedTotalCents: monthSharedOnly.sharedTotalCents,
    paidByACents: monthSharedOnly.paidByACents,
    paidByBCents: monthSharedOnly.paidByBCents,
    shareOfACents: monthSharedOnly.shareOfACents,
    shareOfBCents: monthSharedOnly.shareOfBCents,
    categoryBreakdown: buildCategoryBreakdown(monthExpenses, categories),
    accumulatedBalance,
    items: buildUnifiedTimeline(monthExpenses, monthSettlements),
  };
}
