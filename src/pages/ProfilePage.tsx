import React, { useState } from 'react';
import {
  Check,
  Info,
  LogOut,
  Monitor,
  Moon,
  Pencil,
  Plus,
  ShieldCheck,
  Sun,
  Tag,
  Trash2,
} from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { CategoryIcon } from '../components/CategoryIcon';
import { ALLOWED_EMAILS, COUPLE_ID } from '../config/coupleConfig';
import {
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
} from '../constants/categories';
import { useAuth } from '../context/AuthContext';
import { useData } from '../context/DataContext';
import { useTheme, type ThemePreference } from '../context/ThemeContext';
import { useToast } from '../context/ToastContext';
import {
  createCategory,
  deleteCategory,
  updateCategory,
  updateCoupleName,
} from '../services/firestoreService';
import type { Category } from '../types/domain';

export function ProfilePage() {
  const { user, logout } = useAuth();
  const { workspace, partnerPair, categories, isOnline } = useData();
  const { preference, setPreference } = useTheme();
  const { showToast } = useToast();

  const [coupleName, setCoupleName] = useState(
    workspace?.name ?? 'Nuestros Gastos'
  );
  const [editingName, setEditingName] = useState(false);

  const [catFormOpen, setCatFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [catName, setCatName] = useState('');
  const [catIcon, setCatIcon] = useState<string>(CATEGORY_ICON_OPTIONS[0]);
  const [catColor, setCatColor] = useState<string>(CATEGORY_COLOR_OPTIONS[0]);
  const [savingCat, setSavingCat] = useState(false);

  const handleSaveCoupleName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!coupleName.trim()) return;
    try {
      await updateCoupleName(COUPLE_ID, coupleName);
      setEditingName(false);
      showToast('Nombre del espacio actualizado.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'No se pudo actualizar.',
        'error'
      );
    }
  };

  const openNewCategory = () => {
    setEditingCategory(null);
    setCatName('');
    setCatIcon('coffee');
    setCatColor(CATEGORY_COLOR_OPTIONS[0]);
    setCatFormOpen(true);
  };

  const openEditCategory = (cat: Category) => {
    setEditingCategory(cat);
    setCatName(cat.name);
    setCatIcon(cat.icon);
    setCatColor(cat.color);
    setCatFormOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim() || !user || savingCat) return;
    setSavingCat(true);
    try {
      if (editingCategory) {
        await updateCategory(editingCategory.id, {
          name: catName,
          icon: catIcon,
          color: catColor,
          order: editingCategory.order,
        });
        showToast('Categoría actualizada.', 'success');
      } else {
        await createCategory({
          coupleId: COUPLE_ID,
          name: catName,
          icon: catIcon,
          color: catColor,
          order: categories.length + 1,
          createdBy: user.uid,
        });
        showToast('Categoría creada.', 'success');
      }
      setCatFormOpen(false);
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al guardar categoría.',
        'error'
      );
    } finally {
      setSavingCat(false);
    }
  };

  const handleDeleteCategory = async (cat: Category) => {
    try {
      await deleteCategory(cat.id);
      showToast('Categoría eliminada.', 'success');
    } catch (err) {
      showToast(
        err instanceof Error ? err.message : 'Error al eliminar categoría.',
        'error'
      );
    }
  };

  const themeOptions: {
    value: ThemePreference;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
  }[] = [
    { value: 'light', label: 'Claro', icon: Sun },
    { value: 'dark', label: 'Oscuro', icon: Moon },
    { value: 'system', label: 'Sistema', icon: Monitor },
  ];

  return (
    <div className="space-y-5">
      {/* Integrantes de la pareja */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-4 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Pareja e integrantes
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {workspace?.name || 'Nuestros Gastos'}
            </p>
          </div>
          <button
            type="button"
            disabled={!isOnline}
            onClick={() => {
              setCoupleName(workspace?.name ?? 'Nuestros Gastos');
              setEditingName((v) => !v);
            }}
            className="inline-flex items-center gap-1 rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-200 disabled:opacity-50 dark:bg-slate-800 dark:text-slate-300"
          >
            <Pencil className="h-3.5 w-3.5" />
            Renombrar
          </button>
        </div>

        {editingName && (
          <form onSubmit={handleSaveCoupleName} className="mb-4 flex gap-2">
            <input
              type="text"
              maxLength={80}
              value={coupleName}
              onChange={(e) => setCoupleName(e.target.value)}
              className="flex-1 rounded-2xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm dark:border-slate-700 dark:bg-slate-800"
            />
            <button
              type="submit"
              disabled={!isOnline}
              className="rounded-2xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white"
            >
              Guardar
            </button>
          </form>
        )}

        <div className="space-y-3">
          {partnerPair.map((member, idx) => {
            const isMe = member.uid === user?.uid;
            return (
              <div
                key={member.uid}
                className="flex items-center gap-3 rounded-2xl bg-slate-50 p-3 dark:bg-slate-800/60"
              >
                <Avatar
                  name={member.displayName}
                  photoURL={member.photoURL}
                  size="md"
                  tone={idx === 0 ? 'emerald' : 'sky'}
                />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate text-sm font-bold text-slate-900 dark:text-slate-100">
                      {member.displayName}
                    </span>
                    {isMe && (
                      <span className="rounded-full bg-emerald-600/15 px-2 py-0.5 text-[10px] font-bold text-emerald-700 dark:text-emerald-300">
                        Tú
                      </span>
                    )}
                    {member.isPlaceholder && (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                        Pendiente de 1.º acceso
                      </span>
                    )}
                  </div>
                  <p className="truncate text-xs text-slate-500 dark:text-slate-400">
                    {member.email}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Cuentas autorizadas */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center gap-2">
          <ShieldCheck className="h-5 w-5 text-emerald-600 dark:text-emerald-400" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Cuentas Gmail autorizadas
          </h2>
        </div>
        <p className="mb-3 text-xs text-slate-500 dark:text-slate-400">
          Solo estas dos cuentas pueden acceder a la aplicación y leer o
          escribir en Firestore:
        </p>
        <ul className="space-y-2">
          {ALLOWED_EMAILS.map((email) => (
            <li
              key={email}
              className="flex items-center justify-between rounded-2xl border border-emerald-200/70 bg-emerald-50/50 px-3.5 py-2.5 text-xs font-medium text-emerald-950 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200"
            >
              <span className="truncate">{email}</span>
              <Check className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
            </li>
          ))}
        </ul>
      </section>

      {/* Apariencia */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <h2 className="mb-3 text-sm font-bold text-slate-900 dark:text-slate-100">
          Apariencia
        </h2>
        <div className="grid grid-cols-3 gap-2 rounded-2xl bg-slate-100 p-1.5 dark:bg-slate-800">
          {themeOptions.map((opt) => {
            const Icon = opt.icon;
            const selected = preference === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setPreference(opt.value)}
                className={`flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-xs font-semibold transition ${
                  selected
                    ? 'bg-white text-slate-900 shadow-xs dark:bg-slate-900 dark:text-slate-100'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                <Icon className="h-4 w-4" />
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Categorías */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Tag className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
              Categorías ({categories.length})
            </h2>
          </div>
          <button
            type="button"
            disabled={!isOnline}
            onClick={openNewCategory}
            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            Nueva
          </button>
        </div>

        {catFormOpen && (
          <form
            onSubmit={handleSaveCategory}
            className="mb-4 space-y-3 rounded-2xl border border-emerald-200 bg-emerald-50/40 p-3.5 dark:border-emerald-900/60 dark:bg-emerald-950/20"
          >
            <input
              type="text"
              maxLength={50}
              required
              placeholder="Nombre de la categoría"
              value={catName}
              onChange={(e) => setCatName(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium dark:border-slate-700 dark:bg-slate-900"
            />
            <div className="flex flex-wrap gap-1.5">
              {CATEGORY_ICON_OPTIONS.map((ic) => (
                <button
                  key={ic}
                  type="button"
                  onClick={() => setCatIcon(ic)}
                  className={`flex h-8 w-8 items-center justify-center rounded-xl border ${
                    catIcon === ic
                      ? 'border-emerald-600 bg-emerald-100 text-emerald-800 dark:bg-emerald-900 dark:text-emerald-200'
                      : 'border-slate-200 bg-white text-slate-600 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300'
                  }`}
                >
                  <CategoryIcon name={ic} className="h-4 w-4" />
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2">
              {CATEGORY_COLOR_OPTIONS.map((col) => (
                <button
                  key={col}
                  type="button"
                  onClick={() => setCatColor(col)}
                  aria-label={`Color ${col}`}
                  className={`h-6 w-6 rounded-full transition ${
                    catColor === col ? 'ring-2 ring-slate-900 ring-offset-2 dark:ring-white' : ''
                  }`}
                  style={{ backgroundColor: col }}
                />
              ))}
            </div>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCatFormOpen(false)}
                className="rounded-xl bg-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 dark:bg-slate-800 dark:text-slate-300"
              >
                Cancelar
              </button>
              <button
                type="submit"
                disabled={savingCat || !isOnline}
                className="rounded-xl bg-emerald-600 px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                {editingCategory ? 'Actualizar' : 'Crear'}
              </button>
            </div>
          </form>
        )}

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {categories.map((cat) => (
            <div
              key={cat.id}
              className="flex items-center justify-between gap-2 rounded-2xl border border-slate-100 bg-slate-50/70 px-3 py-2 dark:border-slate-800 dark:bg-slate-800/50"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <span
                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl"
                  style={{
                    backgroundColor: `${cat.color}20`,
                    color: cat.color,
                  }}
                >
                  <CategoryIcon name={cat.icon} className="h-4 w-4" />
                </span>
                <span className="truncate text-xs font-semibold text-slate-800 dark:text-slate-200">
                  {cat.name}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  disabled={!isOnline}
                  onClick={() => openEditCategory(cat)}
                  aria-label={`Editar ${cat.name}`}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-200 hover:text-slate-700 dark:hover:bg-slate-700"
                >
                  <Pencil className="h-3.5 w-3.5" />
                </button>
                {!cat.isDefault && (
                  <button
                    type="button"
                    disabled={!isOnline}
                    onClick={() => void handleDeleteCategory(cat)}
                    aria-label={`Eliminar ${cat.name}`}
                    className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-100 hover:text-rose-700 dark:hover:bg-rose-950"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Información de la aplicación */}
      <section className="rounded-3xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-2">
          <Info className="h-4 w-4 text-sky-600 dark:text-sky-400" />
          <h2 className="text-sm font-bold text-slate-900 dark:text-slate-100">
            Información de la aplicación
          </h2>
        </div>
        <p className="mt-2 text-xs leading-relaxed text-slate-500 dark:text-slate-400">
          <strong>Nuestros Gastos</strong> v1.0.0 · PWA privada con
          sincronización en tiempo real mediante Cloud Firestore y
          autenticación exclusiva para dos cuentas Google.
        </p>
      </section>

      {/* Cerrar sesión */}
      <button
        type="button"
        onClick={() => void logout()}
        className="flex w-full items-center justify-center gap-2 rounded-2xl border border-rose-200 bg-rose-50 py-3.5 text-sm font-bold text-rose-700 transition hover:bg-rose-100 active:scale-[0.99] dark:border-rose-900/60 dark:bg-rose-950/40 dark:text-rose-300"
      >
        <LogOut className="h-4 w-4" />
        Cerrar sesión
      </button>
    </div>
  );
}
