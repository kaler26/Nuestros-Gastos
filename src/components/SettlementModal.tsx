import React, { useEffect, useState } from 'react';
import { ArrowRight, CheckCircle2, X } from 'lucide-react';
import { COUPLE_ID } from '../config/coupleConfig';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useToast } from '../context/ToastContext';
import { createSettlement } from '../services/firestoreService';
import type { PairBalance } from '../types/domain';
import {
  centsToInputString,
  formatEuroCents,
  getTodayDateString,
  parseEuroInputToCents,
} from '../utils/formatters';
import { Avatar } from './Avatar';

interface SettlementModalProps {
  open: boolean;
  balance: PairBalance;
  onClose: () => void;
}

export function SettlementModal({
  open,
  balance,
  onClose,
}: SettlementModalProps) {
  const { user } = useAuth();
  const { partnerPair, getMemberByUid, isOnline } = useData();
  const { showToast } = useToast();

  const [fromUid, setFromUid] = useState('');
  const [toUid, setToUid] = useState('');
  const [amountInput, setAmountInput] = useState('');
  const [date, setDate] = useState(getTodayDateString());
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setSubmitting(false);
    setDate(getTodayDateString());
    setNotes('');

    const defaultFrom = balance.debtorUid ?? partnerPair[0].uid;
    const defaultTo =
      balance.creditorUid ??
      partnerPair.find((m) => m.uid !== defaultFrom)?.uid ??
      partnerPair[1].uid;

    setFromUid(defaultFrom);
    setToUid(defaultTo);
    setAmountInput(
      balance.amountOwedCents > 0
        ? centsToInputString(balance.amountOwedCents)
        : ''
    );
  }, [open, balance, partnerPair]);

  if (!open) return null;

  const fromMember = getMemberByUid(fromUid) ?? partnerPair[0];
  const toMember = getMemberByUid(toUid) ?? partnerPair[1];
  const parsedCents = parseEuroInputToCents(amountInput);

  // Calcular cómo quedaría el balance tras esta liquidación
  const resultingNetForA = (() => {
    if (!parsedCents) return balance.netCentsForA;
    if (fromUid === balance.uidB && toUid === balance.uidA) {
      return balance.netCentsForA - parsedCents;
    }
    if (fromUid === balance.uidA && toUid === balance.uidB) {
      return balance.netCentsForA + parsedCents;
    }
    return balance.netCentsForA;
  })();

  const handleSwap = () => {
    setFromUid(toUid);
    setToUid(fromUid);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting || !user) return;

    if (!isOnline) {
      setError('Sin conexión. Conéctate para registrar la liquidación.');
      return;
    }

    if (fromMember.isPlaceholder || toMember.isPlaceholder) {
      setError(
        'Ambos usuarios deben haber iniciado sesión al menos una vez para registrar una liquidación.'
      );
      return;
    }

    if (!parsedCents) {
      setError('Introduce un importe válido mayor que 0 €.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      await createSettlement({
        coupleId: COUPLE_ID,
        fromUid,
        toUid,
        amount: parsedCents,
        date,
        notes,
        createdBy: user.uid,
      });
      showToast('Liquidación registrada correctamente.', 'success');
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'No se pudo registrar la liquidación.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Liquidar cuentas"
      className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="animate-sheet-up w-full max-w-md rounded-t-3xl bg-white p-5 shadow-2xl dark:bg-slate-900 sm:rounded-3xl">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-slate-100">
              Liquidar cuentas
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Total o parcial · Se conserva en el historial
            </p>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Cerrar liquidación"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-slate-100 text-slate-600 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Dirección de pago */}
          <div className="flex items-center justify-between gap-2 rounded-2xl border border-slate-200 bg-slate-50 p-3 dark:border-slate-800 dark:bg-slate-800/60">
            <div className="flex min-w-0 flex-1 items-center gap-2">
              <Avatar
                name={fromMember.displayName}
                photoURL={fromMember.photoURL}
                size="sm"
                tone={fromUid === partnerPair[0].uid ? 'emerald' : 'sky'}
              />
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase text-slate-400">
                  Paga
                </div>
                <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                  {fromMember.displayName}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleSwap}
              title="Invertir dirección"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-emerald-700 shadow-xs ring-1 ring-slate-200 transition hover:bg-emerald-50 dark:bg-slate-900 dark:text-emerald-400 dark:ring-slate-700"
            >
              <ArrowRight className="h-4 w-4" />
            </button>

            <div className="flex min-w-0 flex-1 items-center justify-end gap-2 text-right">
              <div className="min-w-0">
                <div className="text-[10px] font-semibold uppercase text-slate-400">
                  Recibe
                </div>
                <div className="truncate text-xs font-bold text-slate-900 dark:text-slate-100">
                  {toMember.displayName}
                </div>
              </div>
              <Avatar
                name={toMember.displayName}
                photoURL={toMember.photoURL}
                size="sm"
                tone={toUid === partnerPair[0].uid ? 'emerald' : 'sky'}
              />
            </div>
          </div>

          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label
                htmlFor="settlement-amount"
                className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
              >
                Importe a liquidar (€)
              </label>
              {balance.amountOwedCents > 0 && (
                <button
                  type="button"
                  onClick={() =>
                    setAmountInput(centsToInputString(balance.amountOwedCents))
                  }
                  className="text-xs font-semibold text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  Total pendiente: {formatEuroCents(balance.amountOwedCents)}
                </button>
              )}
            </div>
            <div className="relative">
              <input
                id="settlement-amount"
                type="text"
                inputMode="decimal"
                placeholder="0,00"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                required
                className="tabular-nums w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3.5 pr-12 text-2xl font-bold text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
              />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-xl font-bold text-slate-400">
                €
              </span>
            </div>

            {parsedCents && (
              <p className="mt-1.5 text-xs text-slate-600 dark:text-slate-400">
                {resultingNetForA === 0 ? (
                  <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                    El saldo pendiente quedará a 0,00 € (en paz).
                  </span>
                ) : (
                  <span>
                    Saldo pendiente restante:{' '}
                    <strong>
                      {formatEuroCents(Math.abs(resultingNetForA))}
                    </strong>
                  </span>
                )}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="settlement-date"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Fecha de la transferencia
            </label>
            <input
              id="settlement-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm font-medium text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
            />
          </div>

          <div>
            <label
              htmlFor="settlement-notes"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400"
            >
              Nota (opcional)
            </label>
            <input
              id="settlement-notes"
              type="text"
              maxLength={500}
              placeholder="Ej: Transferencia bancaria o Bizum"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full rounded-2xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-sm text-slate-900 outline-none focus:border-emerald-500 focus:bg-white dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-900"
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
            className="flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-emerald-600 to-emerald-700 py-3.5 text-sm font-bold text-white shadow-md shadow-emerald-600/25 transition hover:brightness-105 disabled:opacity-60"
          >
            <CheckCircle2 className="h-5 w-5" />
            {submitting ? 'Registrando...' : 'Confirmar liquidación'}
          </button>
        </form>
      </div>
    </div>
  );
}
