import { useState, type FormEvent } from 'react';
import { Download, LogOut, Moon, Sun } from 'lucide-react';
import { CURRENCIES } from '../constants/categories';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import type { Budget, CurrencyCode, ThemeMode, Transaction, UserSettings } from '../types';
import { exportJSON, exportTransactionsToCSV } from '../utils/format';

interface Props {
  settings: UserSettings;
  transactions: Transaction[];
  budgets: Budget[];
  onUpdateSettings: (patch: Partial<UserSettings>) => Promise<void>;
}

export function SettingsView({ settings, transactions, budgets, onUpdateSettings }: Props) {
  const { user, updateDisplayName, logOut } = useAuth();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [savingName, setSavingName] = useState(false);

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    if (!displayName.trim()) return;
    setSavingName(true);
    try {
      await updateDisplayName(displayName);
      showToast('Profile name updated');
    } catch {
      showToast('Could not update profile name', 'error');
    } finally {
      setSavingName(false);
    }
  };

  return (
    <div className="settings-grid">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Account profile</h2>
            <p className="card-subtitle">Your name and email address</p>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <form onSubmit={handleSaveName} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <label className="field">
              <span className="field-label">Display name</span>
              <input
                type="text"
                className="input"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                required
              />
            </label>
            <label className="field">
              <span className="field-label">Email address</span>
              <input type="email" className="input" value={user?.email ?? ''} disabled />
            </label>
            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="btn btn-primary btn-sm" disabled={savingName}>
                {savingName ? 'Saving...' : 'Save profile'}
              </button>
              <button type="button" className="btn btn-secondary btn-sm" onClick={logOut}>
                <LogOut size={14} />
                Sign out
              </button>
            </div>
          </form>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Preferences</h2>
            <p className="card-subtitle">Display currency and appearance</p>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          <label className="field">
            <span className="field-label">Primary currency</span>
            <select
              id="settings-currency"
              className="select"
              value={settings.currency}
              onChange={(e) => {
                onUpdateSettings({ currency: e.target.value as CurrencyCode });
              }}
            >
              {CURRENCIES.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.symbol} — {c.label}
                </option>
              ))}
            </select>
          </label>

          <div className="field">
            <span className="field-label">Theme</span>
            <div className="segmented">
              <button
                type="button"
                className={`segmented-btn ${settings.theme === 'light' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ theme: 'light' as ThemeMode })}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7,
                }}
              >
                <Sun size={15} />
                Light
              </button>
              <button
                type="button"
                className={`segmented-btn ${settings.theme === 'dark' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ theme: 'dark' as ThemeMode })}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: 7,
                }}
              >
                <Moon size={15} />
                Dark
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Data &amp; exports</h2>
            <p className="card-subtitle">Download your transactions or a full backup</p>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => exportTransactionsToCSV(transactions, 'expense-tracker-all-transactions.csv')}
            >
              <Download size={14} />
              Export CSV
            </button>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() =>
                exportJSON({ exportedAt: new Date().toISOString(), transactions, budgets, settings })
              }
            >
              <Download size={14} />
              Backup JSON
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
