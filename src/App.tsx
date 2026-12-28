import { useEffect, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Menu, Moon, Plus, Sun } from 'lucide-react';
import { Accounts } from './components/Accounts';
import { balances } from './utils/accounts';
import { AuthScreen } from './components/AuthScreen';
import { BudgetModal } from './components/BudgetModal';
import { Sidebar } from './components/Sidebar';
import { TransactionModal } from './components/TransactionModal';
import { useAuth } from './contexts/AuthContext';
import { useToast } from './contexts/ToastContext';
import {
  addTransaction,
  deleteBudget,
  deleteTransaction,
  subscribeBudgets,
  subscribeSettings,
  subscribeTransactions,
  updateSettings,
  updateTransaction,
  upsertBudget,
} from './services/dataService';
import type { AppView, Budget, BudgetInput, Transaction, TransactionInput, UserSettings } from './types';
import { formatMonthLabel, getCurrentMonthKey, shiftMonth } from './utils/format';
import { AnalyticsView } from './views/AnalyticsView';
import { BudgetsView } from './views/BudgetsView';
import { DashboardView } from './views/DashboardView';
import { SettingsView } from './views/SettingsView';
import { TransactionsView } from './views/TransactionsView';

const VIEW_TITLES: Record<AppView, string> = {
  dashboard: 'Overview',
  transactions: 'Transactions',
  budgets: 'Budgets',
  analytics: 'Analytics',
  settings: 'Settings',
};

export function App() {
  const { user, loading: authLoading } = useAuth();
  const { showToast } = useToast();

  const [activeView, setActiveView] = useState<AppView>('dashboard');
  const [selectedMonth, setSelectedMonth] = useState<string>(getCurrentMonthKey());
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [transactions, setTransactions] = useState<Transaction[]>([]);
  const [budgets, setBudgets] = useState<Budget[]>([]);
  const [settings, setSettings] = useState<UserSettings>({ currency: 'INR', theme: 'light' });
  const [dataLoading, setDataLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  // Modals
  const [txModalOpen, setTxModalOpen] = useState(false);
  const [editingTx, setEditingTx] = useState<Transaction | null>(null);
  const [budgetModalOpen, setBudgetModalOpen] = useState(false);
  const [editingBudget, setEditingBudget] = useState<Budget | null>(null);

  const monthBudgetCategories = useMemo(
    () => budgets.filter((b) => b.month === selectedMonth).map((b) => b.category),
    [budgets, selectedMonth]
  );

  // Sync theme to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', settings.theme);
  }, [settings.theme]);

  // Real-time data subscriptions scoped to authenticated user
  useEffect(() => {
    if (!user?.uid) return;

    const pending = new Set(['transactions', 'budgets', 'settings']);
    const ready = (key: string) => {
      pending.delete(key);
      if (!pending.size) setDataLoading(false);
    };
    const fail = () => setLoadFailed(true);
    const unsubTx = subscribeTransactions(
      user.uid,
      (list) => {
        setTransactions(list);
        ready('transactions');
      },
      fail
    );

    const unsubBudgets = subscribeBudgets(
      user.uid,
      (list) => {
        setBudgets(list);
        ready('budgets');
      },
      fail
    );

    const unsubSettings = subscribeSettings(
      user.uid,
      (next) => {
        setSettings(next);
        ready('settings');
      },
      fail
    );

    return () => {
      unsubTx();
      unsubBudgets();
      unsubSettings();
    };
  }, [user?.uid]);

  const handleOpenAddTx = () => {
    setEditingTx(null);
    setTxModalOpen(true);
  };

  const handleEditTx = (tx: Transaction) => {
    setEditingTx(tx);
    setTxModalOpen(true);
  };

  const handleSaveTx = async (data: TransactionInput, id?: string) => {
    if (!user) return;
    if (id) {
      await updateTransaction(user.uid, id, data);
      showToast('Transaction updated');
    } else {
      await addTransaction(user.uid, data);
      showToast('Transaction added');
    }
  };

  const handleDeleteTx = async (id: string) => {
    if (!user) return;
    await deleteTransaction(user.uid, id);
    showToast('Transaction deleted', 'info');
  };

  const handleSaveBudget = async (data: BudgetInput) => {
    if (!user) return;
    await upsertBudget(user.uid, data);
    showToast('Budget target saved');
  };

  const handleDeleteBudget = async (id: string) => {
    if (!user) return;
    await deleteBudget(user.uid, id);
    showToast('Budget removed', 'info');
  };

  const handleUpdateSettings = async (patch: Partial<UserSettings>) => {
    if (!user) return;
    try {
      await updateSettings(user.uid, patch);
      if (patch.currency) showToast('Currency updated to ' + patch.currency);
    } catch {
      showToast('Could not save preferences. Please try again.', 'error');
    }
  };

  if (authLoading) {
    return (
      <div className="loader-screen">
        <div className="spinner" />
        <span style={{ fontSize: 13.5 }}>Loading Expense Tracker...</span>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  const values = balances(transactions, settings.opening);
  const accountPanel = (
    <Accounts
      values={values}
      settings={settings}
      onSave={(opening) => updateSettings(user.uid, { opening })}
    />
  );
  return (
    <div className="app-shell">
      <Sidebar
        activeView={activeView}
        mobileOpen={mobileMenuOpen}
        onSelect={(view) => {
          setActiveView(view);
          window.scrollTo({ top: 0 });
        }}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="main-area">
        <header className="topbar">
          <div className="topbar-left">
            <button
              type="button"
              className="btn-icon mobile-menu-btn"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={20} />
            </button>
            <h1 className="page-title">{VIEW_TITLES[activeView]}</h1>
          </div>

          <div className="topbar-actions">
            {activeView !== 'settings' && (
              <div className="month-picker" role="group" aria-label="Select month">
                <button
                  type="button"
                  className="btn-icon"
                  style={{ width: 28, height: 28 }}
                  onClick={() => setSelectedMonth((m) => shiftMonth(m, -1))}
                  aria-label="Previous month"
                >
                  <ChevronLeft size={16} />
                </button>
                <time className="month-picker-label" dateTime={selectedMonth} aria-live="polite">{formatMonthLabel(selectedMonth)}</time>
                <button
                  type="button"
                  className="btn-icon"
                  style={{ width: 28, height: 28 }}
                  onClick={() => setSelectedMonth((m) => shiftMonth(m, 1))}
                  aria-label="Next month"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            )}

            <button
              id="theme-toggle-btn"
              type="button"
              className="btn-icon"
              onClick={() =>
                handleUpdateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })
              }
              title={settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              aria-label="Toggle theme"
            >
              {settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            <button
              id="add-tx-btn"
              disabled={loadFailed || dataLoading}
              aria-label="Add transaction"
              type="button"
              className="btn btn-primary btn-sm"
              style={{ height: 36 }}
              onClick={handleOpenAddTx}
            >
              <Plus size={16} />
              <span className="btn-label-desktop">Add transaction</span>
            </button>
          </div>
        </header>

        <main className="content">
          {loadFailed ? (
            <div className="empty-state" role="alert">
              <p>We couldn’t load your account. Please try again.</p>
              <button className="btn btn-primary" onClick={() => window.location.reload()}>
                Retry
              </button>
            </div>
          ) : dataLoading ? (
            <div className="empty-state" style={{ padding: '80px 20px' }}>
              <div className="spinner" />
              <span style={{ color: 'var(--text-muted)', fontSize: 13.5 }}>Syncing your ledger...</span>
            </div>
          ) : (
            <>
              {activeView === 'dashboard' && (
                <DashboardView
                  totalBalance={values.total}
                  accounts={accountPanel}
                  transactions={transactions}
                  selectedMonth={selectedMonth}
                  currency={settings.currency}
                  theme={settings.theme}
                  onAddTransaction={handleOpenAddTx}
                  onEditTransaction={handleEditTx}
                  onNavigate={setActiveView}
                />
              )}

              {activeView === 'transactions' && (
                <TransactionsView
                  transactions={transactions}
                  selectedMonth={selectedMonth}
                  currency={settings.currency}
                  theme={settings.theme}
                  onAddTransaction={handleOpenAddTx}
                  onEditTransaction={handleEditTx}
                  onDeleteTransaction={(id) =>
                    handleDeleteTx(id).catch(() => showToast('Could not delete transaction.', 'error'))
                  }
                />
              )}

              {activeView === 'budgets' && accountPanel}
              {activeView === 'budgets' && (
                <BudgetsView
                  budgets={budgets}
                  transactions={transactions}
                  selectedMonth={selectedMonth}
                  currency={settings.currency}
                  theme={settings.theme}
                  onAddBudget={() => {
                    setEditingBudget(null);
                    setBudgetModalOpen(true);
                  }}
                  onEditBudget={(b) => {
                    setEditingBudget(b);
                    setBudgetModalOpen(true);
                  }}
                />
              )}

              {activeView === 'analytics' && (
                <AnalyticsView
                  transactions={transactions}
                  selectedMonth={selectedMonth}
                  currency={settings.currency}
                  theme={settings.theme}
                />
              )}

              {activeView === 'settings' && (
                <SettingsView
                  settings={settings}
                  transactions={transactions}
                  budgets={budgets}
                  onUpdateSettings={handleUpdateSettings}
                />
              )}
            </>
          )}
        </main>
      </div>

      {txModalOpen && (
        <TransactionModal
          selectedMonth={activeView === 'settings' ? getCurrentMonthKey() : selectedMonth}
          transactions={transactions}
          currency={settings.currency}
          initialTx={editingTx}
          onClose={() => setTxModalOpen(false)}
          onSave={handleSaveTx}
          onDelete={handleDeleteTx}
        />
      )}

      <BudgetModal
        open={budgetModalOpen}
        month={selectedMonth}
        currency={settings.currency}
        existingCategories={monthBudgetCategories}
        initialBudget={editingBudget}
        onClose={() => setBudgetModalOpen(false)}
        onSave={handleSaveBudget}
        onDelete={handleDeleteBudget}
      />
    </div>
  );
}

export default App;
