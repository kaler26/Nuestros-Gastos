import React, {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { ALLOWED_EMAILS, COUPLE_ID } from '../config/coupleConfig';
import { useAuth } from './AuthContext';
import {
  subscribeCategories,
  subscribeCoupleMembers,
  subscribeCoupleWorkspace,
  subscribeExpenses,
  subscribePersonalMovements,
  subscribeSettlements,
} from '../services/firestoreService';
import type {
  Category,
  CoupleMember,
  CoupleWorkspace,
  Expense,
  PersonalMovement,
  Settlement,
} from '../types/domain';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

interface DataContextValue {
  workspace: CoupleWorkspace | null;
  members: CoupleMember[];
  /** Siempre devuelve los 2 huecos de la pareja (o placeholder si el segundo aún no entró) */
  partnerPair: [CoupleMember, CoupleMember];
  categories: Category[];
  expenses: Expense[];
  settlements: Settlement[];
  personalMovements: PersonalMovement[];
  loading: boolean;
  syncError: string | null;
  isOnline: boolean;
  getMemberByUid: (uid: string) => CoupleMember | undefined;
  getCategoryById: (id: string | null) => Category | undefined;
}

const DataContext = createContext<DataContextValue | null>(null);

export function DataProvider({ children }: { children: React.ReactNode }) {
  const { status, user, backendRuleError } = useAuth();
  const isOnline = useOnlineStatus();

  const [workspace, setWorkspace] = useState<CoupleWorkspace | null>(null);
  const [members, setMembers] = useState<CoupleMember[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [expenses, setExpenses] = useState<Expense[]>([]);
  const [settlements, setSettlements] = useState<Settlement[]>([]);
  const [personalMovements, setPersonalMovements] = useState<PersonalMovement[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);

  useEffect(() => {
    // Limpiar inmediatamente todo estado privado en memoria si no hay sesión autorizada
    if (status !== 'authenticated' || !user || backendRuleError) {
      setWorkspace(null);
      setMembers([]);
      setCategories([]);
      setExpenses([]);
      setSettlements([]);
      setPersonalMovements([]);
      setSyncError(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    setSyncError(null);

    let loadedFlags = {
      workspace: false,
      members: false,
      categories: false,
      expenses: false,
      settlements: false,
    };

    const checkAllLoaded = () => {
      if (
        loadedFlags.workspace &&
        loadedFlags.members &&
        loadedFlags.categories &&
        loadedFlags.expenses &&
        loadedFlags.settlements
      ) {
        setLoading(false);
      }
    };

    const handleErr = (source: string) => (err: Error) => {
      console.error(`[Firestore sync error en ${source}]`, err);
      const code = (err as { code?: string })?.code ?? '';
      if (code === 'permission-denied') {
        setSyncError(
          `Permiso denegado en Firestore (${source}). Verifica que las reglas publicadas coinciden con firestore.rules.`
        );
      } else {
        setSyncError('Error de sincronización con Firestore. Reintentando...');
      }
      setLoading(false);
    };

    const unsubWorkspace = subscribeCoupleWorkspace(
      COUPLE_ID,
      (ws) => {
        setWorkspace(ws);
        loadedFlags.workspace = true;
        checkAllLoaded();
      },
      handleErr('couples')
    );

    const unsubMembers = subscribeCoupleMembers(
      COUPLE_ID,
      (list) => {
        setMembers(list);
        loadedFlags.members = true;
        checkAllLoaded();
      },
      handleErr('users')
    );

    const unsubCategories = subscribeCategories(
      COUPLE_ID,
      (list) => {
        setCategories(list);
        loadedFlags.categories = true;
        checkAllLoaded();
      },
      handleErr('categories')
    );

    const unsubExpenses = subscribeExpenses(
      COUPLE_ID,
      (list) => {
        setExpenses(list);
        loadedFlags.expenses = true;
        checkAllLoaded();
      },
      handleErr('expenses')
    );

    const unsubSettlements = subscribeSettlements(
      COUPLE_ID,
      (list) => {
        setSettlements(list);
        loadedFlags.settlements = true;
        checkAllLoaded();
      },
      handleErr('settlements')
    );

    const unsubPersonal = subscribePersonalMovements(
      user.uid,
      (list) => {
        setPersonalMovements(list);
      },
      handleErr('personal_movements')
    );

    return () => {
      unsubWorkspace();
      unsubMembers();
      unsubCategories();
      unsubExpenses();
      unsubSettlements();
      unsubPersonal();
    };
  }, [status, user, backendRuleError]);

  const partnerPair = useMemo<[CoupleMember, CoupleMember]>(() => {
    const sorted = [...members].sort((a, b) => a.email.localeCompare(b.email));

    const currentMember: CoupleMember =
      sorted.find((m) => m.uid === user?.uid) ?? {
        uid: user?.uid ?? 'self',
        email: (user?.email ?? ALLOWED_EMAILS[0] ?? '').toLowerCase(),
        displayName: user?.displayName ?? 'Tú',
        photoURL: user?.photoURL ?? null,
      };

    const otherExisting = sorted.find((m) => m.uid !== currentMember.uid);
    const otherAllowedEmail =
      ALLOWED_EMAILS.find(
        (e) => e.toLowerCase() !== currentMember.email.toLowerCase()
      ) ?? 'pareja@gmail.com';

    const partnerMember: CoupleMember = otherExisting ?? {
      uid: `pending:${otherAllowedEmail}`,
      email: otherAllowedEmail,
      displayName: otherAllowedEmail.split('@')[0] || 'Pareja',
      photoURL: null,
      isPlaceholder: true,
    };

    // Orden determinista por correo para que ambos usuarios vean A y B consistentes
    const pair = [currentMember, partnerMember].sort((a, b) =>
      a.email.localeCompare(b.email)
    );
    return [pair[0], pair[1]];
  }, [members, user]);

  const memberMap = useMemo(() => {
    const map = new Map<string, CoupleMember>();
    for (const m of partnerPair) map.set(m.uid, m);
    for (const m of members) map.set(m.uid, m);
    return map;
  }, [partnerPair, members]);

  const categoryMap = useMemo(() => {
    const map = new Map<string, Category>();
    for (const c of categories) map.set(c.id, c);
    return map;
  }, [categories]);

  const getMemberByUid = (uid: string) => memberMap.get(uid);
  const getCategoryById = (id: string | null) =>
    id ? categoryMap.get(id) : undefined;

  return (
    <DataContext.Provider
      value={{
        workspace,
        members,
        partnerPair,
        categories,
        expenses,
        settlements,
        personalMovements,
        loading,
        syncError,
        isOnline,
        getMemberByUid,
        getCategoryById,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const ctx = useContext(DataContext);
  if (!ctx) throw new Error('useData debe usarse dentro de DataProvider');
  return ctx;
}
