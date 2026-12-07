import type {
  Category,
  CategoryBreakdownItem,
  Expense,
  StatsPeriod,
} from '../types/domain';
import { buildCategoryBreakdown } from './balance';
import {
  formatMonthShortES,
  getCurrentMonthKey,
  getMonthKeyFromDate,
  shiftMonthKey,
} from './formatters';

export interface MonthlyChartPoint {
  monthKey: string;
  label: string;
  totalCents: number;
  paidByACents: number;
  paidByBCents: number;
  count: number;
}

export interface PeriodStats {
  period: StatsPeriod;
  totalSpentCents: number;
  expenseCount: number;
  averageMonthlyCents: number;
  paidByACents: number;
  paidByBCents: number;
  monthlySeries: MonthlyChartPoint[];
  categoryDistribution: CategoryBreakdownItem[];
  topCategory: CategoryBreakdownItem | null;
  currentMonthCents: number;
  previousMonthCents: number;
  monthComparisonDeltaCents: number;
  monthComparisonPct: number | null;
}

export function getPeriodStartMonthKey(
  period: StatsPeriod,
  referenceMonthKey: string = getCurrentMonthKey()
): string | null {
  switch (period) {
    case '1m':
      return referenceMonthKey;
    case '3m':
      return shiftMonthKey(referenceMonthKey, -2);
    case '6m':
      return shiftMonthKey(referenceMonthKey, -5);
    case '1y':
      return shiftMonthKey(referenceMonthKey, -11);
    case 'all':
      return null;
  }
}

function buildContinuousMonthKeys(
  startMonthKey: string,
  endMonthKey: string
): string[] {
  const keys: string[] = [];
  let cursor = startMonthKey;
  let guard = 0;
  while (cursor <= endMonthKey && guard < 240) {
    keys.push(cursor);
    cursor = shiftMonthKey(cursor, 1);
    guard += 1;
  }
  return keys;
}

/**
 * Calcula estadísticas reales de consumo para el periodo seleccionado.
 * Excluye explícitamente pagos entre personas ('transfer') y liquidaciones.
 */
export function calculatePeriodStats(
  expenses: readonly Expense[],
  categories: readonly Category[],
  period: StatsPeriod,
  uidA: string,
  uidB: string,
  referenceMonthKey: string = getCurrentMonthKey()
): PeriodStats {
  const sharedExpenses = expenses.filter((e) => e.type === 'shared');
  const startKey = getPeriodStartMonthKey(period, referenceMonthKey);

  const filtered = sharedExpenses.filter((e) => {
    const mk = getMonthKeyFromDate(e.date);
    if (startKey && mk < startKey) return false;
    return mk <= referenceMonthKey;
  });

  // Rango continuo de meses para que los gráficos muestren evolución real sin huecos
  let seriesStart = startKey;
  if (!seriesStart) {
    if (filtered.length > 0) {
      seriesStart = filtered.reduce(
        (min, e) => {
          const mk = getMonthKeyFromDate(e.date);
          return mk < min ? mk : min;
        },
        getMonthKeyFromDate(filtered[0].date)
      );
    } else {
      seriesStart = shiftMonthKey(referenceMonthKey, -5);
    }
  }

  const monthKeys = buildContinuousMonthKeys(seriesStart, referenceMonthKey);
  const monthTotals = new Map<
    string,
    { totalCents: number; paidByACents: number; paidByBCents: number; count: number }
  >();

  for (const mk of monthKeys) {
    monthTotals.set(mk, {
      totalCents: 0,
      paidByACents: 0,
      paidByBCents: 0,
      count: 0,
    });
  }

  let totalSpentCents = 0;
  let paidByACents = 0;
  let paidByBCents = 0;

  for (const exp of filtered) {
    totalSpentCents += exp.amount;
    if (exp.paidBy === uidA) paidByACents += exp.amount;
    else if (exp.paidBy === uidB) paidByBCents += exp.amount;

    const mk = getMonthKeyFromDate(exp.date);
    const bucket = monthTotals.get(mk);
    if (bucket) {
      bucket.totalCents += exp.amount;
      if (exp.paidBy === uidA) bucket.paidByACents += exp.amount;
      else if (exp.paidBy === uidB) bucket.paidByBCents += exp.amount;
      bucket.count += 1;
    }
  }

  const monthlySeries: MonthlyChartPoint[] = monthKeys.map((mk) => {
    const bucket = monthTotals.get(mk)!;
    return {
      monthKey: mk,
      label: formatMonthShortES(mk),
      totalCents: bucket.totalCents,
      paidByACents: bucket.paidByACents,
      paidByBCents: bucket.paidByBCents,
      count: bucket.count,
    };
  });

  const activeMonthsCount = Math.max(1, monthKeys.length);
  const averageMonthlyCents = Math.round(totalSpentCents / activeMonthsCount);

  const categoryDistribution = buildCategoryBreakdown(filtered, categories);
  const topCategory = categoryDistribution[0] ?? null;

  // Comparación mes actual vs mes anterior (sobre datos reales)
  const prevMonthKey = shiftMonthKey(referenceMonthKey, -1);
  let currentMonthCents = 0;
  let previousMonthCents = 0;
  for (const exp of sharedExpenses) {
    const mk = getMonthKeyFromDate(exp.date);
    if (mk === referenceMonthKey) currentMonthCents += exp.amount;
    else if (mk === prevMonthKey) previousMonthCents += exp.amount;
  }

  const monthComparisonDeltaCents = currentMonthCents - previousMonthCents;
  const monthComparisonPct =
    previousMonthCents > 0
      ? ((currentMonthCents - previousMonthCents) / previousMonthCents) * 100
      : null;

  return {
    period,
    totalSpentCents,
    expenseCount: filtered.length,
    averageMonthlyCents,
    paidByACents,
    paidByBCents,
    monthlySeries,
    categoryDistribution,
    topCategory,
    currentMonthCents,
    previousMonthCents,
    monthComparisonDeltaCents,
    monthComparisonPct,
  };
}
