import { useMemo } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { CategoryIcon } from '../components/CategoryIcon';
import type { CurrencyCode, ThemeMode, Transaction } from '../types';
import { formatCurrency, formatMonthLabel } from '../utils/format';

interface Props {
  transactions: Transaction[];
  selectedMonth: string;
  currency: CurrencyCode;
  theme: ThemeMode;
}

export function AnalyticsView({ transactions, selectedMonth, currency, theme }: Props) {
  const monthTxs = useMemo(
    () => transactions.filter((t) => t.date.startsWith(selectedMonth)),
    [transactions, selectedMonth]
  );

  const expenses = useMemo(() => monthTxs.filter((t) => t.type === 'expense'), [monthTxs]);
  const totalExpense = useMemo(() => expenses.reduce((s, t) => s + t.amount, 0), [expenses]);

  const dailySeries = useMemo(() => {
    const [y, m] = selectedMonth.split('-').map(Number);
    const daysInMonth = new Date(y, m, 0).getDate();
    const map = new Map<number, number>();
    expenses.forEach((t) => {
      const day = Number(t.date.split('-')[2]);
      map.set(day, (map.get(day) ?? 0) + t.amount);
    });
    return Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      return {
        day: String(day),
        Spent: Math.round((map.get(day) ?? 0) * 100) / 100,
      };
    });
  }, [expenses, selectedMonth]);

  const categoryTable = useMemo(() => {
    const map = new Map<string, { total: number; count: number }>();
    expenses.forEach((t) => {
      const prev = map.get(t.category) ?? { total: 0, count: 0 };
      map.set(t.category, { total: prev.total + t.amount, count: prev.count + 1 });
    });
    return Array.from(map.entries())
      .map(([category, info]) => ({
        category,
        total: info.total,
        count: info.count,
        avg: info.total / info.count,
        share: totalExpense > 0 ? (info.total / totalExpense) * 100 : 0,
      }))
      .sort((a, b) => b.total - a.total);
  }, [expenses, totalExpense]);

  const topMerchants = useMemo(() => {
    const map = new Map<string, { total: number; count: number; category: string }>();
    expenses.forEach((t) => {
      const prev = map.get(t.title) ?? { total: 0, count: 0, category: t.category };
      map.set(t.title, { total: prev.total + t.amount, count: prev.count + 1, category: t.category });
    });
    return Array.from(map.entries())
      .map(([title, info]) => ({ title, ...info }))
      .sort((a, b) => b.total - a.total)
      .slice(0, 6);
  }, [expenses]);

  const gridColor = theme === 'dark' ? '#263040' : '#EDF2F7';
  const tickColor = theme === 'dark' ? '#94A3B8' : '#64748B';
  const tooltipBg = theme === 'dark' ? '#151B23' : '#FFFFFF';
  const tooltipBorder = theme === 'dark' ? '#263040' : '#E2E8F0';

  return (
    <>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Daily spending pace</h2>
            <p className="card-subtitle">Outflows recorded across {formatMonthLabel(selectedMonth)}</p>
          </div>
          <span className="badge badge-neutral tabular">
            Avg / tx:{' '}
            {expenses.length > 0 ? formatCurrency(totalExpense / expenses.length, currency) : formatCurrency(0, currency)}
          </span>
        </div>
        <div className="card-body">
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#0F766E" stopOpacity={0.22} />
                    <stop offset="95%" stopColor="#0F766E" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis dataKey="day" tick={{ fill: tickColor, fontSize: 11.5 }} axisLine={false} tickLine={false} />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                />
                <Tooltip
                  contentStyle={{
                    background: tooltipBg,
                    border: `1px solid ${tooltipBorder}`,
                    borderRadius: 10,
                    fontSize: 12.5,
                  }}
                  formatter={(v) => formatCurrency(Number(v), currency)}
                  labelFormatter={(l) => `${formatMonthLabel(selectedMonth, true)} ${l}`}
                />
                <Area
                  type="monotone"
                  dataKey="Spent"
                  stroke="#0F766E"
                  strokeWidth={2.2}
                  fill="url(#spendFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <section className="dashboard-charts" style={{ gridTemplateColumns: '1.35fr 1fr' }}>
        <div className="card" style={{ overflow: 'hidden' }}>
          <div className="card-header" style={{ paddingBottom: 14 }}>
            <div>
              <h2 className="card-title">Category breakdown</h2>
              <p className="card-subtitle">Share of total monthly expenses</p>
            </div>
          </div>
          {categoryTable.length === 0 ? (
            <div className="empty-state">
              <div className="empty-title">No expense data yet</div>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Category</th>
                    <th className="text-right">Count</th>
                    <th className="text-right">Average</th>
                    <th className="text-right">Share</th>
                    <th className="text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {categoryTable.map((row) => (
                    <tr key={row.category}>
                      <td>
                        <div className="tx-left">
                          <CategoryIcon category={row.category} theme={theme} size={15} />
                          <span style={{ fontWeight: 600 }}>{row.category}</span>
                        </div>
                      </td>
                      <td className="text-right tabular" style={{ color: 'var(--text-muted)' }}>
                        {row.count}
                      </td>
                      <td className="text-right tabular" style={{ color: 'var(--text-secondary)' }}>
                        {formatCurrency(row.avg, currency)}
                      </td>
                      <td className="text-right tabular" style={{ color: 'var(--text-muted)' }}>
                        {row.share.toFixed(1)}%
                      </td>
                      <td className="text-right tabular" style={{ fontWeight: 700 }}>
                        {formatCurrency(row.total, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="card-header" style={{ paddingBottom: 10 }}>
            <div>
              <h2 className="card-title">Top expenses</h2>
              <p className="card-subtitle">Largest merchants &amp; payees</p>
            </div>
          </div>
          {topMerchants.length === 0 ? (
            <div className="empty-state">
              <div className="empty-title">No merchants to display</div>
            </div>
          ) : (
            <div className="tx-list">
              {topMerchants.map((item) => (
                <div key={item.title} className="tx-row">
                  <div className="tx-left">
                    <CategoryIcon category={item.category} theme={theme} size={16} />
                    <div className="tx-meta">
                      <div className="tx-title">{item.title}</div>
                      <div className="tx-sub">
                        {item.category} · {item.count} {item.count === 1 ? 'entry' : 'entries'}
                      </div>
                    </div>
                  </div>
                  <div className="tx-amount tabular expense">{formatCurrency(item.total, currency)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
