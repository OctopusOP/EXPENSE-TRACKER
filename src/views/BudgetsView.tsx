import { useMemo } from 'react';
import { Pencil, PiggyBank, Plus } from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import type { Budget, CurrencyCode, ThemeMode, Transaction } from '../types';
import { formatCurrency, formatMonthLabel } from '../utils/format';

interface Props {
  budgets: Budget[];
  transactions: Transaction[];
  selectedMonth: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  onAddBudget: () => void;
  onEditBudget: (budget: Budget) => void;
}

export function BudgetsView({
  budgets,
  transactions,
  selectedMonth,
  currency,
  theme,
  onAddBudget,
  onEditBudget,
}: Props) {
  const monthBudgets = useMemo(
    () => budgets.filter((b) => b.month === selectedMonth).sort((a, b) => b.limit - a.limit),
    [budgets, selectedMonth]
  );

  const categories = monthBudgets.filter((b) => !['Cash', 'UPI'].includes(b.category));
  const spendByCategory = useMemo(() => {
    const map = new Map<string, number>();
    transactions
      .filter((t) => t.type === 'expense' && t.date.startsWith(selectedMonth))
      .forEach((t) => {
        map.set(t.category, (map.get(t.category) ?? 0) + t.amount);
        if (t.paymentMethod === 'Cash' || t.paymentMethod === 'UPI')
          map.set(t.paymentMethod, (map.get(t.paymentMethod) ?? 0) + t.amount);
      });
    return map;
  }, [transactions, selectedMonth]);

  const summary = useMemo(() => {
    const totalLimit = categories.reduce((s, b) => s + b.limit, 0);
    const totalSpent = categories.reduce((s, b) => s + (spendByCategory.get(b.category) ?? 0), 0);
    const remaining = Math.round((totalLimit - totalSpent) * 100) / 100;
    const pct = totalLimit > 0 ? Math.round((totalSpent / totalLimit) * 100) : 0;
    return { totalLimit, totalSpent, remaining, pct };
  }, [categories, spendByCategory]);

  return (
    <>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
        }}
      >
        <div>
          <p style={{ fontSize: 13.5, color: 'var(--text-muted)' }}>
            Monthly spending limits for{' '}
            <strong style={{ color: 'var(--text-primary)' }}>{formatMonthLabel(selectedMonth)}</strong>
          </p>
        </div>
        <button
          id="add-budget-btn"
          type="button"
          className="btn btn-primary btn-sm"
          onClick={onAddBudget}
        >
          <Plus size={15} />
          Add budget
        </button>
      </div>

      {categories.length > 0 && (
        <section className="budget-summary">
          <div className="kpi-card">
            <div className="kpi-label">Category budgets</div>
            <div className="kpi-value tabular">{formatCurrency(summary.totalLimit, currency)}</div>
            <div className="kpi-foot">
              {categories.length} active {categories.length === 1 ? 'category' : 'categories'}
            </div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Spent against budgets</div>
            <div className="kpi-value tabular">{formatCurrency(summary.totalSpent, currency)}</div>
            <div className="kpi-foot">{summary.pct}% of monthly allocation used</div>
          </div>
          <div className="kpi-card">
            <div className="kpi-label">Remaining</div>
            <div
              className="kpi-value tabular"
              style={{ color: summary.remaining < 0 ? 'var(--expense)' : 'var(--income)' }}
            >
              {formatCurrency(summary.remaining, currency)}
            </div>
            <div className="kpi-foot">
              {summary.remaining < 0 ? 'Over total budget limit' : 'Available to spend'}
            </div>
          </div>
        </section>
      )}

      {monthBudgets.length === 0 ? (
        <div className="card">
          <div className="empty-state">
            <div className="empty-icon">
              <PiggyBank size={22} />
            </div>
            <div className="empty-title">No budgets set for {formatMonthLabel(selectedMonth)}</div>
            <div className="empty-desc">Set a monthly limit for cash, UPI or an expense category.</div>
            <button type="button" className="btn btn-primary btn-sm" onClick={onAddBudget}>
              <Plus size={15} />
              Create first budget
            </button>
          </div>
        </div>
      ) : (
        <section className="budget-grid">
          {monthBudgets.map((b) => {
            const spent = spendByCategory.get(b.category) ?? 0;
            const pct = b.limit > 0 ? Math.round((spent / b.limit) * 100) : 0;
            const clampedPct = Math.min(100, pct);
            const remaining = Math.round((b.limit - spent) * 100) / 100;
            const status =
              Math.round(spent * 100) > Math.round(b.limit * 100) ? 'over' : pct >= 80 ? 'warn' : 'safe';

            return (
              <div key={b.id} className="card budget-card">
                <div className="budget-head">
                  <div className="budget-head-left">
                    <CategoryIcon category={b.category} theme={theme} size={17} />
                    <div>
                      <div className="budget-cat-name">{b.category}</div>
                    </div>
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      className={`badge ${
                        status === 'over'
                          ? 'badge-expense'
                          : status === 'warn'
                            ? 'badge-warning'
                            : 'badge-income'
                      }`}
                    >
                      {status === 'over' ? 'Exceeded' : status === 'warn' ? 'Near limit' : 'On track'}
                    </span>
                    <button
                      type="button"
                      className="btn-icon"
                      style={{ width: 30, height: 30 }}
                      onClick={() => onEditBudget(b)}
                      aria-label={`Edit ${b.category} budget`}
                    >
                      <Pencil size={14} />
                    </button>
                  </div>
                </div>

                <div className="budget-amounts">
                  <span className="budget-spent tabular">{formatCurrency(spent, currency)}</span>
                  <span className="budget-limit tabular">of {formatCurrency(b.limit, currency)}</span>
                </div>

                <div className="progress-track">
                  <div className={`progress-fill ${status}`} style={{ width: `${clampedPct}%` }} />
                </div>

                <div className="budget-foot">
                  <span>{pct}% used</span>
                  <span
                    className="tabular"
                    style={{
                      color: remaining < 0 ? 'var(--expense)' : undefined,
                      fontWeight: remaining < 0 ? 600 : 500,
                    }}
                  >
                    {remaining >= 0
                      ? `${formatCurrency(remaining, currency)} left`
                      : `${formatCurrency(Math.abs(remaining), currency)} over`}
                  </span>
                </div>
              </div>
            );
          })}
        </section>
      )}
    </>
  );
}
