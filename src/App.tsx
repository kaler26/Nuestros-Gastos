import { useState } from 'react';
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLogo } from './components/AppLogo';
import { ExpenseFormModal } from './components/ExpenseFormModal';
import { Layout } from './components/Layout';
import { AuthProvider, useAuth } from './context/AuthContext';
import { DataProvider } from './context/DataContext';
import { ThemeProvider } from './context/ThemeContext';
import { ToastProvider } from './context/ToastContext';
import { HomePage } from './pages/HomePage';
import { LoginPage } from './pages/LoginPage';
import { MovementsPage } from './pages/MovementsPage';
import { ProfilePage } from './pages/ProfilePage';
import { StatisticsPage } from './pages/StatisticsPage';
import type { Expense } from './types/domain';

function AppShell() {
  const { status, backendRuleError } = useAuth();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null);

  if (status === 'loading') {
    return (
      <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-[#f6f8f7] dark:bg-[#090d16]">
        <div className="flex h-16 w-16 animate-pulse items-center justify-center rounded-3xl bg-gradient-to-br from-emerald-600 to-emerald-700 text-white shadow-lg shadow-emerald-600/30">
          <AppLogo className="h-10 w-10" />
        </div>
        <p className="text-sm font-medium text-slate-500 dark:text-slate-400">
          Verificando sesión privada...
        </p>
      </div>
    );
  }

  if (status !== 'authenticated' || backendRuleError) {
    return <LoginPage />;
  }

  const openNewExpense = () => {
    setEditingExpense(null);
    setModalOpen(true);
  };

  const openEditExpense = (expense: Expense) => {
    setEditingExpense(expense);
    setModalOpen(true);
  };

  return (
    <>
      <Layout onAddExpense={openNewExpense}>
        <Routes>
          <Route
            path="/"
            element={
              <HomePage
                onAddExpense={openNewExpense}
                onEditExpense={openEditExpense}
              />
            }
          />
          <Route
            path="/movimientos"
            element={<MovementsPage onEditExpense={openEditExpense} />}
          />
          <Route path="/estadisticas" element={<StatisticsPage />} />
          <Route path="/perfil" element={<ProfilePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>

      <ExpenseFormModal
        open={modalOpen}
        editingExpense={editingExpense}
        onClose={() => {
          setModalOpen(false);
          setEditingExpense(null);
        }}
      />
    </>
  );
}

export function App() {
  return (
    <ThemeProvider>
      <ToastProvider>
        <AuthProvider>
          <DataProvider>
            <HashRouter>
              <AppShell />
            </HashRouter>
          </DataProvider>
        </AuthProvider>
      </ToastProvider>
    </ThemeProvider>
  );
}

export default App;
