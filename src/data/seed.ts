import type { Budget, Transaction } from '../types';
import { getCurrentMonthKey, shiftMonth } from '../utils/format';

function dateInMonth(monthKey: string, day: number): string {
  const [y, m] = monthKey.split('-').map(Number);
  const maxDay = new Date(y, m, 0).getDate();
  const safeDay = Math.min(Math.max(1, day), maxDay);
  return `${monthKey}-${String(safeDay).padStart(2, '0')}`;
}

export function generateSeedTransactions(): Transaction[] {
  const current = getCurrentMonthKey();
  const months = [5, 4, 3, 2, 1, 0].map((offset) => shiftMonth(current, -offset));
  const nowIso = new Date().toISOString();

  const txs: Transaction[] = [];
  let seq = 1;

  const push = (
    monthKey: string,
    day: number,
    title: string,
    amount: number,
    type: 'income' | 'expense',
    category: string,
    paymentMethod: Transaction['paymentMethod'],
    notes?: string
  ) => {
    txs.push({
      id: `demo-tx-${seq++}`,
      title,
      amount,
      type,
      category,
      date: dateInMonth(monthKey, day),
      paymentMethod,
      notes,
      createdAt: nowIso,
    });
  };

  months.forEach((m, idx) => {
    // Stable recurring income
    push(m, 1, 'Monthly Salary', 5400, 'income', 'Salary', 'Bank Transfer', 'Direct deposit');
    if (idx % 2 === 1 || idx === 5) {
      push(m, 14, idx === 5 ? 'Product Design Consulting' : 'Freelance UI Audit', idx === 5 ? 1250 : 850, 'income', 'Freelance', 'Bank Transfer');
    }
    if (idx === 2 || idx === 5) {
      push(m, 20, 'Index Fund Dividend', 210, 'income', 'Investments', 'Bank Transfer');
    }

    // Core monthly expenses
    push(m, 2, 'Apartment Rent', 1650, 'expense', 'Housing', 'Bank Transfer', 'Monthly lease payment');
    push(m, 4, 'Whole Foods Market', 142.8 + (idx % 3) * 18, 'expense', 'Food & Dining', 'Card');
    push(m, 5, 'City Power & Water', 118.4 + (idx % 2) * 19.5, 'expense', 'Utilities', 'Bank Transfer');
    push(m, 7, 'Fiber Internet', 69.99, 'expense', 'Utilities', 'Card');
    push(m, 8, 'Cloud & Music Subscriptions', 34.99, 'expense', 'Subscriptions', 'Card');
    push(m, 10, 'Metro Pass & Fuel', 94.5 + (idx % 3) * 12, 'expense', 'Transportation', 'UPI');
    push(m, 12, 'Blue Bottle Coffee', 24.5, 'expense', 'Food & Dining', 'UPI');
    push(m, 15, 'Trader Joe’s Groceries', 116.2 + (idx % 4) * 9, 'expense', 'Food & Dining', 'Card');
    push(m, 17, 'Dental / Health Copay', idx === 5 ? 85 : 45, 'expense', 'Healthcare', 'Card');
    push(m, 19, 'Dinner at Osteria', 78.6 + (idx % 2) * 16, 'expense', 'Food & Dining', 'Card');
    push(m, 21, 'Uniqlo / Essentials', 89 + (idx % 3) * 28, 'expense', 'Shopping', 'Card');
    push(m, 23, 'Cinema & Streaming', 42.0, 'expense', 'Entertainment', 'Wallet');
    push(m, 25, 'Uber Airport / Rideshare', 46.8 + (idx % 2) * 22, 'expense', 'Transportation', 'Card');
    if (idx === 5) {
      push(m, 6, 'Weekend Flight Booking', 320, 'expense', 'Travel', 'Card', 'Holiday trip deposit');
      push(m, 11, 'Online TypeScript Course', 79, 'expense', 'Education', 'Card');
      push(m, 18, 'Neighborhood Bakery', 19.4, 'expense', 'Food & Dining', 'Cash');
      push(m, 22, 'Gym Membership', 55, 'expense', 'Healthcare', 'Card');
    }
  });

  // Sort newest first
  return txs.sort((a, b) => b.date.localeCompare(a.date));
}

export function generateSeedBudgets(): Budget[] {
  const current = getCurrentMonthKey();
  const nowIso = new Date().toISOString();

  return [
    { id: 'demo-b-1', category: 'Housing', limit: 1700, month: current, updatedAt: nowIso },
    { id: 'demo-b-2', category: 'Food & Dining', limit: 500, month: current, updatedAt: nowIso },
    { id: 'demo-b-3', category: 'Transportation', limit: 220, month: current, updatedAt: nowIso },
    { id: 'demo-b-4', category: 'Utilities', limit: 220, month: current, updatedAt: nowIso },
    { id: 'demo-b-5', category: 'Shopping', limit: 150, month: current, updatedAt: nowIso },
    { id: 'demo-b-6', category: 'Healthcare', limit: 120, month: current, updatedAt: nowIso },
    { id: 'demo-b-7', category: 'Travel', limit: 300, month: current, updatedAt: nowIso },
    { id: 'demo-b-8', category: 'Entertainment', limit: 100, month: current, updatedAt: nowIso },
  ];
}
