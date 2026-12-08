import { describe, expect, it } from 'vitest';
import type { Category, Expense, PersonalMovement } from '../types/domain';
import {
  calculatePersonalOverview,
  getUserProportionalShare,
} from '../utils/personal';

const UID_DANI = 'uid-dani';
const UID_LAURA = 'uid-laura';

const SHARED_CATEGORIES: Category[] = [
  {
    id: 'main_vivienda',
    coupleId: 'main',
    name: 'Alquiler e hipoteca',
    icon: 'key-round',
    color: '#0EA5E9',
    isDefault: true,
    order: 5,
    createdBy: UID_DANI,
    createdAt: 1000,
    updatedAt: 1000,
  },
  {
    id: 'main_alimentacion',
    coupleId: 'main',
    name: 'Alimentación y supermercado',
    icon: 'shopping-cart',
    color: '#059669',
    isDefault: true,
    order: 1,
    createdBy: UID_DANI,
    createdAt: 1000,
    updatedAt: 1000,
  },
];

describe('Finanzas personales privadas y reparto proporcional', () => {
  it('calcula exactamente la parte proporcional de cada usuario en gastos compartidos (50/50 y personalizado)', () => {
    const shared50: Expense = {
      id: 'exp-1',
      coupleId: 'main',
      description: 'Alquiler',
      amount: 90000,
      date: '2026-12-01',
      categoryId: 'main_vivienda',
      paidBy: UID_DANI,
      receivedBy: null,
      type: 'shared',
      splitPercentage: 50,
      notes: '',
      createdBy: UID_DANI,
      createdAt: 1000,
      updatedAt: 1000,
    };

    expect(getUserProportionalShare(shared50, UID_DANI)).toEqual({
      shareCents: 45000,
      sharePercentage: 50,
    });
    expect(getUserProportionalShare(shared50, UID_LAURA)).toEqual({
      shareCents: 45000,
      sharePercentage: 50,
    });

    const shared70: Expense = {
      ...shared50,
      id: 'exp-2',
      amount: 10000,
      splitPercentage: 70, // Dani asume 70 %, Laura 30 %
    };
    expect(getUserProportionalShare(shared70, UID_DANI)).toEqual({
      shareCents: 7000,
      sharePercentage: 70,
    });
    expect(getUserProportionalShare(shared70, UID_LAURA)).toEqual({
      shareCents: 3000,
      sharePercentage: 30,
    });
  });

  it('resume ingresos, gastos fijos y variables combinando gastos propios y parte proporcional compartida', () => {
    const personal: PersonalMovement[] = [
      {
        id: 'p1',
        ownerUid: UID_DANI,
        kind: 'income',
        costType: null,
        description: 'Nómina diciembre',
        amount: 200000, // 2.000 €
        date: '2026-12-01',
        categoryId: 'inc_nomina',
        notes: '',
        createdAt: 1000,
        updatedAt: 1000,
      },
      {
        id: 'p2',
        ownerUid: UID_DANI,
        kind: 'expense',
        costType: 'fixed',
        description: 'Gimnasio',
        amount: 4000, // 40 € fijo propio
        date: '2026-12-02',
        categoryId: 'per_salud',
        notes: '',
        createdAt: 1100,
        updatedAt: 1100,
      },
      {
        id: 'p3',
        ownerUid: UID_DANI,
        kind: 'expense',
        costType: 'variable',
        description: 'Ropa invierno',
        amount: 6000, // 60 € variable propio
        date: '2026-12-03',
        categoryId: 'per_ropa',
        notes: '',
        createdAt: 1200,
        updatedAt: 1200,
      },
    ];

    const shared: Expense[] = [
      {
        id: 's1',
        coupleId: 'main',
        description: 'Alquiler piso',
        amount: 90000, // 900 € -> 450 € parte de Dani (fijo)
        date: '2026-12-01',
        categoryId: 'main_vivienda',
        paidBy: UID_LAURA,
        receivedBy: null,
        type: 'shared',
        splitPercentage: 50,
        notes: '',
        createdBy: UID_LAURA,
        createdAt: 1000,
        updatedAt: 1000,
      },
      {
        id: 's2',
        coupleId: 'main',
        description: 'Supermercado',
        amount: 20000, // 200 € -> 100 € parte de Dani (variable)
        date: '2026-12-04',
        categoryId: 'main_alimentacion',
        paidBy: UID_DANI,
        receivedBy: null,
        type: 'shared',
        splitPercentage: 50,
        notes: '',
        createdBy: UID_DANI,
        createdAt: 1300,
        updatedAt: 1300,
      },
      {
        id: 't1',
        coupleId: 'main',
        description: 'Bizum ajuste',
        amount: 5000, // Transferencia directa -> NO debe sumar como consumo personal
        date: '2026-12-05',
        categoryId: null,
        paidBy: UID_DANI,
        receivedBy: UID_LAURA,
        type: 'transfer',
        splitPercentage: 0,
        notes: '',
        createdBy: UID_DANI,
        createdAt: 1400,
        updatedAt: 1400,
      },
    ];

    const overview = calculatePersonalOverview(
      personal,
      shared,
      SHARED_CATEGORIES,
      UID_DANI,
      '1m',
      '2026-12'
    );

    expect(overview.summary.incomeCents).toBe(200000);
    expect(overview.summary.fixedOwnCents).toBe(4000);
    expect(overview.summary.fixedSharedCents).toBe(45000);
    expect(overview.summary.fixedTotalCents).toBe(49000);

    expect(overview.summary.variableOwnCents).toBe(6000);
    expect(overview.summary.variableSharedCents).toBe(10000);
    expect(overview.summary.variableTotalCents).toBe(16000);

    expect(overview.summary.totalOwnExpensesCents).toBe(10000);
    expect(overview.summary.totalSharedExpensesCents).toBe(55000);
    expect(overview.summary.totalExpensesCents).toBe(65000);
    expect(overview.summary.netBalanceCents).toBe(135000); // 2000 - 650 = +1350 €
    expect(overview.topCategory?.totalCents).toBe(45000);
    expect(overview.feed).toHaveLength(5); // 3 personales + 2 compartidos (excluye transfer)
  });
});
