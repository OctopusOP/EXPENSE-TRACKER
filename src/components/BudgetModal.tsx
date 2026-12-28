import { useEffect, useState, type FormEvent } from 'react';
import { Trash2, X } from 'lucide-react';
import { CURRENCIES, EXPENSE_CATEGORIES } from '../constants/categories';
import type { Budget, BudgetInput, CurrencyCode } from '../types';
import { formatMonthLabel } from '../utils/format';

interface Props {
  open: boolean;
  month: string;
  currency: CurrencyCode;
  existingCategories: string[];
  initialBudget?: Budget | null;
  onClose: () => void;
  onSave: (data: BudgetInput) => Promise<void>;
  onDelete?: (id: string) => Promise<void>;
}

export function BudgetModal({
  open,
  month,
  currency,
  existingCategories,
  initialBudget,
  onClose,
  onSave,
  onDelete,
}: Props) {
  const [category, setCategory] = useState(EXPENSE_CATEGORIES[0].name);
  const [limit, setLimit] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const symbol = CURRENCIES.find((c) => c.code === currency)?.symbol ?? '₹';

  useEffect(() => {
    if (!open) return;
    setError('');
    if (initialBudget) {
      setCategory(initialBudget.category);
      setLimit(String(initialBudget.limit));
    } else {
      const nextCat =
        EXPENSE_CATEGORIES.find((c) => !existingCategories.includes(c.name))?.name ??
        EXPENSE_CATEGORIES[0].name;
      setCategory(nextCat);
      setLimit('');
    }
  }, [open, initialBudget, existingCategories]);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const numeric = parseFloat(limit);
    if (isNaN(numeric) || numeric <= 0) {
      setError('Please enter a budget limit greater than zero.');
      return;
    }

    setSaving(true);
    setError('');
    try {
      await onSave({ category, limit: numeric, month });
      onClose();
    } catch {
      setError('Failed to save budget.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="overlay" onMouseDown={onClose} role="dialog" aria-modal="true">
      <div className="modal" style={{ maxWidth: 420 }} onMouseDown={(e) => e.stopPropagation()}>
        <div className="modal-header">
          <h3 className="modal-title">
            {initialBudget ? `Edit ${initialBudget.category} budget` : 'Set monthly budget'}
          </h3>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Close">
            <X size={18} />
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="modal-body">
            {error && <div className="form-error">{error}</div>}
            <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>
              Monthly spending target for <strong style={{ color: 'var(--text-primary)' }}>{formatMonthLabel(month)}</strong>
            </p>

            <label className="field">
              <span className="field-label">Budget for</span>
              <select
                id="budget-category"
                className="select"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                disabled={Boolean(initialBudget)}
              >
                <optgroup label="Payment method"><option value="Cash">Cash</option><option value="UPI">UPI account</option></optgroup>
                <optgroup label="Expense category">{EXPENSE_CATEGORIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}</optgroup>
              </select>
            </label>

            <label className="field">
              <span className="field-label">Monthly limit</span>
              <div className="input-with-icon">
                <span className="input-prefix">{symbol}</span>
                <input
                  id="budget-limit"
                  type="number"
                  step="0.01"
                  min="1"
                  className="input input-has-prefix tabular"
                  placeholder="500"
                  value={limit}
                  onChange={(e) => setLimit(e.target.value)}
                  required
                  autoFocus
                />
              </div>
            </label>
          </div>

          <div
            className="modal-footer"
            style={{ justifyContent: initialBudget && onDelete ? 'space-between' : 'flex-end' }}
          >
            {initialBudget && onDelete && (
              <button
                type="button"
                className="btn btn-danger-soft btn-sm"
                onClick={async () => {
                  if (!window.confirm('Remove this budget?')) return;
                  setSaving(true);
                  try {
                    await onDelete(initialBudget.id);
                    onClose();
                  } catch {
                    setError('Could not remove the budget. Please try again.');
                  } finally {
                    setSaving(false);
                  }
                }}
                disabled={saving}
              >
                <Trash2 size={15} />
                Remove
              </button>
            )}
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="button" className="btn btn-secondary" onClick={onClose}>
                Cancel
              </button>
              <button id="budget-save-btn" type="submit" className="btn btn-primary" disabled={saving}>
                {saving ? 'Saving...' : 'Save budget'}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
