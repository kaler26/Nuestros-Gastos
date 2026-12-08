import React, { useEffect, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarClock,
  Check,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import {
  PERSONAL_EXPENSE_CATEGORIES,
  PERSONAL_INCOME_CATEGORIES,
} from '../constants/personalCategories';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import {
  createPersonalMovement,
  updatePersonalMovement,
} from '../services/firestoreService';
import type {
  PersonalCostType,
  PersonalMovement,
  PersonalMovementKind,
} from '../types/domain';
import {
  centsToInputString,
  getTodayDateString,
  parseEuroInputToCents,
} from '../utils/formatters';
import { CategoryIcon } from './CategoryIcon';

interface PersonalMovementModalProps {
  open: boolean;
  editingMovement: PersonalMovement | null;
  onClose: () => void;
}

export function PersonalMovementModal({
  open,
  editingMovement,
  onClose,
}: PersonalMovementModalProps) {
  const { user } = useAuth();
  const { isOnline } = useData();
  const { showToast } = useToast();

  const [kind, setKind] = useState<PersonalMovementKind>('expense');
  const [costType, setCostType] = useState<PersonalCostType>('variable');
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [categoryId, setCategoryId] = useState(
    PERSONAL_EXPENSE_CATEGORIES[0].id
  );
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSubmitting(false);

    if (editingMovement) {
      setKind(editingMovement.kind);
      setCostType(editingMovement.costType ?? 'variable');
      setDescription(editingMovement.description);
      setAmountInput(centsToInputString(editingMovement.amount));
      setDate(editingMovement.date);
      setCategoryId(editingMovement.categoryId);
      setNotes(editingMovement.notes ?? '');
    } else {
      setKind('expense');
      setCostType('variable');
      setDescription('');
      setAmountInput('');
      setDate(getTodayDateString());
      setCategoryId(PERSONAL_EXPENSE_CATEGORIES[1].id);
      setNotes('');
    }
  }, [open, editingMovement]);

  if (!open) return null;

  const activeCategories =
    kind === 'income' ? PERSONAL_INCOME_CATEGORIES : PERSONAL_EXPENSE_CATEGORIES;

  const handleKindChange = (nextKind: PersonalMovementKind) => {
    setKind(nextKind);
    const list =
      nextKind === 'income'
        ? PERSONAL_INCOME_CATEGORIES
        : PERSONAL_EXPENSE_CATEGORIES;
    if (!list.some((c) => c.id === categoryId)) {
      setCategoryId(list[0].id);
    }
  };

  const parsedCents = parseEuroInputToCents(amountInput);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !user) return;

    if (!isOnline) {
      setError('Sin conexión a internet. Conéctate para guardar cambios.');
      return;
    }

    const cleanDesc = description.trim();
    if (!cleanDesc) {
      setError('Escribe un concepto o descripción.');
      return;
    }

    if (!parsedCents) {
      setError('Introduce un importe válido mayor que 0 € (ej: 25,00).');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Selecciona una fecha válida.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (editingMovement) {
        await updatePersonalMovement(editingMovement.id, {
          kind,
          costType: kind === 'income' ? null : costType,
          description: cleanDesc,
          amount: parsedCents,
          date,
          categoryId,
          notes,
        });
        showToast('Movimiento personal actualizado.', 'success');
      } else {
        await createPersonalMovement({
          ownerUid: user.uid,
          kind,
          costType: kind === 'income' ? null : costType,
          description: cleanDesc,
          amount: parsedCents,
          date,
          categoryId,
          notes,
        });
        showToast(
          kind === 'income'
            ? 'Ingreso personal guardado.'
            : 'Gasto personal guardado.',
          'success'
        );
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el movimiento personal.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={
        editingMovement
          ? 'Editar movimiento personal'
          : 'Nuevo movimiento personal'
      }
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="animate-sheet-up max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-slate-900 sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {editingMovement
                ? 'Editar movimiento personal'
                : 'Nuevo movimiento personal'}
            </h2>
            <p className="flex items-center gap-1 text-xs text-violet-600 dark:text-violet-300">
              <Lock className="h-3 w-3" />
              Privado: solo visible para tu cuenta
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Cerrar formulario"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Tipo: Gasto propio vs Ingreso */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => handleKindChange('expense')}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
                kind === 'expense'
                  ? 'bg-violet-500 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <ArrowUpRight className="h-4 w-4" />
              Gasto propio
            </button>
            <button
              type="button"
              onClick={() => handleKindChange('income')}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
                kind === 'income'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <ArrowDownLeft className="h-4 w-4" />
              Ingreso
            </button>
          </div>

          {/* Fijo vs Variable (solo si es gasto) */}
          {kind === 'expense' && (
            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                Naturaleza del gasto
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setCostType('fixed')}
                  className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-semibold transition ${
                    costType === 'fixed'
                      ? 'border-violet-500 bg-violet-50 text-violet-900 dark:border-violet-400 dark:bg-violet-950/50 dark:text-violet-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <CalendarClock className="h-4 w-4" />
                  Gasto fijo
                </button>
                <button
                  type="button"
                  onClick={() => setCostType('variable')}
                  className={`flex items-center justify-center gap-1.5 rounded-2xl border py-2.5 text-xs font-semibold transition ${
                    costType === 'variable'
                      ? 'border-violet-500 bg-violet-50 text-violet-900 dark:border-violet-400 dark:bg-violet-950/50 dark:text-violet-200'
                      : 'border-slate-200 bg-slate-50 text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <Sparkles className="h-4 w-4" />
                  Gasto variable
                </button>
              </div>
            </div>
          )}

          {/* Importe */}
          <div>
            <label
              htmlFor="personal-amount"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Importe (€)
            </label>
            <div className="relative">
              <input
                id="personal-amount"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                required
                className="tabular-nums w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-12 text-2xl font-bold text-slate-900 outline-none transition focus:border-violet-400 focus:bg-white focus:ring-4 focus:ring-violet-400/20 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xl font-bold text-slate-400">
                €
              </span>
            </div>
          </div>

          {/* Concepto y Fecha */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="personal-desc"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                Concepto
              </label>
              <input
                id="personal-desc"
                type="text"
                maxLength={140}
                placeholder={
                  kind === 'income'
                    ? 'Ej: Nómina diciembre'
                    : costType === 'fixed'
                      ? 'Ej: Gimnasio / Tarifa móvil'
                      : 'Ej: Zapatillas / Café'
                }
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                required
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-violet-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
              />
            </div>

            <div>
              <label
                htmlFor="personal-date"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                Fecha
              </label>
              <input
                id="personal-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-violet-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
              />
            </div>
          </div>

          {/* Categoría */}
          <div>
            <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Categoría
            </span>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
              {activeCategories.map((cat) => {
                const selected = categoryId === cat.id;
                return (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => setCategoryId(cat.id)}
                    className={`flex items-center gap-2 rounded-2xl border px-3 py-2 text-left text-xs font-medium transition ${
                      selected
                        ? 'border-violet-500 bg-violet-50 text-violet-950 ring-2 ring-violet-400/25 dark:border-violet-400 dark:bg-violet-950/50 dark:text-violet-100'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300'
                    }`}
                  >
                    <span
                      className="flex h-7 w-7 shrink-0 items-center justify-center rounded-xl"
                      style={{
                        backgroundColor: `${cat.color}1F`,
                        color: cat.color,
                      }}
                    >
                      <CategoryIcon name={cat.icon} className="h-4 w-4" />
                    </span>
                    <span className="line-clamp-2 leading-tight">
                      {cat.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Notas */}
          <div>
            <label
              htmlFor="personal-notes"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Notas (opcional)
            </label>
            <textarea
              id="personal-notes"
              rows={2}
              maxLength={500}
              placeholder="Anotación privada..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-violet-400 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-2xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/50 dark:text-rose-200"
            >
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !isOnline}
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-violet-400 to-violet-500 py-3.5 text-sm font-bold text-white shadow-md shadow-violet-500/25 transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Check className="h-5 w-5" />
            {submitting
              ? 'Guardando...'
              : editingMovement
                ? 'Guardar cambios'
                : kind === 'income'
                  ? 'Registrar ingreso personal'
                  : 'Registrar gasto personal'}
          </button>
        </form>
      </div>
    </div>
  );
}
