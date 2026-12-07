import { render, screen, fireEvent } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { MovementCard } from '../components/MovementCard';
import { LoginPage } from '../pages/LoginPage';
import type { Expense } from '../types/domain';

vi.mock('../context/DataContext', () => ({
  useData: () => ({
    partnerPair: [
      {
        uid: 'uid-a',
        email: 'a@gmail.com',
        displayName: 'Usuario A',
        photoURL: null,
      },
      {
        uid: 'uid-b',
        email: 'b@gmail.com',
        displayName: 'Usuario B',
        photoURL: null,
      },
    ],
    getMemberByUid: (uid: string) =>
      uid === 'uid-a'
        ? {
            uid: 'uid-a',
            email: 'a@gmail.com',
            displayName: 'Usuario A',
            photoURL: null,
          }
        : {
            uid: 'uid-b',
            email: 'b@gmail.com',
            displayName: 'Usuario B',
            photoURL: null,
          },
    getCategoryById: () => ({
      id: 'cat-food',
      coupleId: 'main',
      name: 'Alimentación y supermercado',
      icon: 'shopping-cart',
      color: '#059669',
      isDefault: true,
      order: 1,
      createdBy: 'uid-a',
      createdAt: 1000,
      updatedAt: 1000,
    }),
  }),
}));

vi.mock('../context/AuthContext', () => ({
  useAuth: () => ({
    status: 'denied',
    deniedEmail: 'intruso@gmail.com',
    authError: null,
    backendRuleError: null,
    signingIn: false,
    signInWithGoogle: vi.fn(),
    logout: vi.fn(),
    retryWorkspaceSetup: vi.fn(),
  }),
}));

describe('Componentes UI', () => {
  it('muestra detalle expandible y confirmación antes de eliminar en MovementCard', () => {
    const onDelete = vi.fn();
    const expense: Expense = {
      id: 'exp-1',
      coupleId: 'main',
      description: 'Compra supermercado',
      amount: 8000,
      date: '2026-12-07',
      categoryId: 'cat-food',
      paidBy: 'uid-a',
      receivedBy: null,
      type: 'shared',
      splitPercentage: 50,
      notes: 'Fruta y verdura',
      createdBy: 'uid-a',
      createdAt: 1000,
      updatedAt: 1000,
    };

    render(
      <MemoryRouter>
        <MovementCard
          item={{
            kind: 'expense',
            id: 'exp-exp-1',
            date: '2026-12-07',
            createdAt: 1000,
            expense,
          }}
          onDeleteExpense={onDelete}
        />
      </MemoryRouter>
    );

    expect(screen.getByText('Compra supermercado')).toBeInTheDocument();
    expect(screen.getByText('80,00 €')).toBeInTheDocument();

    // Expandir detalle
    fireEvent.click(screen.getByText('Compra supermercado'));
    expect(screen.getByText('Fruta y verdura')).toBeInTheDocument();

    // Pulsar Eliminar pide confirmación y no borra todavía
    fireEvent.click(screen.getByText('Eliminar'));
    expect(onDelete).not.toHaveBeenCalled();
    expect(screen.getByText('¿Eliminar movimiento?')).toBeInTheDocument();

    // Confirmar borrado
    fireEvent.click(screen.getByText('Confirmar'));
    expect(onDelete).toHaveBeenCalledWith(expense);
  });

  it('muestra mensaje de rechazo cuando accede una cuenta Gmail no autorizada', () => {
    render(<LoginPage />);
    expect(screen.getByText('Acceso denegado')).toBeInTheDocument();
    expect(screen.getByText('intruso@gmail.com')).toBeInTheDocument();
  });
});
