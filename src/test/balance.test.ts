import { describe, expect, it } from 'vitest';
import type { Category, Expense, Settlement } from '../types/domain';
import {
  calculateMonthlySummary,
  calculatePairBalance,
  computeSharedSplit,
} from '../utils/balance';
import { calculatePeriodStats } from '../utils/stats';

const UID_A = 'uid-user-a';
const UID_B = 'uid-user-b';

const CATEGORIES: Category[] = [
  {
    id: 'cat-food',
    coupleId: 'main',
    name: 'Alimentación y supermercado',
    icon: 'shopping-cart',
    color: '#059669',
    isDefault: true,
    order: 1,
    createdBy: UID_A,
    createdAt: 1000,
    updatedAt: 1000,
  },
  {
    id: 'cat-home',
    coupleId: 'main',
    name: 'Hogar',
    icon: 'home',
    color: '#8B5CF6',
    isDefault: true,
    order: 2,
    createdBy: UID_A,
    createdAt: 1000,
    updatedAt: 1000,
  },
];

function makeExpense(overrides: Partial<Expense>): Expense {
  return {
    id: 'exp-1',
    coupleId: 'main',
    description: 'Compra',
    amount: 8000,
    date: '2026-12-05',
    categoryId: 'cat-food',
    paidBy: UID_A,
    receivedBy: null,
    type: 'shared',
    splitPercentage: 50,
    notes: '',
    createdBy: UID_A,
    createdAt: 1000,
    updatedAt: 1000,
    ...overrides,
  };
}

function makeSettlement(overrides: Partial<Settlement>): Settlement {
  return {
    id: 'set-1',
    coupleId: 'main',
    fromUid: UID_B,
    toUid: UID_A,
    amount: 10000,
    date: '2026-12-10',
    notes: '',
    createdBy: UID_B,
    createdAt: 2000,
    updatedAt: 2000,
    ...overrides,
  };
}

describe('Motor de balances, liquidaciones y estadísticas', () => {
  it('divide un gasto compartido 50/50 incluyendo céntimos impares sin pérdida', () => {
    expect(computeSharedSplit(8000, 50)).toEqual({
      payerShareCents: 4000,
      partnerShareCents: 4000,
    });

    const odd = computeSharedSplit(101, 50);
    expect(odd.payerShareCents + odd.partnerShareCents).toBe(101);
  });

  it('calcula correctamente el ejemplo base de pareja (600 € vs 400 €)', () => {
    const expenses = [
      makeExpense({ id: 'e1', amount: 60000, paidBy: UID_A }),
      makeExpense({ id: 'e2', amount: 40000, paidBy: UID_B }),
    ];

    const bal = calculatePairBalance(expenses, [], UID_A, UID_B);
    expect(bal.sharedTotalCents).toBe(100000);
    expect(bal.paidByACents).toBe(60000);
    expect(bal.paidByBCents).toBe(40000);
    expect(bal.shareOfACents).toBe(50000);
    expect(bal.shareOfBCents).toBe(50000);
    expect(bal.debtorUid).toBe(UID_B);
    expect(bal.creditorUid).toBe(UID_A);
    expect(bal.amountOwedCents).toBe(10000); // B debe 100 € a A
  });

  it('registra pagos entre personas sin sumarlos al consumo mensual ni categorías', () => {
    const expenses = [
      makeExpense({ id: 'e1', amount: 8000, paidBy: UID_A, type: 'shared' }),
      makeExpense({
        id: 't1',
        description: 'Bizum directo',
        amount: 3000,
        paidBy: UID_B,
        receivedBy: UID_A,
        categoryId: null,
        type: 'transfer',
        splitPercentage: 0,
      }),
    ];

    const bal = calculatePairBalance(expenses, [], UID_A, UID_B);
    // B debía 40 € por el gasto compartido y pagó 30 € -> B debe 10 €
    expect(bal.sharedTotalCents).toBe(8000);
    expect(bal.debtorUid).toBe(UID_B);
    expect(bal.amountOwedCents).toBe(1000);

    const monthly = calculateMonthlySummary(
      expenses,
      [],
      CATEGORIES,
      '2026-12',
      UID_A,
      UID_B
    );
    expect(monthly.sharedTotalCents).toBe(8000);
    expect(monthly.categoryBreakdown).toHaveLength(1);
    expect(monthly.items).toHaveLength(2);
  });

  it('soporta liquidaciones completas y parciales sin duplicar cuentas', () => {
    const expenses = [
      makeExpense({ id: 'e1', amount: 30000, paidBy: UID_A }), // B debe 150 € a A
    ];

    // Liquidación parcial de 50 €
    const partial = [makeSettlement({ id: 's1', amount: 5000 })];
    const afterPartial = calculatePairBalance(expenses, partial, UID_A, UID_B);
    expect(afterPartial.debtorUid).toBe(UID_B);
    expect(afterPartial.amountOwedCents).toBe(10000);

    // Liquidación total restante de 100 € -> saldo a cero
    const full = [...partial, makeSettlement({ id: 's2', amount: 10000 })];
    const afterFull = calculatePairBalance(expenses, full, UID_A, UID_B);
    expect(afterFull.amountOwedCents).toBe(0);
    expect(afterFull.debtorUid).toBeNull();
    expect(afterFull.creditorUid).toBeNull();
  });

  it('mantiene el balance acumulado entre meses al navegar históricamente', () => {
    const expenses = [
      makeExpense({ id: 'oct', date: '2026-10-15', amount: 10000, paidBy: UID_A }),
      makeExpense({ id: 'nov', date: '2026-11-12', amount: 6000, paidBy: UID_A }),
      makeExpense({ id: 'dec', date: '2026-12-03', amount: 4000, paidBy: UID_B }),
    ];

    const octSummary = calculateMonthlySummary(
      expenses,
      [],
      CATEGORIES,
      '2026-10',
      UID_A,
      UID_B
    );
    expect(octSummary.sharedTotalCents).toBe(10000);
    expect(octSummary.accumulatedBalance.amountOwedCents).toBe(5000); // B debe 50 €

    const novSummary = calculateMonthlySummary(
      expenses,
      [],
      CATEGORIES,
      '2026-11',
      UID_A,
      UID_B
    );
    expect(novSummary.sharedTotalCents).toBe(6000);
    expect(novSummary.accumulatedBalance.amountOwedCents).toBe(8000); // Acumulado: 50 + 30 = 80 €

    const decSummary = calculateMonthlySummary(
      expenses,
      [],
      CATEGORIES,
      '2026-12',
      UID_A,
      UID_B
    );
    expect(decSummary.sharedTotalCents).toBe(4000);
    expect(decSummary.accumulatedBalance.amountOwedCents).toBe(6000); // 80 - 20 = 60 €
  });

  it('recalcula correctamente al editar o eliminar un movimiento antiguo', () => {
    const initial = [
      makeExpense({ id: 'old', date: '2026-09-10', amount: 20000, paidBy: UID_A }),
      makeExpense({ id: 'new', date: '2026-12-01', amount: 10000, paidBy: UID_B }),
    ];
    expect(calculatePairBalance(initial, [], UID_A, UID_B).amountOwedCents).toBe(
      5000
    );

    // Editar gasto antiguo de 200 € a 100 € -> ahora quedan en paz
    const edited = initial.map((e) =>
      e.id === 'old' ? { ...e, amount: 10000 } : e
    );
    expect(calculatePairBalance(edited, [], UID_A, UID_B).amountOwedCents).toBe(
      0
    );

    // Eliminar gasto antiguo -> ahora A debe 50 € a B
    const deleted = initial.filter((e) => e.id !== 'old');
    const balAfterDelete = calculatePairBalance(deleted, [], UID_A, UID_B);
    expect(balAfterDelete.debtorUid).toBe(UID_A);
    expect(balAfterDelete.amountOwedCents).toBe(5000);
  });

  it('calcula estadísticas por periodo excluyendo transferencias y liquidaciones', () => {
    const expenses = [
      makeExpense({
        id: 'e1',
        date: '2026-11-10',
        amount: 12000,
        categoryId: 'cat-food',
        paidBy: UID_A,
      }),
      makeExpense({
        id: 'e2',
        date: '2026-12-05',
        amount: 6000,
        categoryId: 'cat-home',
        paidBy: UID_B,
      }),
      makeExpense({
        id: 't1',
        date: '2026-12-06',
        amount: 9000,
        categoryId: null,
        paidBy: UID_B,
        receivedBy: UID_A,
        type: 'transfer',
        splitPercentage: 0,
      }),
    ];

    const stats3m = calculatePeriodStats(
      expenses,
      CATEGORIES,
      '3m',
      UID_A,
      UID_B,
      '2026-12'
    );

    expect(stats3m.totalSpentCents).toBe(18000); // Excluye los 90 € de transferencia
    expect(stats3m.expenseCount).toBe(2);
    expect(stats3m.averageMonthlyCents).toBe(6000); // 180 € / 3 meses
    expect(stats3m.topCategory?.categoryId).toBe('cat-food');
    expect(stats3m.currentMonthCents).toBe(6000);
    expect(stats3m.previousMonthCents).toBe(12000);
    expect(stats3m.monthComparisonDeltaCents).toBe(-6000);
  });
});
