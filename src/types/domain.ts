export type MovementType = 'shared' | 'transfer';

export interface CoupleMember {
  uid: string;
  email: string;
  displayName: string;
  photoURL: string | null;
  isPlaceholder?: boolean;
}

export interface CoupleWorkspace {
  id: string;
  name: string;
  memberUids: string[];
  allowedEmails: string[];
  createdAt: number;
  updatedAt: number;
}

export interface Category {
  id: string;
  coupleId: string;
  name: string;
  icon: string;
  color: string;
  isDefault: boolean;
  order: number;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface Expense {
  id: string;
  coupleId: string;
  description: string;
  /** Importe en céntimos enteros (ej: 1250 = 12,50 €) */
  amount: number;
  /** Fecha calendario local en formato YYYY-MM-DD */
  date: string;
  /** ID de categoría para gastos compartidos; null para pagos entre personas */
  categoryId: string | null;
  /** UID de quien pagó */
  paidBy: string;
  /** UID de quien recibió (solo para type === 'transfer'; null para 'shared') */
  receivedBy: string | null;
  type: MovementType;
  /** Porcentaje asumido por quien paga (0..100). Por defecto 50 en 'shared'; 0 en 'transfer'. */
  splitPercentage: number;
  notes: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export interface Settlement {
  id: string;
  coupleId: string;
  fromUid: string;
  toUid: string;
  /** Importe liquidado en céntimos enteros */
  amount: number;
  /** Fecha calendario local en formato YYYY-MM-DD */
  date: string;
  notes: string;
  createdBy: string;
  createdAt: number;
  updatedAt: number;
}

export type TimelineItem =
  | {
      kind: 'expense';
      id: string;
      date: string;
      createdAt: number;
      expense: Expense;
    }
  | {
      kind: 'settlement';
      id: string;
      date: string;
      createdAt: number;
      settlement: Settlement;
    };

export interface PairBalance {
  uidA: string;
  uidB: string;
  /**
   * Balance neto desde la perspectiva de A (en céntimos):
   * > 0 => B debe dinero a A
   * < 0 => A debe dinero a B
   * = 0 => En paz
   */
  netCentsForA: number;
  debtorUid: string | null;
  creditorUid: string | null;
  amountOwedCents: number;
  sharedTotalCents: number;
  paidByACents: number;
  paidByBCents: number;
  shareOfACents: number;
  shareOfBCents: number;
  transfersAToBCents: number;
  transfersBToACents: number;
  settlementsAToBCents: number;
  settlementsBToACents: number;
}

export interface CategoryBreakdownItem {
  categoryId: string;
  name: string;
  icon: string;
  color: string;
  totalCents: number;
  percentage: number;
  count: number;
}

export interface MonthlySummary {
  monthKey: string;
  sharedTotalCents: number;
  paidByACents: number;
  paidByBCents: number;
  shareOfACents: number;
  shareOfBCents: number;
  categoryBreakdown: CategoryBreakdownItem[];
  accumulatedBalance: PairBalance;
  items: TimelineItem[];
}

export type StatsPeriod = '1m' | '3m' | '6m' | '1y' | 'all';

export type PersonalMovementKind = 'income' | 'expense';
export type PersonalCostType = 'fixed' | 'variable';

export interface PersonalMovement {
  id: string;
  ownerUid: string;
  kind: PersonalMovementKind;
  /** 'fixed' | 'variable' para gastos propios; null para ingresos */
  costType: PersonalCostType | null;
  description: string;
  /** Importe en céntimos enteros */
  amount: number;
  /** Fecha calendario local YYYY-MM-DD */
  date: string;
  categoryId: string;
  notes: string;
  createdAt: number;
  updatedAt: number;
}
