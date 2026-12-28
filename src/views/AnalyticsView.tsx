import { useMemo, useState } from 'react';
import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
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
  const [cumulative, setCumulative] = useState(false);
  const monthTxs = useMemo(
    () => transactions.filter((t) => t.date.startsWith(selectedMonth)),
    [transactions, selectedMonth],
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
    let running = 0;
    return Array.from({ length: daysInMonth }, (_, i) => {
      const day = i + 1;
      running += map.get(day) ?? 0;
      return {
        Total: Math.round(running * 100) / 100,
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

  const peak = dailySeries.reduce((best, day) => (day.Spent > best.Spent ? day : best));
  const activeDays = dailySeries.filter((day) => day.Spent > 0).length;
  const gridColor = 'var(--border-subtle)';
  const tickColor = 'var(--text-muted)';
  const tooltipBg = 'var(--bg-surface)';
  const tooltipBorder = 'var(--border)';

  return (
    <>
      <section className="insight-grid" aria-label="Monthly spending summary">
        <article className="card insight-total">
          <span>Total spent</span>
          <strong>{formatCurrency(totalExpense, currency)}</strong>
          <small>{formatMonthLabel(selectedMonth)}</small>
        </article>
        <article className="card">
          <span>Average expense</span>
          <strong>
            {formatCurrency(expenses.length ? totalExpense / expenses.length : 0, currency)}
          </strong>
          <small>
            {expenses.length} {expenses.length === 1 ? 'payment' : 'payments'}
          </small>
        </article>
        <article className="card">
          <span>Highest daily spend</span>
          <strong>{formatCurrency(peak.Spent, currency)}</strong>
          <small>
            {activeDays ? peak.day + ' ' + formatMonthLabel(selectedMonth) : 'No expenses yet'}
          </small>
        </article>
      </section>
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Spending over time</h2>
            <p className="card-subtitle">
              {activeDays} {activeDays === 1 ? 'day' : 'days'} with expenses
            </p>
          </div>
          <div className="chart-toggle">
            {['Daily', 'Cumulative'].map((label, i) => (
              <button
                key={label}
                type="button"
                aria-pressed={cumulative === Boolean(i)}
                onClick={() => setCumulative(Boolean(i))}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <div className="card-body">
          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={dailySeries} margin={{ top: 8, right: 8, left: -8, bottom: 0 }}>
                <defs>
                  <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="var(--accent)" stopOpacity={0.38} />
                    <stop offset="95%" stopColor="var(--accent)" stopOpacity={0.01} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="day"
                  tick={{ fill: tickColor, fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  tick={{ fill: tickColor, fontSize: 11.5 }}
                  axisLine={false}
                  tickLine={false}
                  tickFormatter={(v) => formatCurrency(v, currency, true)}
                />
                <Tooltip itemStyle={{color:'var(--text-primary)'}}
                  contentStyle={{
                    background: tooltipBg, color:'var(--text-primary)',
                    border: `1px solid ${tooltipBorder}`,
                    borderRadius: 10,
                    fontSize: 12.5,
                  }}
                  formatter={(v) => formatCurrency(Number(v), currency)}
                  labelFormatter={(l) => `${l} ${formatMonthLabel(selectedMonth)}`}
                />
                <Area
                  isAnimationActive={false}
                  type="monotone"
                  dataKey={cumulative ? 'Total' : 'Spent'}
                  stroke="var(--accent)"
                  strokeWidth={2.2}
                  fill="url(#spendFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <section className="dashboard-charts">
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
            <div>
              {categoryTable.map((row, i) => (
                <div className="share-row" key={row.category}>
                  <div className="share-line">
                    <div className="tx-left">
                      <CategoryIcon category={row.category} theme={theme} size={16} />
                      <div>
                        <b>{row.category}</b>
                        <small>
                          {row.count} × {formatCurrency(row.avg, currency)} avg.
                        </small>
                      </div>
                    </div>
                    <div className="text-right tabular">
                      <b>{formatCurrency(row.total, currency)}</b>
                      <small>{row.share.toFixed(1)}%</small>
                    </div>
                  </div>
                  <div className="share-track">
                    <div
                      style={{
                        width: row.share + '%',
                        background: ['#8365f6', '#13ba9b', '#f0819f', '#edab48', '#5595ef'][i % 5],
                      }}
                    />
                  </div>
                </div>
              ))}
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
