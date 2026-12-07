import { useState } from 'react';
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Pencil,
  Trash2,
  UserCheck,
} from 'lucide-react';
import { useData } from '../context/DataContext';
import type { Expense, Settlement, TimelineItem } from '../types/domain';
import { computeSharedSplit } from '../utils/balance';
import { formatDateES, formatEuroCents } from '../utils/formatters';
import { Avatar } from './Avatar';
import { CategoryIcon } from './CategoryIcon';

interface MovementCardProps {
  item: TimelineItem;
  onEditExpense?: (expense: Expense) => void;
  onDeleteExpense?: (expense: Expense) => void;
  onDeleteSettlement?: (settlement: Settlement) => void;
  disabled?: boolean;
}

export function MovementCard({
  item,
  onEditExpense,
  onDeleteExpense,
  onDeleteSettlement,
  disabled = false,
}: MovementCardProps) {
  const { partnerPair, getMemberByUid, getCategoryById } = useData();
  const [expanded, setExpanded] = useState(false);
  const [confirmingDelete, setConfirmingDelete] = useState(false);

  const getTone = (uid: string): 'emerald' | 'sky' =>
    uid === partnerPair[0].uid ? 'emerald' : 'sky';

  if (item.kind === 'settlement') {
    const s = item.settlement;
    const fromMember = getMemberByUid(s.fromUid);
    const toMember = getMemberByUid(s.toUid);
    const creator = getMemberByUid(s.createdBy);

    return (
      <article className="overflow-hidden rounded-2xl border border-emerald-200/80 bg-emerald-50/60 shadow-xs transition-all dark:border-emerald-900/60 dark:bg-emerald-950/25">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex w-full items-center gap-3.5 p-3.5 text-left active:bg-emerald-100/50 dark:active:bg-emerald-900/30"
        >
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-xs dark:bg-emerald-500">
            <CheckCircle2 className="h-5 w-5" />
          </div>

          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
                Liquidación de deuda
              </span>
              <span className="rounded-full bg-emerald-600/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-emerald-800 dark:bg-emerald-400/15 dark:text-emerald-300">
                Liquidación
              </span>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-600 dark:text-slate-400">
              <span className="inline-flex items-center gap-1">
                <Avatar
                  name={fromMember?.displayName ?? 'Usuario'}
                  photoURL={fromMember?.photoURL}
                  size="xs"
                  tone={getTone(s.fromUid)}
                />
                <span>
                  {fromMember?.displayName ?? 'Usuario'} →{' '}
                  {toMember?.displayName ?? 'Pareja'}
                </span>
              </span>
              <span>·</span>
              <span>{formatDateES(s.date)}</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="tabular-nums text-base font-bold text-emerald-700 dark:text-emerald-400">
              {formatEuroCents(s.amount)}
            </span>
            {expanded ? (
              <ChevronUp className="h-4 w-4 text-slate-400" />
            ) : (
              <ChevronDown className="h-4 w-4 text-slate-400" />
            )}
          </div>
        </button>

        {expanded && (
          <div className="border-t border-emerald-200/70 bg-white/70 px-4 py-3 text-xs text-slate-600 dark:border-emerald-900/50 dark:bg-slate-900/50 dark:text-slate-300">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <UserCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                <span>
                  Registrado por{' '}
                  <strong className="font-medium text-slate-900 dark:text-slate-100">
                    {creator?.displayName ?? 'Usuario'}
                  </strong>
                </span>
              </div>
              <span>No computa como gasto de consumo</span>
            </div>

            {s.notes && (
              <p className="mt-2 rounded-xl bg-slate-100/80 px-3 py-2 text-slate-700 dark:bg-slate-800/80 dark:text-slate-300">
                {s.notes}
              </p>
            )}

            {onDeleteSettlement && (
              <div className="mt-3 flex justify-end gap-2">
                {!confirmingDelete ? (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => setConfirmingDelete(true)}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Eliminar
                  </button>
                ) : (
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                      ¿Eliminar liquidación?
                    </span>
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete(false)}
                      className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                    >
                      Cancelar
                    </button>
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => {
                        setConfirmingDelete(false);
                        onDeleteSettlement(s);
                      }}
                      className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                    >
                      Confirmar
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </article>
    );
  }

  const exp = item.expense;
  const payer = getMemberByUid(exp.paidBy);
  const receiver = exp.receivedBy ? getMemberByUid(exp.receivedBy) : undefined;
  const creator = getMemberByUid(exp.createdBy);
  const category = getCategoryById(exp.categoryId);
  const isTransfer = exp.type === 'transfer';
  const split = computeSharedSplit(exp.amount, exp.splitPercentage);

  return (
    <article
      className={`overflow-hidden rounded-2xl border shadow-xs transition-all ${
        isTransfer
          ? 'border-sky-200/80 bg-sky-50/50 dark:border-sky-900/60 dark:bg-sky-950/20'
          : 'border-slate-200/80 bg-white dark:border-slate-800 dark:bg-slate-900/85'
      }`}
    >
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full items-center gap-3.5 p-3.5 text-left active:bg-slate-50 dark:active:bg-slate-800/60"
      >
        {isTransfer ? (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-sky-600 text-white shadow-xs dark:bg-sky-500">
            <ArrowLeftRight className="h-5 w-5" />
          </div>
        ) : (
          <div
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: `${category?.color ?? '#64748B'}1A`,
              color: category?.color ?? '#64748B',
            }}
          >
            <CategoryIcon
              name={category?.icon ?? 'circle-ellipsis'}
              className="h-5 w-5"
            />
          </div>
        )}

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <span className="truncate text-sm font-semibold text-slate-900 dark:text-slate-100">
              {exp.description}
            </span>
            {isTransfer && (
              <span className="shrink-0 rounded-full bg-sky-600/15 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-sky-800 dark:bg-sky-400/15 dark:text-sky-300">
                Pago directo
              </span>
            )}
          </div>

          <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 dark:text-slate-400">
            <span className="inline-flex items-center gap-1.5">
              <Avatar
                name={payer?.displayName ?? 'Usuario'}
                photoURL={payer?.photoURL}
                size="xs"
                tone={getTone(exp.paidBy)}
              />
              <span className="font-medium text-slate-700 dark:text-slate-300">
                {isTransfer
                  ? `${payer?.displayName ?? 'Usuario'} → ${receiver?.displayName ?? 'Pareja'}`
                  : `Pagó ${payer?.displayName ?? 'Usuario'}`}
              </span>
            </span>
            <span>·</span>
            <span>{formatDateES(exp.date)}</span>
            {!isTransfer && category && (
              <>
                <span className="hidden sm:inline">·</span>
                <span className="hidden sm:inline">{category.name}</span>
              </>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="text-right">
            <div
              className={`tabular-nums text-base font-bold ${
                isTransfer
                  ? 'text-sky-700 dark:text-sky-300'
                  : 'text-slate-900 dark:text-slate-50'
              }`}
            >
              {formatEuroCents(exp.amount)}
            </div>
            {!isTransfer && (
              <div className="text-[11px] text-slate-400 dark:text-slate-500">
                {exp.splitPercentage}/{100 - exp.splitPercentage}
              </div>
            )}
          </div>
          {expanded ? (
            <ChevronUp className="h-4 w-4 text-slate-400" />
          ) : (
            <ChevronDown className="h-4 w-4 text-slate-400" />
          )}
        </div>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 bg-slate-50/70 px-4 py-3 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-950/40 dark:text-slate-300">
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <div>
              <span className="text-slate-400 dark:text-slate-500">Tipo: </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {isTransfer
                  ? 'Pago entre personas (no cuenta como consumo)'
                  : `Gasto compartido (${category?.name ?? 'Otros'})`}
              </span>
            </div>
            <div>
              <span className="text-slate-400 dark:text-slate-500">
                Registrado por:{' '}
              </span>
              <span className="font-medium text-slate-800 dark:text-slate-200">
                {creator?.displayName ?? 'Usuario'}
              </span>
            </div>
            {!isTransfer && (
              <div className="sm:col-span-2">
                <span className="text-slate-400 dark:text-slate-500">
                  Reparto:{' '}
                </span>
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {payer?.displayName ?? 'Pagador'} asume{' '}
                  {formatEuroCents(split.payerShareCents)} · Pareja asume{' '}
                  {formatEuroCents(split.partnerShareCents)}
                </span>
              </div>
            )}
          </div>

          {exp.notes && (
            <p className="mt-2.5 rounded-xl bg-white px-3 py-2 text-slate-700 shadow-2xs dark:bg-slate-900 dark:text-slate-300">
              {exp.notes}
            </p>
          )}

          {(onEditExpense || onDeleteExpense) && (
            <div className="mt-3 flex flex-wrap items-center justify-end gap-2">
              {!confirmingDelete ? (
                <>
                  {onEditExpense && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => onEditExpense(exp)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      Editar
                    </button>
                  )}
                  {onDeleteExpense && (
                    <button
                      type="button"
                      disabled={disabled}
                      onClick={() => setConfirmingDelete(true)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50 dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Eliminar
                    </button>
                  )}
                </>
              ) : (
                <div className="flex items-center gap-2">
                  <span className="text-xs font-medium text-rose-600 dark:text-rose-400">
                    ¿Eliminar movimiento?
                  </span>
                  <button
                    type="button"
                    onClick={() => setConfirmingDelete(false)}
                    className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 dark:bg-slate-800 dark:text-slate-300"
                  >
                    Cancelar
                  </button>
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={() => {
                      setConfirmingDelete(false);
                      onDeleteExpense?.(exp);
                    }}
                    className="rounded-xl bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
                  >
                    Confirmar
                  </button>
                </div>
              )}
            </div>
          )}
        </div>
      )}
    </article>
  );
}
