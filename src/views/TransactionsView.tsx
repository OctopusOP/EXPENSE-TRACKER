import { sign } from '../utils/accounts';
import { useMemo, useState } from 'react';
import {
  ArrowDownUp,
  Download,
  Pencil,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { CategoryIcon } from '../components/CategoryIcon';
import { ALL_CATEGORIES, PAYMENT_METHODS } from '../constants/categories';
import type { CurrencyCode, ThemeMode, Transaction, TransactionType } from '../types';
import {
  exportTransactionsToCSV,
  formatCurrency,
  formatDateDisplay,
  formatMonthLabel,
} from '../utils/format';

interface Props {
  transactions: Transaction[];
  selectedMonth: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onDeleteTransaction: (id: string) => void;
}

export function TransactionsView({
  transactions,
  selectedMonth,
  currency,
  theme,
  onAddTransaction,
  onEditTransaction,
  onDeleteTransaction,
}: Props) {
  const [search, setSearch] = useState('');
  const [scope, setScope] = useState<'month' | 'all'>('month');
  const [typeFilter, setTypeFilter] = useState<'all' | TransactionType>('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [methodFilter, setMethodFilter] = useState('all');
  const [sortBy, setSortBy] = useState<'date' | 'amount'>('date');
  const [sortDir, setSortDir] = useState<'desc' | 'asc'>('desc');

  const toggleSort = (col: 'date' | 'amount') => {
    if (sortBy === col) {
      setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
    } else {
      setSortBy(col);
      setSortDir('desc');
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return transactions
      .filter((tx) => (scope === 'month' ? tx.date.startsWith(selectedMonth) : true))
      .filter((tx) => (typeFilter === 'all' ? true : tx.type === typeFilter))
      .filter((tx) => (categoryFilter === 'all' ? true : tx.category === categoryFilter))
      .filter((tx) => (methodFilter === 'all' ? true : tx.paymentMethod === methodFilter || (tx.type === "transfer" && ["Cash","UPI"].includes(methodFilter))))
      .filter((tx) => {
        if (!q) return true;
        return (
          tx.title.toLowerCase().includes(q) ||
          tx.category.toLowerCase().includes(q) ||
          (tx.notes ?? '').toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const cmp = sortBy === 'date' ? a.date.localeCompare(b.date) : a.amount - b.amount;
        return sortDir === 'desc' ? -cmp : cmp;
      });
  }, [transactions, scope, selectedMonth, typeFilter, categoryFilter, methodFilter, search, sortBy, sortDir]);

  const totals = useMemo(() => {
    const income = filtered.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = filtered.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    return { income, expense, net: income - expense };
  }, [filtered]);

  return (
    <>
      <div className="card">
        <div className="card-body" style={{ paddingBottom: 16 }}>
          <div className="toolbar">
            <div className="toolbar-filters">
              <div className="input-with-icon search-box">
                <span className="input-icon-left">
                  <Search size={15} />
                </span>
                <input
                  id="tx-search"
                  type="text"
                  className="input"
                  style={{ height: 38 }}
                  placeholder="Search merchant, category, notes..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </div>

              <select
                className="select filter-select"
                value={scope}
                onChange={(e) => setScope(e.target.value as 'month' | 'all')}
                aria-label="Date scope"
              >
                <option value="month">{formatMonthLabel(selectedMonth)}</option>
                <option value="all">All time</option>
              </select>

              <select
                className="select filter-select"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value as 'all' | TransactionType)}
                aria-label="Filter by type"
              >
                <option value="all">All types</option>
                <option value="expense">Expenses</option>
                <option value="income">Income</option>
                <option value="transfer">Transfers</option>
                <option value="lent">Money lent</option>
                <option value="repaid">Repaid to me</option>
              </select>

              <select
                className="select filter-select"
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                aria-label="Filter by category"
              >
                <option value="all">All categories</option>
                {['Cash → UPI','UPI → Cash','Money lent','Repaid to me'].map(label=><option key={label}>{label}</option>)}
                {ALL_CATEGORIES.map((c) => (
                  <option key={c.name} value={c.name}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                className="select filter-select"
                value={methodFilter}
                onChange={(e) => setMethodFilter(e.target.value)}
                aria-label="Filter by payment method"
              >
                <option value="all">All methods</option>
                {PAYMENT_METHODS.map((pm) => (
                  <option key={pm} value={pm}>
                    {pm}
                  </option>
                ))}
              </select>
            </div>

            <button
              id="tx-export-csv"
              type="button"
              className="btn btn-secondary btn-sm"
              style={{ height: 38 }}
              disabled={filtered.length === 0}
              onClick={() => exportTransactionsToCSV(filtered, `expense-tracker-${scope === 'month' ? selectedMonth : 'all'}.csv`)}
            >
              <Download size={15} />
              Export CSV
            </button>
          </div>

          <div
            style={{
              display: 'flex',
              gap: 20,
              flexWrap: 'wrap',
              marginTop: 14,
              paddingTop: 12,
              borderTop: '1px solid var(--border-subtle)',
              fontSize: 12.5,
              color: 'var(--text-muted)',
            }}
          >
            <span>
              <strong style={{ color: 'var(--text-primary)' }}>{filtered.length}</strong> entries
            </span>
            <span>
              Income: <strong className="delta-up tabular">{formatCurrency(totals.income, currency)}</strong>
            </span>
            <span>
              Expenses: <strong className="delta-down tabular">{formatCurrency(totals.expense, currency)}</strong>
            </span>
            <span>
              Net:{' '}
              <strong className={`tabular ${totals.net >= 0 ? 'delta-up' : 'delta-down'}`}>
                {totals.net >= 0 ? '+' : ''}
                {formatCurrency(totals.net, currency)}
              </strong>
            </span>
          </div>
        </div>
      </div>

      <div className="card" style={{ overflow: 'hidden' }}>
        {filtered.length === 0 ? (
          <div className="empty-state">
            <div className="empty-title">No matching transactions</div>
            <div className="empty-desc">Try adjusting your filters or record a new transaction.</div>
            <button type="button" className="btn btn-primary btn-sm" onClick={onAddTransaction}>
              <Plus size={15} />
              Add transaction
            </button>
          </div>
        ) : (
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Transaction</th>
                  <th>Category</th>
                  <th>Method</th>
                  <th>
                    <button type="button" className="sort-btn" onClick={() => toggleSort('date')}>
                      Date
                      <ArrowDownUp size={12} />
                    </button>
                  </th>
                  <th className="text-right">
                    <button type="button" className="sort-btn" onClick={() => toggleSort('amount')}>
                      Amount
                      <ArrowDownUp size={12} />
                    </button>
                  </th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((tx) => (
                  <tr key={tx.id}>
                    <td>
                      <div className="tx-left">
                        <CategoryIcon category={tx.category} theme={theme} size={16} />
                        <div className="tx-meta">
                          <div className="tx-title">{tx.title}</div>
                          {tx.notes && (
                            <div className="tx-sub" style={{ maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                              {tx.notes}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-neutral">{tx.category}</span>
                    </td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13 }}>{tx.paymentMethod}</td>
                    <td style={{ color: 'var(--text-secondary)', fontSize: 13, whiteSpace: 'nowrap' }}>
                      {formatDateDisplay(tx.date)}
                    </td>
                    <td className="text-right">
                      <span className={`tx-amount tabular ${tx.type}`}>
                        {sign[tx.type]}
                        {formatCurrency(tx.amount, currency)}
                      </span>
                    </td>
                    <td className="text-right" style={{ whiteSpace: 'nowrap' }}>
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={() => onEditTransaction(tx)}
                        title="Edit"
                        aria-label={`Edit ${tx.title}`}
                      >
                        <Pencil size={15} />
                      </button>
                      <button
                        type="button"
                        className="btn-icon"
                        onClick={() => {
                          if (window.confirm('Delete this transaction?')) onDeleteTransaction(tx.id);
                        }}
                        title="Delete"
                        aria-label={`Delete ${tx.title}`}
                      >
                        <Trash2 size={15} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
