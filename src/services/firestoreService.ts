import {
  arrayUnion,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
  type Unsubscribe,
} from 'firebase/firestore';
import type { User } from 'firebase/auth';
import { ALLOWED_EMAILS } from '../config/coupleConfig';
import { DEFAULT_CATEGORIES } from '../constants/categories';
import { db } from '../lib/firebase';
import type {
  Category,
  CoupleMember,
  CoupleWorkspace,
  Expense,
  MovementType,
  PersonalCostType,
  PersonalMovement,
  PersonalMovementKind,
  Settlement,
} from '../types/domain';

function requireDb() {
  if (!db) {
    throw new Error('Firebase no está configurado en este entorno.');
  }
  return db;
}

function assertOnline(): void {
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    throw new Error(
      'Sin conexión a internet. Conéctate para guardar cambios y evitar inconsistencias.'
    );
  }
}

function toMillis(value: unknown): number {
  if (value instanceof Timestamp) return value.toMillis();
  if (typeof value === 'number') return value;
  return Date.now();
}

export async function ensureUserAndCoupleWorkspace(
  user: User,
  coupleId: string
): Promise<void> {
  const firestore = requireDb();
  assertOnline();

  const userRef = doc(firestore, 'users', user.uid);
  const displayName =
    user.displayName?.trim() ||
    (user.email ? user.email.split('@')[0] : 'Usuario');

  await setDoc(
    userRef,
    {
      uid: user.uid,
      email: (user.email ?? '').toLowerCase(),
      displayName,
      photoURL: user.photoURL ?? null,
      coupleId,
      updatedAt: serverTimestamp(),
    },
    { merge: true }
  );

  const coupleRef = doc(firestore, 'couples', coupleId);
  const coupleSnap = await getDoc(coupleRef);

  if (!coupleSnap.exists()) {
    await setDoc(coupleRef, {
      id: coupleId,
      name: 'Nuestros Gastos',
      memberUids: [user.uid],
      allowedEmails: [...ALLOWED_EMAILS],
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } else {
    const data = coupleSnap.data();
    const memberUids = Array.isArray(data.memberUids) ? data.memberUids : [];
    if (!memberUids.includes(user.uid)) {
      await updateDoc(coupleRef, {
        memberUids: arrayUnion(user.uid),
        updatedAt: serverTimestamp(),
      });
    }
  }

  await seedDefaultCategoriesIfEmpty(coupleId, user.uid);
}

export async function seedDefaultCategoriesIfEmpty(
  coupleId: string,
  createdBy: string
): Promise<void> {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'categories'),
    where('coupleId', '==', coupleId)
  );
  const snap = await getDocs(q);
  if (!snap.empty) return;

  const batch = writeBatch(firestore);
  for (const cat of DEFAULT_CATEGORIES) {
    const id = `${coupleId}_${cat.id}`;
    const ref = doc(firestore, 'categories', id);
    batch.set(ref, {
      id,
      coupleId,
      name: cat.name,
      icon: cat.icon,
      color: cat.color,
      isDefault: true,
      order: cat.order,
      createdBy,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  }
  await batch.commit();
}

export function subscribeCoupleWorkspace(
  coupleId: string,
  onData: (workspace: CoupleWorkspace | null) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const ref = doc(firestore, 'couples', coupleId);
  return onSnapshot(
    ref,
    (snap) => {
      if (!snap.exists()) {
        onData(null);
        return;
      }
      const d = snap.data();
      onData({
        id: snap.id,
        name: String(d.name ?? 'Nuestros Gastos'),
        memberUids: Array.isArray(d.memberUids) ? d.memberUids : [],
        allowedEmails: Array.isArray(d.allowedEmails) ? d.allowedEmails : [],
        createdAt: toMillis(d.createdAt),
        updatedAt: toMillis(d.updatedAt),
      });
    },
    (err) => onError(err)
  );
}

export function subscribeCoupleMembers(
  coupleId: string,
  onData: (members: CoupleMember[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'users'),
    where('coupleId', '==', coupleId)
  );
  return onSnapshot(
    q,
    (snap) => {
      const members: CoupleMember[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          uid: String(d.uid ?? docSnap.id),
          email: String(d.email ?? ''),
          displayName: String(d.displayName ?? 'Usuario'),
          photoURL: typeof d.photoURL === 'string' ? d.photoURL : null,
        };
      });
      onData(members);
    },
    (err) => onError(err)
  );
}

export function subscribeCategories(
  coupleId: string,
  onData: (categories: Category[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'categories'),
    where('coupleId', '==', coupleId),
    orderBy('order', 'asc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: Category[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          coupleId: String(d.coupleId),
          name: String(d.name),
          icon: String(d.icon ?? 'circle-ellipsis'),
          color: String(d.color ?? '#64748B'),
          isDefault: Boolean(d.isDefault),
          order: Number(d.order ?? 99),
          createdBy: String(d.createdBy ?? ''),
          createdAt: toMillis(d.createdAt),
          updatedAt: toMillis(d.updatedAt),
        };
      });
      onData(list);
    },
    (err) => onError(err)
  );
}

export function subscribeExpenses(
  coupleId: string,
  onData: (expenses: Expense[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'expenses'),
    where('coupleId', '==', coupleId),
    orderBy('date', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: Expense[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          coupleId: String(d.coupleId),
          description: String(d.description ?? ''),
          amount: Number(d.amount ?? 0),
          date: String(d.date ?? ''),
          categoryId: typeof d.categoryId === 'string' ? d.categoryId : null,
          paidBy: String(d.paidBy ?? ''),
          receivedBy: typeof d.receivedBy === 'string' ? d.receivedBy : null,
          type: (d.type === 'transfer' ? 'transfer' : 'shared') as MovementType,
          splitPercentage: Number(d.splitPercentage ?? 50),
          notes: String(d.notes ?? ''),
          createdBy: String(d.createdBy ?? ''),
          createdAt: toMillis(d.createdAt),
          updatedAt: toMillis(d.updatedAt),
        };
      });
      onData(list);
    },
    (err) => onError(err)
  );
}

export function subscribeSettlements(
  coupleId: string,
  onData: (settlements: Settlement[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  const q = query(
    collection(firestore, 'settlements'),
    where('coupleId', '==', coupleId),
    orderBy('date', 'desc')
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: Settlement[] = snap.docs.map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          coupleId: String(d.coupleId),
          fromUid: String(d.fromUid ?? ''),
          toUid: String(d.toUid ?? ''),
          amount: Number(d.amount ?? 0),
          date: String(d.date ?? ''),
          notes: String(d.notes ?? ''),
          createdBy: String(d.createdBy ?? ''),
          createdAt: toMillis(d.createdAt),
          updatedAt: toMillis(d.updatedAt),
        };
      });
      onData(list);
    },
    (err) => onError(err)
  );
}

export interface SaveExpenseInput {
  coupleId: string;
  description: string;
  amount: number;
  date: string;
  categoryId: string | null;
  paidBy: string;
  receivedBy: string | null;
  type: MovementType;
  splitPercentage: number;
  notes: string;
  createdBy: string;
}

export async function createExpense(input: SaveExpenseInput): Promise<string> {
  const firestore = requireDb();
  assertOnline();

  const ref = doc(collection(firestore, 'expenses'));
  await setDoc(ref, {
    id: ref.id,
    coupleId: input.coupleId,
    description: input.description.trim(),
    amount: Math.round(input.amount),
    date: input.date,
    categoryId: input.type === 'shared' ? input.categoryId : null,
    paidBy: input.paidBy,
    receivedBy: input.type === 'transfer' ? input.receivedBy : null,
    type: input.type,
    splitPercentage:
      input.type === 'shared' ? Math.round(input.splitPercentage) : 0,
    notes: input.notes.trim(),
    createdBy: input.createdBy,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateExpense(
  expenseId: string,
  input: Omit<SaveExpenseInput, 'coupleId' | 'createdBy'>
): Promise<void> {
  const firestore = requireDb();
  assertOnline();

  const ref = doc(firestore, 'expenses', expenseId);
  await updateDoc(ref, {
    description: input.description.trim(),
    amount: Math.round(input.amount),
    date: input.date,
    categoryId: input.type === 'shared' ? input.categoryId : null,
    paidBy: input.paidBy,
    receivedBy: input.type === 'transfer' ? input.receivedBy : null,
    type: input.type,
    splitPercentage:
      input.type === 'shared' ? Math.round(input.splitPercentage) : 0,
    notes: input.notes.trim(),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteExpense(expenseId: string): Promise<void> {
  const firestore = requireDb();
  assertOnline();
  await deleteDoc(doc(firestore, 'expenses', expenseId));
}

export interface SaveSettlementInput {
  coupleId: string;
  fromUid: string;
  toUid: string;
  amount: number;
  date: string;
  notes: string;
  createdBy: string;
}

export async function createSettlement(
  input: SaveSettlementInput
): Promise<string> {
  const firestore = requireDb();
  assertOnline();

  const ref = doc(collection(firestore, 'settlements'));
  await setDoc(ref, {
    id: ref.id,
    coupleId: input.coupleId,
    fromUid: input.fromUid,
    toUid: input.toUid,
    amount: Math.round(input.amount),
    date: input.date,
    notes: input.notes.trim(),
    createdBy: input.createdBy,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function deleteSettlement(settlementId: string): Promise<void> {
  const firestore = requireDb();
  assertOnline();
  await deleteDoc(doc(firestore, 'settlements', settlementId));
}

export async function createCategory(input: {
  coupleId: string;
  name: string;
  icon: string;
  color: string;
  order: number;
  createdBy: string;
}): Promise<string> {
  const firestore = requireDb();
  assertOnline();

  const ref = doc(collection(firestore, 'categories'));
  await setDoc(ref, {
    id: ref.id,
    coupleId: input.coupleId,
    name: input.name.trim(),
    icon: input.icon,
    color: input.color,
    isDefault: false,
    order: Math.round(input.order),
    createdBy: input.createdBy,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updateCategory(
  categoryId: string,
  input: { name: string; icon: string; color: string; order: number }
): Promise<void> {
  const firestore = requireDb();
  assertOnline();

  await updateDoc(doc(firestore, 'categories', categoryId), {
    name: input.name.trim(),
    icon: input.icon,
    color: input.color,
    order: Math.round(input.order),
    updatedAt: serverTimestamp(),
  });
}

export async function deleteCategory(categoryId: string): Promise<void> {
  const firestore = requireDb();
  assertOnline();
  await deleteDoc(doc(firestore, 'categories', categoryId));
}

export async function updateCoupleName(
  coupleId: string,
  name: string
): Promise<void> {
  const firestore = requireDb();
  assertOnline();
  await updateDoc(doc(firestore, 'couples', coupleId), {
    name: name.trim(),
    updatedAt: serverTimestamp(),
  });
}

export function subscribePersonalMovements(
  ownerUid: string,
  onData: (movements: PersonalMovement[]) => void,
  onError: (error: Error) => void
): Unsubscribe {
  const firestore = requireDb();
  // Consulta por un único campo (ownerUid) para no requerir índice compuesto manual
  const q = query(
    collection(firestore, 'personal_movements'),
    where('ownerUid', '==', ownerUid)
  );
  return onSnapshot(
    q,
    (snap) => {
      const list: PersonalMovement[] = snap.docs
        .map((docSnap) => {
          const d = docSnap.data();
          const kind: PersonalMovementKind =
            d.kind === 'income' ? 'income' : 'expense';
          const costType: PersonalCostType | null =
            kind === 'income'
              ? null
              : d.costType === 'fixed'
                ? 'fixed'
                : 'variable';

          return {
            id: docSnap.id,
            ownerUid: String(d.ownerUid ?? ownerUid),
            kind,
            costType,
            description: String(d.description ?? ''),
            amount: Number(d.amount ?? 0),
            date: String(d.date ?? ''),
            categoryId: String(d.categoryId ?? 'per_otros'),
            notes: String(d.notes ?? ''),
            createdAt: toMillis(d.createdAt),
            updatedAt: toMillis(d.updatedAt),
          };
        })
        .sort((a, b) => {
          if (a.date !== b.date) return b.date.localeCompare(a.date);
          return b.createdAt - a.createdAt;
        });
      onData(list);
    },
    (err) => onError(err)
  );
}

export interface SavePersonalMovementInput {
  ownerUid: string;
  kind: PersonalMovementKind;
  costType: PersonalCostType | null;
  description: string;
  amount: number;
  date: string;
  categoryId: string;
  notes: string;
}

export async function createPersonalMovement(
  input: SavePersonalMovementInput
): Promise<string> {
  const firestore = requireDb();
  assertOnline();

  const ref = doc(collection(firestore, 'personal_movements'));
  await setDoc(ref, {
    id: ref.id,
    ownerUid: input.ownerUid,
    kind: input.kind,
    costType: input.kind === 'income' ? null : (input.costType ?? 'variable'),
    description: input.description.trim(),
    amount: Math.round(input.amount),
    date: input.date,
    categoryId: input.categoryId,
    notes: input.notes.trim(),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return ref.id;
}

export async function updatePersonalMovement(
  movementId: string,
  input: Omit<SavePersonalMovementInput, 'ownerUid'>
): Promise<void> {
  const firestore = requireDb();
  assertOnline();

  await updateDoc(doc(firestore, 'personal_movements', movementId), {
    kind: input.kind,
    costType: input.kind === 'income' ? null : (input.costType ?? 'variable'),
    description: input.description.trim(),
    amount: Math.round(input.amount),
    date: input.date,
    categoryId: input.categoryId,
    notes: input.notes.trim(),
    updatedAt: serverTimestamp(),
  });
}

export async function deletePersonalMovement(movementId: string): Promise<void> {
  const firestore = requireDb();
  assertOnline();
  await deleteDoc(doc(firestore, 'personal_movements', movementId));
}
