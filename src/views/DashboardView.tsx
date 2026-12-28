import { useMemo } from 'react';
import {
  ArrowDownLeft,
  ArrowRight,
  ArrowUpRight,
  Percent,
  Plus,
  Wallet,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CategoryIcon } from '../components/CategoryIcon';
import { getCategoryMeta } from '../constants/categories';
import type { AppView, CurrencyCode, ThemeMode, Transaction } from '../types';
import {
  formatCurrency,
  formatDateDisplay,
  formatMonthLabel,
  getRecentMonthKeys,
  shiftMonth,
} from '../utils/format';

interface Props {
  transactions: Transaction[];
  selectedMonth: string;
  currency: CurrencyCode;
  theme: ThemeMode;
  onAddTransaction: () => void;
  onEditTransaction: (tx: Transaction) => void;
  onNavigate: (view: AppView) => void;
}

export function DashboardView({
  transactions,
  selectedMonth,
  currency,
  theme,
  onAddTransaction,
  onEditTransaction,
  onNavigate,
}: Props) {
  const prevMonth = shiftMonth(selectedMonth, -1);

  const stats = useMemo(() => {
    const currentTxs = transactions.filter((t) => t.date.startsWith(selectedMonth));
    const prevTxs = transactions.filter((t) => t.date.startsWith(prevMonth));

    const income = currentTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const expense = currentTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const net = income - expense;
    const savingsRate = income > 0 ? Math.round((net / income) * 100) : 0;

    const prevIncome = prevTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const prevExpense = prevTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);

    const allIncome = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
    const allExpense = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
    const totalBalance = allIncome - allExpense;

    const incomeDelta = prevIncome > 0 ? Math.round(((income - prevIncome) / prevIncome) * 100) : null;
    const expenseDelta = prevExpense > 0 ? Math.round(((expense - prevExpense) / prevExpense) * 100) : null;

    return {
      currentTxs,
      income,
      expense,
      net,
      savingsRate,
      totalBalance,
      incomeDelta,
      expenseDelta,
    };
  }, [transactions, selectedMonth, prevMonth]);

  const cashflowData = useMemo(() => {
    const months = getRecentMonthKeys(6, selectedMonth);
    return months.map((m) => {
      const mTxs = transactions.filter((t) => t.date.startsWith(m));
      return {
        month: formatMonthLabel(m, true),
        Income: Math.round(mTxs.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0)),
        Expenses: Math.round(mTxs.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0)),
      };
    });
  }, [transactions, selectedMonth]);

  const categoryBreakdown = useMemo(() => {
    const map = new Map<string, number>();
    stats.currentTxs
      .filter((t) => t.type === 'expense')
      .forEach((t) => map.set(t.category, (map.get(t.category) ?? 0) + t.amount));

    const total = Array.from(map.values()).reduce((a, b) => a + b, 0);
    const sorted = Array.from(map.entries())
      .map(([name, value]) => ({
        name,
        value,
        color: getCategoryMeta(name).color,
        pct: total > 0 ? Math.round((value / total) * 100) : 0,
      }))
      .sort((a, b) => b.value - a.value);

    if (sorted.length <= 5) return sorted;
    const top = sorted.slice(0, 4);
    const restVal = sorted.slice(4).reduce((s, c) => s + c.value, 0);
    return [
      ...top,
      {
        name: 'Other',
        value: restVal,
        color: '#94A3B8',
        pct: total > 0 ? Math.round((restVal / total) * 100) : 0,
      },
    ];
  }, [stats.currentTxs]);

  const recentTxs = stats.currentTxs.slice(0, 6);
  const gridColor = theme === 'dark' ? '#263040' : '#EDF2F7';
  const tickColor = theme === 'dark' ? '#94A3B8' : '#64748B';
  const tooltipBg = theme === 'dark' ? '#151B23' : '#FFFFFF';
  const tooltipBorder = theme === 'dark' ? '#263040' : '#E2E8F0';

  return (
    <>
      <section className="kpi-grid" aria-label="Financial summary">
        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Total balance</span>
            <div className="kpi-icon" style={{ background: 'var(--accent-soft)', color: 'var(--accent-text)' }}>
              <Wallet size={16} />
            </div>
          </div>
          <div className="kpi-value tabular">{formatCurrency(stats.totalBalance, currency)}</div>
          <div className="kpi-foot">
            Net this month:{' '}
            <span className={stats.net >= 0 ? 'delta-up tabular' : 'delta-down tabular'}>
              {stats.net >= 0 ? '+' : ''}
              {formatCurrency(stats.net, currency)}
            </span>
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Monthly income</span>
            <div className="kpi-icon" style={{ background: 'var(--income-soft)', color: 'var(--income)' }}>
              <ArrowDownLeft size={16} />
            </div>
          </div>
          <div className="kpi-value tabular">{formatCurrency(stats.income, currency)}</div>
          <div className="kpi-foot">
            {stats.incomeDelta !== null ? (
              <>
                <span className={stats.incomeDelta >= 0 ? 'delta-up' : 'delta-down'}>
                  {stats.incomeDelta >= 0 ? '+' : ''}
                  {stats.incomeDelta}%
                </span>{' '}
                vs last month
              </>
            ) : (
              formatMonthLabel(selectedMonth)
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Monthly expenses</span>
            <div className="kpi-icon" style={{ background: 'var(--expense-soft)', color: 'var(--expense)' }}>
              <ArrowUpRight size={16} />
            </div>
          </div>
          <div className="kpi-value tabular">{formatCurrency(stats.expense, currency)}</div>
          <div className="kpi-foot">
            {stats.expenseDelta !== null ? (
              <>
                <span className={stats.expenseDelta <= 0 ? 'delta-up' : 'delta-down'}>
                  {stats.expenseDelta >= 0 ? '+' : ''}
                  {stats.expenseDelta}%
                </span>{' '}
                vs last month
              </>
            ) : (
              `${stats.currentTxs.filter((t) => t.type === 'expense').length} transactions`
            )}
          </div>
        </div>

        <div className="kpi-card">
          <div className="kpi-top">
            <span className="kpi-label">Savings rate</span>
            <div className="kpi-icon" style={{ background: 'var(--info-soft)', color: 'var(--info)' }}>
              <Percent size={16} />
            </div>
          </div>
          <div className="kpi-value tabular">{stats.savingsRate}%</div>
          <div className="kpi-foot">
            {stats.savingsRate >= 20
              ? 'Healthy monthly buffer'
              : stats.income === 0
                ? 'Add income to calculate'
                : 'Below 20% target'}
          </div>
        </div>
      </section>

      <section className="dashboard-charts">
        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Cashflow trend</h2>
              <p className="card-subtitle">Income vs expenses over the last 6 months</p>
            </div>
          </div>
          <div className="card-body">
            <div className="chart-container">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={cashflowData} barGap={6} margin={{ top: 8, right: 6, left: -8, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                  <XAxis dataKey="month" tick={{ fill: tickColor, fontSize: 12 }} axisLine={false} tickLine={false} />
                  <YAxis
                    tick={{ fill: tickColor, fontSize: 11.5 }}
                    axisLine={false}
                    tickLine={false}
                    tickFormatter={(v) => formatCurrency(v, currency, true)}
                  />
                  <Tooltip
                    cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(15,23,42,0.04)' }}
                    contentStyle={{
                      background: tooltipBg,
                      border: `1px solid ${tooltipBorder}`,
                      borderRadius: 10,
                      boxShadow: 'var(--shadow-md)',
                      fontSize: 12.5,
                    }}
                    formatter={(value) => formatCurrency(Number(value), currency)}
                  />
                  <Bar dataKey="Income" fill="#8063f0" radius={[6, 6, 0, 0]} maxBarSize={28} />
                  <Bar dataKey="Expenses" fill={theme === 'dark' ? '#50d7bf' : '#28bda5'} radius={[6, 6, 0, 0]} maxBarSize={28} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Spending by category</h2>
              <p className="card-subtitle">{formatMonthLabel(selectedMonth)}</p>
            </div>
          </div>
          <div className="card-body">
            {categoryBreakdown.length === 0 ? (
              <div className="empty-state" style={{ padding: '32px 12px' }}>
                <div className="empty-title">No expenses this month</div>
                <div className="empty-desc">Add an expense to see your category breakdown.</div>
              </div>
            ) : (
              <div className="donut-wrap">
                <div className="donut-chart-box">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={categoryBreakdown}
                        dataKey="value"
                        nameKey="name"
                        isAnimationActive={false}
                        innerRadius={56}
                        outerRadius={82}
                        paddingAngle={2.5}
                        stroke="none"
                      >
                        {categoryBreakdown.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          background: tooltipBg,
                          border: `1px solid ${tooltipBorder}`,
                          borderRadius: 10,
                          fontSize: 12.5,
                        }}
                        formatter={(val) => formatCurrency(Number(val), currency)}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>

                <div className="legend-list">
                  {categoryBreakdown.map((item) => (
                    <div key={item.name} className="legend-row">
                      <div className="legend-left">
                        <span className="legend-dot" style={{ background: item.color }} />
                        <span className="legend-name">{item.name}</span>
                      </div>
                      <span className="legend-val tabular">{item.pct}%</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      <section className="card">
        <div className="card-header" style={{ paddingBottom: 14 }}>
          <div>
            <h2 className="card-title">Recent transactions</h2>
            <p className="card-subtitle">Click any entry to view or edit details</p>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            onClick={() => onNavigate('transactions')}
          >
            View all
            <ArrowRight size={14} />
          </button>
        </div>

        {recentTxs.length === 0 ? (
          <div className="empty-state">
            <div className="empty-title">No transactions in {formatMonthLabel(selectedMonth)}</div>
            <div className="empty-desc">
              Record your first income or expense to start building your ledger.
            </div>
            <button type="button" className="btn btn-primary btn-sm" onClick={onAddTransaction}>
              <Plus size={15} />
              Add transaction
            </button>
          </div>
        ) : (
          <div className="tx-list">
            {recentTxs.map((tx) => (
              <div
                key={tx.id}
                className="tx-row tx-row-clickable"
                onClick={() => onEditTransaction(tx)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => e.key === 'Enter' && onEditTransaction(tx)}
              >
                <div className="tx-left">
                  <CategoryIcon category={tx.category} theme={theme} />
                  <div className="tx-meta">
                    <div className="tx-title">{tx.title}</div>
                    <div className="tx-sub">
                      <span>{tx.category}</span>
                      <span>·</span>
                      <span>{formatDateDisplay(tx.date)}</span>
                    </div>
                  </div>
                </div>
                <div className="tx-right">
                  <span className={`tx-amount tabular ${tx.type}`}>
                    {tx.type === 'income' ? '+' : '-'}
                    {formatCurrency(tx.amount, currency)}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </>
  );
}
