import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  CURRENCIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../constants/categories';
import type {
  CurrencyCode,
  PaymentMethod,
  Transaction,
  TransactionInput,
  TransactionType,
} from '../types';
import { accounts, destination } from '../utils/accounts';
import { formatDateDisplay, getTodayISO } from '../utils/format';

interface Props {
  transactions: Transaction[];
  selectedMonth: string;
  currency: CurrencyCode;
  initialTx?: Transaction | null;
  onClose: () => void;
  onSave: (data: TransactionInput, id?: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function TransactionModal({
  transactions,
  selectedMonth,
  currency,
  initialTx,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const [type, setType] = useState<TransactionType>(initialTx?.type ?? 'expense');
  const [amount, setAmount] = useState(initialTx?.amount.toString() ?? '');
  const [method, setMethod] = useState<PaymentMethod>(initialTx?.paymentMethod ?? 'UPI');
  const [category, setCategory] = useState(initialTx?.category ?? 'Other');
  const [title, setTitle] = useState(initialTx?.title ?? '');
  const today = getTodayISO();
  const [date, setDate] = useState(
    initialTx?.date ?? (today.startsWith(selectedMonth) ? today : selectedMonth + '-01')
  );
  const [notes, setNotes] = useState(initialTx?.notes ?? '');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const transfer = type === 'transfer';
  const loan = type === 'lent' || type === 'repaid';
  const labels = {
    expense: 'Expense',
    income: 'Income',
    transfer: 'Transfer',
    lent: 'Loan',
    repaid: 'Loan',
  };
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  const symbol = CURRENCIES.find((c) => c.code === currency)?.symbol;
  const direction = method + ' → ' + destination(method);
  const people = [...new Set(transactions.filter((t) => t.type === 'lent').map((t) => t.title))];

  useEffect(() => {
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !saving) onClose();
    };
    window.addEventListener('keydown', escape);
    return () => window.removeEventListener('keydown', escape);
  }, [onClose, saving]);

  function choose(next: TransactionType) {
    if (type === next) return;
    if (next === 'transfer' && method !== 'Cash') setMethod('UPI');
    if (next === 'income') setCategory(INCOME_CATEGORIES[0].name);
    if (next === 'expense') setCategory('Other');
    if (!loan || (next !== 'lent' && next !== 'repaid')) setTitle('');
    setType(next);
    setError('');
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (loan && !title.trim()) {
      setError('Enter the person’s name.');
      return;
    }
    const label = transfer
      ? direction
      : loan
        ? type === 'lent'
          ? 'Money lent'
          : 'Repaid to me'
        : category;
    setSaving(true);
    try {
      await onSave(
        {
          amount: Number(amount),
          type,
          date,
          category: label,
          paymentMethod: method,
          title: title.trim() || (transfer ? 'Transfer' : label),
          notes: notes.trim(),
        },
        initialTx?.id
      );
      onClose();
    } catch {
      setError('Could not save this entry. Please try again.');
    } finally {
      setSaving(false);
    }
  }
  async function remove() {
    if (!initialTx || !window.confirm('Delete this transaction?')) return;
    setSaving(true);
    try {
      await onDelete(initialTx.id);
      onClose();
    } catch {
      setError('Could not delete this entry.');
    } finally {
      setSaving(false);
    }
  }
  return (
    <div
      className="overlay"
      role="dialog"
      aria-modal="true"
      aria-labelledby="tx-modal-title"
      onMouseDown={() => !saving && onClose()}
    >
      <form className="modal quick-entry" onMouseDown={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="modal-header">
          <h3 id="tx-modal-title" className="modal-title">
            {initialTx ? 'Edit transaction' : 'Quick add'}
          </h3>
          <button
            type="button"
            className="btn-icon"
            aria-label="Close"
            disabled={saving}
            onClick={onClose}
          >
            <X size={18} />
          </button>
        </div>
        <div className="modal-body">
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          <div className="segmented entry-types">
            {(['expense', 'income', 'transfer', 'lent'] as const).map((key) => (
              <button
                id={'tx-type-' + key}
                type="button"
                className="segmented-btn"
                key={key}
                aria-pressed={key === type || (key === 'lent' && loan)}
                onClick={() => choose(key === 'lent' && loan ? type : key)}
              >
                {labels[key]}
              </button>
            ))}
          </div>
          <label className="entry-amount">
            {symbol}
            <input
              type="number"
              inputMode="decimal"
              min=".01"
              step=".01"
              required
              autoFocus
              id="tx-amount"
              placeholder="0.00"
              aria-label="Amount"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
            />
          </label>
          {transfer ? (
            <div className="segmented">
              {accounts.map((key) => (
                <button
                  key={key}
                  type="button"
                  className="segmented-btn"
                  aria-pressed={method === key}
                  onClick={() => setMethod(key)}
                >
                  {key} → {destination(key)}
                </button>
              ))}
            </div>
          ) : (
            <>
              {loan && (
                <div className="segmented">
                  {(['lent', 'repaid'] as const).map((key) => (
                    <button
                      key={key}
                      type="button"
                      className="segmented-btn"
                      aria-pressed={type === key}
                      onClick={() => choose(key)}
                    >
                      {key === 'lent' ? 'I lent' : 'Repaid to me'}
                    </button>
                  ))}
                </div>
              )}
              <div className="entry-fields">
                {loan ? (
                  <>
                    <input
                      id="tx-title"
                      required
                      maxLength={120}
                      className="input"
                      placeholder="Person’s name"
                      aria-label="Person’s name"
                      list="people"
                      value={title}
                      onChange={(e) => setTitle(e.target.value)}
                    />
                    <datalist id="people">
                      {people.map((name) => (
                        <option key={name} value={name} />
                      ))}
                    </datalist>
                  </>
                ) : (
                  <select
                    className="select"
                    id="tx-category"
                    aria-label="Category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c.name}>{c.name}</option>
                    ))}
                  </select>
                )}
                <div className="segmented method-choice" role="group" aria-label="Quick payment method">
                  {(['UPI', 'Cash'] as const).map((key) => (
                    <button
                      key={key}
                      type="button"
                      className="segmented-btn"
                      aria-pressed={method === key}
                      onClick={() => setMethod(key)}
                    >
                      {key}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
          {transfer && (
            <p className="card-subtitle">Moves money between balances without changing your total.</p>
          )}
          <details open={!!initialTx}>
            <summary>
              More details · {date === today ? 'Today' : formatDateDisplay(date)}
              {!transfer && method !== 'UPI' && method !== 'Cash' ? ' · ' + method : ''}
            </summary>
            {!transfer && (
              <label className="field">
                <span className="field-label">Payment method</span>
                <select
                  className="select"
                  id="tx-payment"
                  aria-label="Payment method"
                  value={method}
                  onChange={(e) => setMethod(e.target.value as PaymentMethod)}
                >
                  {PAYMENT_METHODS.map((m) => (
                    <option key={m}>{m}</option>
                  ))}
                </select>
              </label>
            )}
            {!loan && (
              <input
                id="tx-title"
                className="input"
                aria-label="Title"
                maxLength={120}
                placeholder="Title (optional)"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            )}
            <input
              type="date"
              id="tx-date"
              aria-label="Date"
              className="input"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
            />
            <input
              className="input"
              id="tx-notes"
              aria-label="Notes"
              placeholder="Notes (optional)"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </details>
        </div>
        <div className="modal-footer">
          {initialTx && (
            <button
              className="btn btn-danger-soft"
              type="button"
              aria-label="Delete"
              disabled={saving}
              onClick={remove}
            >
              <Trash2 size={17} />
            </button>
          )}
          <button className="btn btn-primary" id="tx-save-btn" type="submit" disabled={saving}>
            {saving
              ? 'Saving…'
              : initialTx
                ? 'Save changes'
                : loan
                  ? type === 'lent'
                    ? 'Record loan'
                    : 'Record repayment'
                  : 'Add ' + labels[type].toLowerCase()}
          </button>
        </div>
      </form>
    </div>
  );
}
