import {
  classifySharedCategoryCostType,
  getPersonalCategoryMeta,
} from '../constants/personalCategories';
import type {
  Category,
  CategoryBreakdownItem,
  Expense,
  PersonalCostType,
  PersonalMovement,
  StatsPeriod,
} from '../types/domain';
import { computeSharedSplit } from './balance';
import {
  formatMonthShortES,
  getCurrentMonthKey,
  getMonthKeyFromDate,
  shiftMonthKey,
} from './formatters';
import { getPeriodStartMonthKey } from './stats';

export type PersonalFeedItem =
  | {
      source: 'personal';
      id: string;
      date: string;
      createdAt: number;
      movement: PersonalMovement;
    }
  | {
      source: 'shared_share';
      id: string;
      date: string;
      createdAt: number;
      expense: Expense;
      /** Parte proporcional en céntimos que corresponde al usuario actual */
      userShareCents: number;
      userSharePercentage: number;
      costType: PersonalCostType;
    };

export interface PersonalSummaryTable {
  incomeCents: number;
  fixedOwnCents: number;
  fixedSharedCents: number;
  fixedTotalCents: number;
  variableOwnCents: number;
  variableSharedCents: number;
  variableTotalCents: number;
  totalOwnExpensesCents: number;
  totalSharedExpensesCents: number;
  totalExpensesCents: number;
  netBalanceCents: number;
  savingsRatePct: number | null;
}

export interface PersonalMonthlyPoint {
  monthKey: string;
  label: string;
  incomeCents: number;
  fixedCents: number;
  variableCents: number;
  totalExpensesCents: number;
  netCents: number;
}

export interface PersonalOverview {
  period: StatsPeriod;
  summary: PersonalSummaryTable;
  averageMonthlyIncomeCents: number;
  averageMonthlyExpensesCents: number;
  monthlySeries: PersonalMonthlyPoint[];
  categoryDistribution: CategoryBreakdownItem[];
  topCategory: CategoryBreakdownItem | null;
  feed: PersonalFeedItem[];
}

/**
 * Calcula la parte proporcional exacta (en céntimos) que corresponde a `userUid`
 * en un gasto compartido (`type === 'shared'`).
 */
export function getUserProportionalShare(
  expense: Expense,
  userUid: string
): { shareCents: number; sharePercentage: number } {
  const { payerShareCents, partnerShareCents } = computeSharedSplit(
    expense.amount,
    expense.splitPercentage
  );
  if (expense.paidBy === userUid) {
    return {
      shareCents: payerShareCents,
      sharePercentage: expense.splitPercentage,
    };
  }
  return {
    shareCents: partnerShareCents,
    sharePercentage: 100 - expense.splitPercentage,
  };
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
 * Calcula el resumen completo de finanzas personales combinando:
 * - Ingresos y gastos propios (fijos/variables) privados del usuario
 * - Parte proporcional que le corresponde al usuario de los gastos compartidos
 *   (excluyendo transferencias entre personas y liquidaciones)
 */
export function calculatePersonalOverview(
  personalMovements: readonly PersonalMovement[],
  coupleExpenses: readonly Expense[],
  sharedCategories: readonly Category[],
  userUid: string,
  period: StatsPeriod,
  referenceMonthKey: string = getCurrentMonthKey()
): PersonalOverview {
  const startKey = getPeriodStartMonthKey(period, referenceMonthKey);

  const inPeriod = (dateStr: string): boolean => {
    const mk = getMonthKeyFromDate(dateStr);
    if (startKey && mk < startKey) return false;
    return mk <= referenceMonthKey;
  };

  const periodPersonal = personalMovements.filter((m) => inPeriod(m.date));
  const periodShared = coupleExpenses.filter(
    (e) => e.type === 'shared' && inPeriod(e.date)
  );

  // Determinar rango continuo de meses para gráficos
  let seriesStart = startKey;
  if (!seriesStart) {
    const allDates = [
      ...periodPersonal.map((m) => getMonthKeyFromDate(m.date)),
      ...periodShared.map((e) => getMonthKeyFromDate(e.date)),
    ];
    if (allDates.length > 0) {
      seriesStart = allDates.reduce(
        (min, mk) => (mk < min ? mk : min),
        allDates[0]
      );
    } else {
      seriesStart = shiftMonthKey(referenceMonthKey, -5);
    }
  }

  const monthKeys = buildContinuousMonthKeys(seriesStart, referenceMonthKey);
  const monthBuckets = new Map<
    string,
    {
      incomeCents: number;
      fixedCents: number;
      variableCents: number;
    }
  >();

  for (const mk of monthKeys) {
    monthBuckets.set(mk, { incomeCents: 0, fixedCents: 0, variableCents: 0 });
  }

  let incomeCents = 0;
  let fixedOwnCents = 0;
  let variableOwnCents = 0;
  let fixedSharedCents = 0;
  let variableSharedCents = 0;

  const sharedCatMap = new Map<string, Category>();
  for (const cat of sharedCategories) {
    sharedCatMap.set(cat.id, cat);
  }

  const categoryTotals = new Map<
    string,
    { name: string; icon: string; color: string; totalCents: number; count: number }
  >();

  const addCategoryTotal = (
    categoryId: string,
    name: string,
    icon: string,
    color: string,
    cents: number
  ) => {
    const current = categoryTotals.get(categoryId) ?? {
      name,
      icon,
      color,
      totalCents: 0,
      count: 0,
    };
    current.totalCents += cents;
    current.count += 1;
    categoryTotals.set(categoryId, current);
  };

  const feed: PersonalFeedItem[] = [];

  for (const mov of periodPersonal) {
    const mk = getMonthKeyFromDate(mov.date);
    const bucket = monthBuckets.get(mk);

    if (mov.kind === 'income') {
      incomeCents += mov.amount;
      if (bucket) bucket.incomeCents += mov.amount;
    } else {
      const costType: PersonalCostType =
        mov.costType === 'fixed' ? 'fixed' : 'variable';
      if (costType === 'fixed') {
        fixedOwnCents += mov.amount;
        if (bucket) bucket.fixedCents += mov.amount;
      } else {
        variableOwnCents += mov.amount;
        if (bucket) bucket.variableCents += mov.amount;
      }

      const meta = getPersonalCategoryMeta(mov.categoryId);
      addCategoryTotal(
        `own_${mov.categoryId}`,
        meta?.name ?? 'Otros propios',
        meta?.icon ?? 'circle-ellipsis',
        meta?.color ?? '#64748B',
        mov.amount
      );
    }

    feed.push({
      source: 'personal',
      id: `per-${mov.id}`,
      date: mov.date,
      createdAt: mov.createdAt,
      movement: mov,
    });
  }

  for (const exp of periodShared) {
    const { shareCents, sharePercentage } = getUserProportionalShare(
      exp,
      userUid
    );
    const costType = classifySharedCategoryCostType(exp.categoryId);
    const mk = getMonthKeyFromDate(exp.date);
    const bucket = monthBuckets.get(mk);

    if (costType === 'fixed') {
      fixedSharedCents += shareCents;
      if (bucket) bucket.fixedCents += shareCents;
    } else {
      variableSharedCents += shareCents;
      if (bucket) bucket.variableCents += shareCents;
    }

    const cat = exp.categoryId ? sharedCatMap.get(exp.categoryId) : undefined;
    const catKey = `shared_${exp.categoryId ?? 'otros'}`;
    addCategoryTotal(
      catKey,
      `${cat?.name ?? 'Otros'} (compartido)`,
      cat?.icon ?? 'circle-ellipsis',
      cat?.color ?? '#64748B',
      shareCents
    );

    feed.push({
      source: 'shared_share',
      id: `shr-${exp.id}`,
      date: exp.date,
      createdAt: exp.createdAt,
      expense: exp,
      userShareCents: shareCents,
      userSharePercentage: sharePercentage,
      costType,
    });
  }

  feed.sort((a, b) => {
    if (a.date !== b.date) return b.date.localeCompare(a.date);
    return b.createdAt - a.createdAt;
  });

  const fixedTotalCents = fixedOwnCents + fixedSharedCents;
  const variableTotalCents = variableOwnCents + variableSharedCents;
  const totalOwnExpensesCents = fixedOwnCents + variableOwnCents;
  const totalSharedExpensesCents = fixedSharedCents + variableSharedCents;
  const totalExpensesCents = fixedTotalCents + variableTotalCents;
  const netBalanceCents = incomeCents - totalExpensesCents;
  const savingsRatePct =
    incomeCents > 0 ? (netBalanceCents / incomeCents) * 100 : null;

  const monthlySeries: PersonalMonthlyPoint[] = monthKeys.map((mk) => {
    const b = monthBuckets.get(mk)!;
    const totalExp = b.fixedCents + b.variableCents;
    return {
      monthKey: mk,
      label: formatMonthShortES(mk),
      incomeCents: b.incomeCents,
      fixedCents: b.fixedCents,
      variableCents: b.variableCents,
      totalExpensesCents: totalExp,
      netCents: b.incomeCents - totalExp,
    };
  });

  const monthsCount = Math.max(1, monthKeys.length);
  const averageMonthlyIncomeCents = Math.round(incomeCents / monthsCount);
  const averageMonthlyExpensesCents = Math.round(totalExpensesCents / monthsCount);

  const categoryDistribution: CategoryBreakdownItem[] = Array.from(
    categoryTotals.entries()
  )
    .map(([categoryId, data]) => ({
      categoryId,
      name: data.name,
      icon: data.icon,
      color: data.color,
      totalCents: data.totalCents,
      percentage:
        totalExpensesCents > 0
          ? (data.totalCents / totalExpensesCents) * 100
          : 0,
      count: data.count,
    }))
    .sort((a, b) => b.totalCents - a.totalCents);

  return {
    period,
    summary: {
      incomeCents,
      fixedOwnCents,
      fixedSharedCents,
      fixedTotalCents,
      variableOwnCents,
      variableSharedCents,
      variableTotalCents,
      totalOwnExpensesCents,
      totalSharedExpensesCents,
      totalExpensesCents,
      netBalanceCents,
      savingsRatePct,
    },
    averageMonthlyIncomeCents,
    averageMonthlyExpensesCents,
    monthlySeries,
    categoryDistribution,
    topCategory: categoryDistribution[0] ?? null,
    feed,
  };
}
