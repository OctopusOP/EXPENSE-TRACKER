import { useState, type FormEvent } from 'react';
import {
  Check,
  Copy,
  Database,
  Download,
  LogOut,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { CURRENCIES } from '../constants/categories';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';
import { isFirebaseConfigured } from '../lib/firebase';
import { resetDemoData } from '../services/dataService';
import type { Budget, CurrencyCode, ThemeMode, Transaction, UserSettings } from '../types';
import { exportJSON, exportTransactionsToCSV } from '../utils/format';

interface Props {
  settings: UserSettings;
  transactions: Transaction[];
  budgets: Budget[];
  onUpdateSettings: (patch: Partial<UserSettings>) => Promise<void>;
}

const ENV_TEMPLATE = `NEXT_PUBLIC_FIREBASE_API_KEY=your_api_key
NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
NEXT_PUBLIC_FIREBASE_PROJECT_ID=your_project_id
NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID=1234567890
NEXT_PUBLIC_FIREBASE_APP_ID=1:1234567890:web:abcdef`;

export function SettingsView({ settings, transactions, budgets, onUpdateSettings }: Props) {
  const { user, isDemoMode, updateDisplayName, logOut } = useAuth();
  const { showToast } = useToast();

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [savingName, setSavingName] = useState(false);
  const [copied, setCopied] = useState(false);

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

  const handleCopyEnv = async () => {
    await navigator.clipboard.writeText(ENV_TEMPLATE);
    setCopied(true);
    showToast('Firebase .env template copied', 'info');
    setTimeout(() => setCopied(false), 2000);
  };

  const handleResetDemo = () => {
    if (!user?.uid) return;
    resetDemoData(user.uid);
    showToast('Sample transactions and budgets restored', 'info');
  };

  return (
    <div className="settings-grid">
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Account profile</h2>
            <p className="card-subtitle">Manage your identity and session</p>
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
                showToast(`Currency updated to ${e.target.value}`);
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
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
              >
                <Sun size={15} />
                Light
              </button>
              <button
                type="button"
                className={`segmented-btn ${settings.theme === 'dark' ? 'active' : ''}`}
                onClick={() => onUpdateSettings({ theme: 'dark' as ThemeMode })}
                style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', gap: 7 }}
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
            <p className="card-subtitle">Download backups or reset sample records</p>
          </div>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={() => exportTransactionsToCSV(transactions, 'ledgerly-all-transactions.csv')}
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

          {isDemoMode && (
            <div style={{ paddingTop: 12, borderTop: '1px solid var(--border-subtle)' }}>
              <button type="button" className="btn btn-danger-soft btn-sm" onClick={handleResetDemo}>
                <RotateCcw size={14} />
                Reset sample demo data
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Firebase &amp; database status</h2>
            <p className="card-subtitle">Cloud Firestore &amp; Firebase Auth integration</p>
          </div>
          <span className={`badge ${isFirebaseConfigured ? 'badge-income' : 'badge-warning'}`}>
            <Database size={12} />
            {isFirebaseConfigured ? 'Connected' : 'Demo Mode'}
          </span>
        </div>
        <div className="card-body" style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <p style={{ fontSize: 13, color: 'var(--text-secondary)', lineHeight: 1.55 }}>
            {isFirebaseConfigured
              ? 'Your app is connected to Firebase Authentication and Cloud Firestore. All records sync in real time under users/{uid}.'
              : 'Copy .env.example to .env.local and add your Firebase web app credentials, then deploy firestore.rules to switch from local storage to live Cloud Firestore.'}
          </p>

          <div className="code-block">
            <button
              type="button"
              onClick={handleCopyEnv}
              className="btn btn-ghost btn-sm"
              style={{
                position: 'absolute',
                top: 8,
                right: 8,
                height: 28,
                color: '#CBD5E1',
                background: 'rgba(255,255,255,0.08)',
              }}
            >
              {copied ? <Check size={13} /> : <Copy size={13} />}
              {copied ? 'Copied' : 'Copy'}
            </button>
            <pre style={{ margin: 0 }}>{ENV_TEMPLATE}</pre>
          </div>
        </div>
      </div>
    </div>
  );
}
