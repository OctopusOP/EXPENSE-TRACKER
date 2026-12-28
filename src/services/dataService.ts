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
import { db, isFirebaseConfigured } from '../lib/firebase';
import { generateSeedBudgets, generateSeedTransactions } from '../data/seed';
import type { Budget, BudgetInput, Transaction, TransactionInput, UserSettings } from '../types';

const txKey = (uid: string) => `ledgerly_txs_${uid}`;
const budgetKey = (uid: string) => `ledgerly_budgets_${uid}`;
const settingsKey = (uid: string) => `ledgerly_settings_${uid}`;

const DEFAULT_SETTINGS: UserSettings = {
  currency: 'USD',
  theme: 'light',
};

// Lightweight in-memory listeners for Demo Mode reactivity across components
type Listener = () => void;
const listeners = new Map<string, Set<Listener>>();

function emit(key: string) {
  listeners.get(key)?.forEach((fn) => fn());
}

function subscribeLocal(key: string, fn: Listener): Unsubscribe {
  if (!listeners.has(key)) listeners.set(key, new Set());
  listeners.get(key)!.add(fn);
  return () => {
    listeners.get(key)?.delete(fn);
  };
}

function readLocalTransactions(uid: string): Transaction[] {
  const raw = localStorage.getItem(txKey(uid));
  if (!raw) {
    const seeded = generateSeedTransactions();
    localStorage.setItem(txKey(uid), JSON.stringify(seeded));
    return seeded;
  }
  try {
    return JSON.parse(raw) as Transaction[];
  } catch {
    return [];
  }
}

function writeLocalTransactions(uid: string, list: Transaction[]) {
  const sorted = [...list].sort((a, b) => b.date.localeCompare(a.date));
  localStorage.setItem(txKey(uid), JSON.stringify(sorted));
  emit(txKey(uid));
}

function readLocalBudgets(uid: string): Budget[] {
  const raw = localStorage.getItem(budgetKey(uid));
  if (!raw) {
    const seeded = generateSeedBudgets();
    localStorage.setItem(budgetKey(uid), JSON.stringify(seeded));
    return seeded;
  }
  try {
    return JSON.parse(raw) as Budget[];
  } catch {
    return [];
  }
}

function writeLocalBudgets(uid: string, list: Budget[]) {
  localStorage.setItem(budgetKey(uid), JSON.stringify(list));
  emit(budgetKey(uid));
}

function readLocalSettings(uid: string): UserSettings {
  const raw = localStorage.getItem(settingsKey(uid));
  if (!raw) return DEFAULT_SETTINGS;
  try {
    return { ...DEFAULT_SETTINGS, ...(JSON.parse(raw) as Partial<UserSettings>) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

// ============================================================================
// TRANSACTIONS
// ============================================================================

export function subscribeTransactions(
  uid: string,
  onData: (txs: Transaction[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isFirebaseConfigured && db && !uid.startsWith('demo-')) {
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
      (err) => onError?.(err)
    );
  }

  onData(readLocalTransactions(uid));
  return subscribeLocal(txKey(uid), () => {
    onData(readLocalTransactions(uid));
  });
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

  if (isFirebaseConfigured && db && !uid.startsWith('demo-')) {
    await addDoc(collection(db, 'users', uid, 'transactions'), payload);
    return;
  }

  const list = readLocalTransactions(uid);
  const id = `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  writeLocalTransactions(uid, [{ id, ...payload }, ...list]);
}

export async function updateTransaction(
  uid: string,
  id: string,
  input: Partial<TransactionInput>
): Promise<void> {
  const patch = {
    ...input,
    ...(input.title !== undefined ? { title: input.title.trim() } : {}),
    ...(input.amount !== undefined ? { amount: Number(input.amount) } : {}),
    ...(input.notes !== undefined ? { notes: input.notes.trim() } : {}),
    updatedAt: new Date().toISOString(),
  };

  if (isFirebaseConfigured && db && !uid.startsWith('demo-')) {
    await updateDoc(doc(db, 'users', uid, 'transactions', id), patch);
    return;
  }

  const list = readLocalTransactions(uid);
  writeLocalTransactions(
    uid,
    list.map((tx) => (tx.id === id ? { ...tx, ...patch } : tx))
  );
}

export async function deleteTransaction(uid: string, id: string): Promise<void> {
  if (isFirebaseConfigured && db && !uid.startsWith('demo-')) {
    await deleteDoc(doc(db, 'users', uid, 'transactions', id));
    return;
  }

  const list = readLocalTransactions(uid);
  writeLocalTransactions(
    uid,
    list.filter((tx) => tx.id !== id)
  );
}

// ============================================================================
// BUDGETS
// ============================================================================

export function subscribeBudgets(
  uid: string,
  onData: (budgets: Budget[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  if (isFirebaseConfigured && db && !uid.startsWith('demo-')) {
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
      (err) => onError?.(err)
    );
  }

  onData(readLocalBudgets(uid));
  return subscribeLocal(budgetKey(uid), () => {
    onData(readLocalBudgets(uid));
  });
}

export async function upsertBudget(uid: string, input: BudgetInput): Promise<void> {
  const now = new Date().toISOString();
  const payload = {
    category: input.category,
    limit: Number(input.limit),
    month: input.month,
    updatedAt: now,
  };

  if (isFirebaseConfigured && db && !uid.startsWith('demo-')) {
    const safeCat = input.category.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const id = `${input.month}_${safeCat}`;
    await setDoc(doc(db, 'users', uid, 'budgets', id), payload, { merge: true });
    return;
  }

  const list = readLocalBudgets(uid);
  const existing = list.find((b) => b.category === input.category && b.month === input.month);
  if (existing) {
    writeLocalBudgets(
      uid,
      list.map((b) => (b.id === existing.id ? { ...b, ...payload } : b))
    );
  } else {
    const id = `local-b-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    writeLocalBudgets(uid, [...list, { id, ...payload }]);
  }
}

export async function deleteBudget(uid: string, id: string): Promise<void> {
  if (isFirebaseConfigured && db && !uid.startsWith('demo-')) {
    await deleteDoc(doc(db, 'users', uid, 'budgets', id));
    return;
  }

  const list = readLocalBudgets(uid);
  writeLocalBudgets(
    uid,
    list.filter((b) => b.id !== id)
  );
}

// ============================================================================
// USER SETTINGS
// ============================================================================

export function subscribeSettings(
  uid: string,
  onData: (settings: UserSettings) => void
): Unsubscribe {
  if (isFirebaseConfigured && db && !uid.startsWith('demo-')) {
    const ref = doc(db, 'users', uid);
    return onSnapshot(ref, (snap) => {
      const data = snap.data() as { settings?: Partial<UserSettings> } | undefined;
      onData({ ...DEFAULT_SETTINGS, ...(data?.settings ?? {}) });
    });
  }

  onData(readLocalSettings(uid));
  return subscribeLocal(settingsKey(uid), () => {
    onData(readLocalSettings(uid));
  });
}

export async function updateSettings(uid: string, patch: Partial<UserSettings>): Promise<void> {
  if (isFirebaseConfigured && db && !uid.startsWith('demo-')) {
    await setDoc(doc(db, 'users', uid), { settings: patch }, { merge: true });
    return;
  }

  const next = { ...readLocalSettings(uid), ...patch };
  localStorage.setItem(settingsKey(uid), JSON.stringify(next));
  emit(settingsKey(uid));
}

export function resetDemoData(uid: string): void {
  if (!uid.startsWith('demo-')) return;
  writeLocalTransactions(uid, generateSeedTransactions());
  writeLocalBudgets(uid, generateSeedBudgets());
}
