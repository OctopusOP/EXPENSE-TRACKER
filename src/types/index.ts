export type TransactionType = 'income' | 'expense';

export type PaymentMethod =
  | 'Card'
  | 'Bank Transfer'
  | 'UPI'
  | 'Cash'
  | 'Wallet';

export interface Transaction {
  id: string;
  title: string;
  amount: number;
  type: TransactionType;
  category: string;
  date: string; // YYYY-MM-DD
  paymentMethod: PaymentMethod;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export type TransactionInput = Omit<Transaction, 'id' | 'createdAt' | 'updatedAt'>;

export interface Budget {
  id: string;
  category: string;
  limit: number;
  month: string; // YYYY-MM
  updatedAt?: string;
}

export type BudgetInput = Omit<Budget, 'id' | 'updatedAt'>;

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  photoURL?: string;
  isDemo?: boolean;
}

export type CurrencyCode = 'USD' | 'INR' | 'EUR' | 'GBP' | 'JPY';
export type ThemeMode = 'light' | 'dark';

export interface UserSettings {
  currency: CurrencyCode;
  theme: ThemeMode;
}

export type AppView =
  | 'dashboard'
  | 'transactions'
  | 'budgets'
  | 'analytics'
  | 'settings';
