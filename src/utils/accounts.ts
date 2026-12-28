import type { Transaction, UserSettings } from '../types';

export const accounts = ['Cash', 'UPI'] as const;
export const destination = (from: string) => (from === 'UPI' ? 'Cash' : 'UPI');
export const sign = { income: '+', expense: '−', transfer: '⇄ ', lent: '−', repaid: '+' };
export const cents = (value: number) => Math.round(value * 100);

export function balances(rows: Transaction[], opening?: UserSettings['opening']) {
  const result = { Cash: cents(opening?.Cash ?? 0), UPI: cents(opening?.UPI ?? 0), other: 0 };
  const loans = new Map<string, number>();
  for (const tx of rows) {
    const method = tx.paymentMethod;
    const source = method === 'Cash' || method === 'UPI' ? method : 'other';
    const amount = cents(tx.amount);
    const delta = tx.type === 'income' || tx.type === 'repaid' ? amount : -amount;
    result[source] += delta;
    if (tx.type === 'transfer') result[destination(method)] += amount;
    if (tx.type === 'lent' || tx.type === 'repaid') {
      const key = tx.title.trim().toLowerCase();
      loans.set(key, (loans.get(key) ?? 0) - delta);
    }
  }
  return {
    Cash: result.Cash / 100,
    UPI: result.UPI / 100,
    other: result.other / 100,
    total: (result.Cash + result.UPI + result.other) / 100,
    loans: Array.from(loans).filter(([, value]) => value !== 0),
  };
}
