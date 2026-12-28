import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  setDoc,
  updateDoc,
  type Unsubscribe,
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { Budget, BudgetInput, Transaction, TransactionInput, UserSettings } from '../types';

const DEFAULT_SETTINGS: UserSettings = {
  currency: 'INR',
  theme: 'light',
};

export function subscribeTransactions(
  uid: string,
  onData: (txs: Transaction[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  if (!db) throw new Error('Service unavailable');
  const q = query(collection(db, 'users', uid, 'transactions'), orderBy('date', 'desc'));
  return onSnapshot(
    q,
    (snap) => {
      const list: Transaction[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Transaction, 'id'>),
      }));
      onData(list);
    },
    (err) => onError?.(err),
  );
}

export async function addTransaction(uid: string, input: TransactionInput): Promise<void> {
  const now = new Date().toISOString();
  const payload = {
    title: input.title.trim(),
    amount: Number(input.amount),
    type: input.type,
    category: input.category,
    date: input.date,
    paymentMethod: input.paymentMethod,
    notes: input.notes?.trim() || '',
    createdAt: now,
    updatedAt: now,
  };

  if (!db) throw new Error('Service unavailable');
  await addDoc(collection(db, 'users', uid, 'transactions'), payload);
}

export async function updateTransaction(
  uid: string,
  id: string,
  input: Partial<TransactionInput>,
): Promise<void> {
  const patch = {
    ...input,
    ...(input.title !== undefined ? { title: input.title.trim() } : {}),
    ...(input.amount !== undefined ? { amount: Number(input.amount) } : {}),
    ...(input.notes !== undefined ? { notes: input.notes.trim() } : {}),
    updatedAt: new Date().toISOString(),
  };

  if (!db) throw new Error('Service unavailable');
  await updateDoc(doc(db, 'users', uid, 'transactions', id), patch);
}

export async function deleteTransaction(uid: string, id: string): Promise<void> {
  if (!db) throw new Error('Service unavailable');
  await deleteDoc(doc(db, 'users', uid, 'transactions', id));
}

// ============================================================================
// BUDGETS
// ============================================================================

export function subscribeBudgets(
  uid: string,
  onData: (budgets: Budget[]) => void,
  onError?: (err: Error) => void,
): Unsubscribe {
  if (!db) throw new Error('Service unavailable');
  const ref = collection(db, 'users', uid, 'budgets');
  return onSnapshot(
    ref,
    (snap) => {
      const list: Budget[] = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<Budget, 'id'>),
      }));
      onData(list);
    },
    (err) => onError?.(err),
  );
}

export async function upsertBudget(uid: string, input: BudgetInput): Promise<void> {
  const now = new Date().toISOString();
  const payload = {
    category: input.category,
    limit: Number(input.limit),
    month: input.month,
    updatedAt: now,
  };

  if (!db) throw new Error('Service unavailable');
  const safeCat = input.category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const id = `${input.month}_${safeCat}`;
  await setDoc(doc(db, 'users', uid, 'budgets', id), payload, { merge: true });
}

export async function deleteBudget(uid: string, id: string): Promise<void> {
  if (!db) throw new Error('Service unavailable');
  await deleteDoc(doc(db, 'users', uid, 'budgets', id));
}

// ============================================================================
// USER SETTINGS
// ============================================================================

export function subscribeSettings(
  uid: string,
  onData: (settings: UserSettings) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  if (!db) throw new Error('Service unavailable');
  const ref = doc(db, 'users', uid);
  return onSnapshot(
    ref,
    (snap) => {
      const data = snap.data() as { settings?: Partial<UserSettings> } | undefined;
      onData({ ...DEFAULT_SETTINGS, ...(data?.settings ?? {}) });
    },
    onError,
  );
}

export async function updateSettings(uid: string, patch: Partial<UserSettings>): Promise<void> {
  if (!db) throw new Error('Service unavailable');
  await setDoc(doc(db, 'users', uid), { settings: patch }, { merge: true });
}
