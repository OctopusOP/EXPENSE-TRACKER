import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import {
  CURRENCIES,
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  PAYMENT_METHODS,
} from '../constants/categories';
import type { CurrencyCode, PaymentMethod, Transaction, TransactionInput, TransactionType } from '../types';
import { getTodayISO } from '../utils/format';

interface Props {
  open: boolean;
  currency: CurrencyCode;
  initialTx?: Transaction | null;
  onClose: () => void;
  onSave: (data: TransactionInput, id?: string) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function TransactionModal({
  open,
  currency,
  initialTx,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const [type, setType] = useState<TransactionType>('expense');
  const [title, setTitle] = useState('');
  const [amount, setAmount] = useState('');
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[1].name);
  const [date, setDate] = useState(getTodayISO());
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('Card');
  const [notes, setNotes] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const symbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? '$';
  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialTx) {
      setType(initialTx.type);
      setTitle(initialTx.title);
      setAmount(String(initialTx.amount));
      setCategory(initialTx.category);
      setDate(initialTx.date);
      setPaymentMethod(initialTx.paymentMethod);
      setNotes(initialTx.notes ?? '');
    } else {
      setType('expense');
      setTitle('');
      setAmount('');
      setCategory(EXPENSE_CATEGORIES[1].name);
      setDate(getTodayISO());
      setPaymentMethod('Card');
      setNotes('');
    }
  }, [open, initialTx]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  if (!open) return null;

  const handleTypeChange = (next: TransactionType) => {
    setType(next);
    const list = next === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
    if (!list.some((c) => c.name === category)) {
      setCategory(list[0].name);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numericAmount = parseFloat(amount);
    if (!title.trim()) {
      setError('Please enter a description or merchant name.');
      return;
    }
    if (isNaN(numericAmount) || numericAmount <= 0) {
      setError('Amount must be greater than zero.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave(
        {
          title: title.trim(),
          amount: numericAmount,
          type,
          category,
          date,
          paymentMethod,
          notes: notes.trim(),
        },
        initialTx?.id
      );
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save transaction.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!initialTx || !onDelete) return;
    setSaving(true);
    try {
      await onDelete(initialTx.id);
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to delete transaction.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={onClose} role="dialog" aria-modal="true" aria-labelledby="tx-modal-title">
      <div className="modal" onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 id="tx-modal-title" className="modal-title">
            {initialTx ? 'Edit transaction' : 'New transaction'}
          </h3>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close modal">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}>
          <div className="modal-body">
            {error && <div className="form-error">{error}</div>}

            <div className="segmented" role="group" aria-label="Transaction type">
              <button
                type="button"
                id="tx-type-expense"
                className={`segmented-btn ${type === 'expense' ? 'active-expense' : ''}`}
                onClick={() => handleTypeChange('expense')}
              >
                Expense
              </button>
              <button
                type="button"
                id="tx-type-income"
                className={`segmented-btn ${type === 'income' ? 'active-income' : ''}`}
                onClick={() => handleTypeChange('income')}
              >
                Income
              </button>
            </div>

            <div className="form-grid-2">
              <label className="field">
                <span className="field-label">Amount</span>
                <div className="input-with-icon">
                  <span className="input-prefix">{symbol}</span>
                  <input
                    id="tx-amount"
                    type="number"
                    step="0.01"
                    min="0.01"
                    className="input input-has-prefix tabular"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                    autoFocus={!initialTx}
                  />
                </div>
              </label>

              <label className="field">
                <span className="field-label">Date</span>
                <input
                  id="tx-date"
                  type="date"
                  className="input"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  required
                />
              </label>
            </div>

            <label className="field">
              <span className="field-label">Title / Merchant</span>
              <input
                id="tx-title"
                type="text"
                className="input"
                maxLength={120}
                placeholder={type === 'income' ? 'e.g. Monthly Salary' : 'e.g. Whole Foods Market'}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                required
              />
            </label>

            <div className="form-grid-2">
              <label className="field">
                <span className="field-label">Category</span>
                <select
                  id="tx-category"
                  className="select"
                  value={category}
                  onChange={(e) => setCategory(e.target.value)}
                >
                  {categories.map((cat) => (
                    <option key={cat.name} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="field">
                <span className="field-label">Payment method</span>
                <select
                  id="tx-payment"
                  className="select"
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                >
                  {PAYMENT_METHODS.map((pm) => (
                    <option key={pm} value={pm}>
                      {pm}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className="field">
              <span className="field-label">Notes (optional)</span>
              <textarea
                id="tx-notes"
                className="textarea"
                placeholder="Receipt number, context, or memo..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
              />
            </label>
          </div>

          <div className="modal-footer" style={{ justifyContent: initialTx && onDelete ? 'space-between' : 'flex-end' }}>
            {initialTx && onDelete && (
              <button
                type="button"
                className="btn btn-danger-soft btn-sm"
                onClick={handleDelete}
                disabled={saving}
              >
                <Trash2 size={15} />
                Delete
              </button>
            )}
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose} disabled={saving}>
                Cancel
              </button>
              <button id="tx-save-btn" type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : initialTx ? 'Save changes' : 'Add transaction'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
