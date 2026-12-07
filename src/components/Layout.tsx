import React from 'react';
import { NavLink } from 'react-router-dom';
import {
  BarChart3,
  Home,
  ListOrdered,
  Moon,
  Plus,
  Sun,
  User,
  WifiOff,
} from 'lucide-react';
import { useTheme } from '../context/ThemeContext';
import { useData } from '../context/DataContext';
import { AppLogo } from './AppLogo';

interface LayoutProps {
  children: React.ReactNode;
  onAddExpense: () => void;
}

export function Layout({ children, onAddExpense }: LayoutProps) {
  const { resolvedTheme, toggleTheme } = useTheme();
  const { workspace, isOnline, syncError } = useData();

  return (
    <div className="min-h-[100dvh] bg-[#f6f8f7] text-slate-900 transition-colors dark:bg-[#090d16] dark:text-slate-100">
      {/* Cabecera superior compacta */}
      <header className="sticky top-0 z-30 border-b border-slate-200/70 bg-white/85 backdrop-blur-lg dark:border-slate-800/80 dark:bg-slate-950/85 safe-top">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 pb-3 pt-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-600 to-emerald-700 text-white shadow-sm shadow-emerald-600/25">
              <AppLogo className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-base font-bold leading-tight tracking-tight">
                {workspace?.name || 'Nuestros Gastos'}
              </h1>
              <p className="text-[11px] font-medium text-emerald-700 dark:text-emerald-400">
                Espacio privado en pareja
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={
              resolvedTheme === 'dark'
                ? 'Cambiar a modo claro'
                : 'Cambiar a modo oscuro'
            }
            className="flex h-10 w-10 items-center justify-center rounded-2xl border border-slate-200/80 bg-slate-50 text-slate-700 transition hover:bg-slate-100 active:scale-95 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {resolvedTheme === 'dark' ? (
              <Sun className="h-5 w-5" />
            ) : (
              <Moon className="h-5 w-5" />
            )}
          </button>
        </div>

        {/* Aviso offline o de error de sincronización */}
        {!isOnline && (
          <div className="border-t border-amber-200 bg-amber-50 px-4 py-2 text-xs font-medium text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/70 dark:text-amber-200">
            <div className="mx-auto flex max-w-3xl items-center gap-2">
              <WifiOff className="h-4 w-4 shrink-0" />
              <span>
                Sin conexión. Modo solo lectura para proteger tus datos hasta recuperar internet.
              </span>
            </div>
          </div>
        )}

        {isOnline && syncError && (
          <div className="border-t border-rose-200 bg-rose-50 px-4 py-2 text-xs font-medium text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/70 dark:text-rose-200">
            <div className="mx-auto max-w-3xl">{syncError}</div>
          </div>
        )}
      </header>

      {/* Contenido principal */}
      <main className="mx-auto max-w-3xl px-4 pb-28 pt-5">{children}</main>

      {/* Barra de navegación inferior móvil con botón central destacado */}
      <nav
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-slate-200/80 bg-white/95 backdrop-blur-lg dark:border-slate-800/80 dark:bg-slate-950/95 safe-bottom"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-5 items-center px-2 pt-1.5">
          <NavLink
            to="/"
            end
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-2xl py-1.5 text-[11px] font-semibold transition ${
                isActive
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`
            }
          >
            <Home className="h-5 w-5" />
            <span>Inicio</span>
          </NavLink>

          <NavLink
            to="/movimientos"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-2xl py-1.5 text-[11px] font-semibold transition ${
                isActive
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`
            }
          >
            <ListOrdered className="h-5 w-5" />
            <span>Movimientos</span>
          </NavLink>

          {/* Botón central destacado para añadir gasto */}
          <div className="flex justify-center">
            <button
              type="button"
              onClick={onAddExpense}
              aria-label="Añadir gasto o pago"
              className="-mt-6 flex h-14 w-14 items-center justify-center rounded-full bg-gradient-to-br from-emerald-600 to-emerald-700 text-white shadow-lg shadow-emerald-600/35 ring-4 ring-[#f6f8f7] transition hover:brightness-105 active:scale-95 dark:ring-[#090d16]"
            >
              <Plus className="h-7 w-7 stroke-[2.5]" />
            </button>
          </div>

          <NavLink
            to="/estadisticas"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-2xl py-1.5 text-[11px] font-semibold transition ${
                isActive
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`
            }
          >
            <BarChart3 className="h-5 w-5" />
            <span>Estadísticas</span>
          </NavLink>

          <NavLink
            to="/perfil"
            className={({ isActive }) =>
              `flex flex-col items-center gap-1 rounded-2xl py-1.5 text-[11px] font-semibold transition ${
                isActive
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-slate-500 hover:text-slate-800 dark:text-slate-400 dark:hover:text-slate-200'
              }`
            }
          >
            <User className="h-5 w-5" />
            <span>Perfil</span>
          </NavLink>
        </div>
      </nav>
    </div>
  );
}
