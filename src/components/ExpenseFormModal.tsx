import React, { useEffect, useState } from 'react';
import {
  ArrowLeftRight,
  Check,
  Receipt,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { createExpense, updateExpense } from '../services/firestoreService';
import { COUPLE_ID } from '../config/coupleConfig';
import type { Expense, MovementType } from '../types/domain';
import { computeSharedSplit } from '../utils/balance';
import {
  centsToInputString,
  formatEuroCents,
  getTodayDateString,
  parseEuroInputToCents,
} from '../utils/formatters';
import { Avatar } from './Avatar';
import { CategoryIcon } from './CategoryIcon';

interface ExpenseFormModalProps {
  open: boolean;
  editingExpense: Expense | null;
  onClose: () => void;
}

export function ExpenseFormModal({
  open,
  editingExpense,
  onClose,
}: ExpenseFormModalProps) {
  const { user } = useAuth();
  const { partnerPair, categories, isOnline } = useData();
  const { showToast } = useToast();

  const [type, setType] = useState<MovementType>('shared');
  const [description, setDescription] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [paidBy, setPaidBy] = useState('');
  const [categoryId, setCategoryId] = useState<string>('');
  const [splitPercentage, setSplitPercentage] = useState(50);
  const [showSplitOptions, setShowSplitOptions] = useState(false);
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSubmitting(false);

    if (editingExpense) {
      setType(editingExpense.type);
      setDescription(editingExpense.description);
      setAmountInput(centsToInputString(editingExpense.amount));
      setDate(editingExpense.date);
      setPaidBy(editingExpense.paidBy);
      setCategoryId(
        editingExpense.categoryId ?? categories[0]?.id ?? ''
      );
      setSplitPercentage(editingExpense.splitPercentage ?? 50);
      setShowSplitOptions(
        editingExpense.type === 'shared' &&
          editingExpense.splitPercentage !== 50
      );
      setNotes(editingExpense.notes ?? '');
    } else {
      setType('shared');
      setDescription('');
      setAmountInput('');
      setDate(getTodayDateString());
      setPaidBy(user?.uid ?? partnerPair[0].uid);
      setCategoryId(categories[0]?.id ?? '');
      setSplitPercentage(50);
      setShowSplitOptions(false);
      setNotes('');
    }
  }, [open, editingExpense, user?.uid, partnerPair, categories]);

  if (!open) return null;

  const parsedCents = parseEuroInputToCents(amountInput);
  const partnerOfPayer =
    partnerPair.find((m) => m.uid !== paidBy) ?? partnerPair[1];
  const payerMember =
    partnerPair.find((m) => m.uid === paidBy) ?? partnerPair[0];
  const previewSplit =
    parsedCents && type === 'shared'
      ? computeSharedSplit(parsedCents, splitPercentage)
      : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;

    if (!isOnline) {
      setError(
        'Sin conexión a internet. Conéctate para guardar el movimiento.'
      );
      return;
    }

    if (!user) return;

    const cleanDescription = description.trim();
    if (!cleanDescription) {
      setError('Escribe un concepto o descripción.');
      return;
    }

    if (!parsedCents) {
      setError('Introduce un importe válido mayor que 0 € (ej: 24,50).');
      return;
    }

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError('Selecciona una fecha válida.');
      return;
    }

    if (payerMember.isPlaceholder) {
      setError(
        'Tu pareja aún no ha iniciado sesión en la aplicación por primera vez.'
      );
      return;
    }

    if (type === 'shared' && !categoryId) {
      setError('Selecciona una categoría para el gasto compartido.');
      return;
    }

    if (type === 'transfer' && partnerOfPayer.isPlaceholder) {
      setError(
        'Tu pareja debe iniciar sesión al menos una vez para registrar pagos directos entre ambos.'
      );
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      if (editingExpense) {
        await updateExpense(editingExpense.id, {
          description: cleanDescription,
          amount: parsedCents,
          date,
          categoryId: type === 'shared' ? categoryId : null,
          paidBy,
          receivedBy: type === 'transfer' ? partnerOfPayer.uid : null,
          type,
          splitPercentage: type === 'shared' ? splitPercentage : 0,
          notes,
        });
        showToast('Movimiento actualizado correctamente.', 'success');
      } else {
        await createExpense({
          coupleId: COUPLE_ID,
          description: cleanDescription,
          amount: parsedCents,
          date,
          categoryId: type === 'shared' ? categoryId : null,
          paidBy,
          receivedBy: type === 'transfer' ? partnerOfPayer.uid : null,
          type,
          splitPercentage: type === 'shared' ? splitPercentage : 0,
          notes,
          createdBy: user.uid,
        });
        showToast(
          type === 'shared'
            ? 'Gasto compartido guardado.'
            : 'Pago entre personas registrado.',
          'success'
        );
      }
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo guardar el movimiento. Inténtalo de nuevo.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={editingExpense ? 'Editar movimiento' : 'Nuevo movimiento'}
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="animate-sheet-up max-h-[92dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-slate-900 sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              {editingExpense ? 'Editar movimiento' : 'Nuevo movimiento'}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Sincronizado al instante entre los dos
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
          {/* Selector de Tipo A vs Tipo B */}
          <div className="grid grid-cols-2 gap-2 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800">
            <button
              type="button"
              onClick={() => setType('shared')}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
                type === 'shared'
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <Receipt className="h-4 w-4" />
              Gasto compartido
            </button>
            <button
              type="button"
              onClick={() => setType('transfer')}
              className={`flex items-center justify-center gap-2 rounded-xl py-2.5 text-xs font-semibold transition ${
                type === 'transfer'
                  ? 'bg-sky-600 text-white shadow-sm'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-300'
              }`}
            >
              <ArrowLeftRight className="h-4 w-4" />
              Pago entre nosotros
            </button>
          </div>

          {type === 'transfer' && (
            <div className="rounded-2xl border border-sky-200 bg-sky-50/70 px-3.5 py-2.5 text-xs text-sky-900 dark:border-sky-900/60 dark:bg-sky-950/40 dark:text-sky-200">
              Transferencia directa entre vosotros. Actualiza el balance pero{' '}
              <strong>no</strong> suma como gasto mensual ni en categorías.
            </div>
          )}

          {/* Importe grande cómodo para móvil */}
          <div>
            <label
              htmlFor="expense-amount"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Importe (€)
            </label>
            <div className="relative">
              <input
                id="expense-amount"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                required
                className="tabular-nums w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-12 text-2xl font-bold text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xl font-bold text-slate-400">
                €
              </span>
            </div>
            {previewSplit && (
              <p className="mt-1.5 text-xs text-slate-500 dark:text-slate-400">
                Reparto ({splitPercentage}/{100 - splitPercentage}):{' '}
                <strong className="text-slate-700 dark:text-slate-200">
                  {payerMember.displayName}
                </strong>{' '}
                {formatEuroCents(previewSplit.payerShareCents)} ·{' '}
                <strong className="text-slate-700 dark:text-slate-200">
                  {partnerOfPayer.displayName}
                </strong>{' '}
                {formatEuroCents(previewSplit.partnerShareCents)}
              </p>
            )}
          </div>

          {/* Concepto */}
          <div>
            <label
              htmlFor="expense-desc"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Concepto
            </label>
            <input
              id="expense-desc"
              type="text"
              maxLength={140}
              placeholder={
                type === 'shared'
                  ? 'Ej: Compra semanal Mercadona'
                  : 'Ej: Bizum cena del viernes'
              }
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/15 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          {/* Pagador y Fecha */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                {type === 'shared' ? 'Pagado por' : 'Quién paga'}
              </span>
              <div className="grid grid-cols-2 gap-2">
                {partnerPair.map((member, idx) => {
                  const selected = paidBy === member.uid;
                  return (
                    <button
                      key={member.uid}
                      type="button"
                      disabled={member.isPlaceholder}
                      onClick={() => setPaidBy(member.uid)}
                      title={
                        member.isPlaceholder
                          ? 'Pendiente de primer inicio de sesión'
                          : member.displayName
                      }
                      className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-50 ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-900 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-200'
                          : 'border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                      }`}
                    >
                      <Avatar
                        name={member.displayName}
                        photoURL={member.photoURL}
                        size="xs"
                        tone={idx === 0 ? 'emerald' : 'sky'}
                      />
                      <span className="truncate">{member.displayName}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <label
                htmlFor="expense-date"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                Fecha
              </label>
              <input
                id="expense-date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
                required
                className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
              />
            </div>
          </div>

          {type === 'transfer' && (
            <div className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs dark:border-slate-800 dark:bg-slate-800/60">
              <span className="text-slate-500 dark:text-slate-400">
                Recibe el pago:
              </span>
              <span className="font-semibold text-slate-900 dark:text-slate-100">
                {partnerOfPayer.displayName}
              </span>
            </div>
          )}

          {/* Categorías (solo para gasto compartido) */}
          {type === 'shared' && (
            <div>
              <div className="mb-2 flex items-center justify-between">
                <span className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Categoría
                </span>
                <button
                  type="button"
                  onClick={() => setShowSplitOptions((v) => !v)}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  <SlidersHorizontal className="h-3.5 w-3.5" />
                  Reparto {splitPercentage}/{100 - splitPercentage}
                </button>
              </div>

              {showSplitOptions && (
                <div className="mb-3 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-700 dark:bg-slate-800/70">
                  <div className="mb-2 flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-700 dark:text-slate-300">
                      Porcentaje que asume {payerMember.displayName}
                    </span>
                    <span className="tabular-nums font-bold text-emerald-700 dark:text-emerald-400">
                      {splitPercentage}% / {100 - splitPercentage}%
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={splitPercentage}
                    onChange={(e) => setSplitPercentage(Number(e.target.value))}
                    className="w-full accent-emerald-600"
                  />
                  <div className="mt-2 flex gap-2">
                    {[50, 60, 70, 100].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setSplitPercentage(pct)}
                        className={`flex-1 rounded-xl py-1 text-xs font-semibold ${
                          splitPercentage === pct
                            ? 'bg-emerald-600 text-white'
                            : 'bg-white text-slate-600 dark:bg-slate-900 dark:text-slate-300'
                        }`}
                      >
                        {pct}/{100 - pct}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {categories.map((cat) => {
                  const selected = categoryId === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setCategoryId(cat.id)}
                      className={`flex items-center gap-2 rounded-2xl border px-3 py-2.5 text-left text-xs font-medium transition ${
                        selected
                          ? 'border-emerald-600 bg-emerald-50 text-emerald-950 ring-2 ring-emerald-500/20 dark:border-emerald-500 dark:bg-emerald-950/50 dark:text-emerald-100'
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
          )}

          {/* Notas opcionales */}
          <div>
            <label
              htmlFor="expense-notes"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Notas (opcional)
            </label>
            <textarea
              id="expense-notes"
              rows={2}
              maxLength={500}
              placeholder="Detalles adicionales, ticket, motivo..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full resize-none rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none transition focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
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
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-700 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition hover:brightness-105 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Check className="h-5 w-5" />
            {submitting
              ? 'Guardando...'
              : editingExpense
                ? 'Guardar cambios'
                : type === 'shared'
                  ? 'Registrar gasto compartido'
                  : 'Registrar pago'}
          </button>
        </form>
      </div>
    </div>
  );
}
