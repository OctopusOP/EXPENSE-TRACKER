import { useState } from 'react';
import { Banknote, Landmark } from 'lucide-react';
import type { UserSettings } from '../types';
import { accounts, balances, cents } from '../utils/accounts';
import { formatCurrency } from '../utils/format';

interface Props {
  values: ReturnType<typeof balances>;
  settings: UserSettings;
  onSave: (opening: NonNullable<UserSettings['opening']>) => Promise<void>;
}

export function Accounts({ values, settings, onSave }: Props) {
  const [editing, setEditing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(false);
  return (
    <section className="card account-panel">
      <div className="account-line">
        <h2 className="card-title">Account balances</h2>
        <button
          type="button"
          className="auth-link"
          disabled={saving}
          onClick={() => {
            setError(false);
            setEditing(!editing);
          }}
        >
          {editing ? 'Cancel' : 'Set balances'}
        </button>
      </div>
      {editing ? (
        <form
          onSubmit={async (e) => {
            e.preventDefault();
            const data = new FormData(e.currentTarget);
            const opening = { ...(settings.opening ?? { Cash: 0, UPI: 0 }) };
            for (const key of accounts) {
              opening[key] =
                (cents(opening[key]) + cents(Number(data.get(key))) - cents(values[key])) / 100;
            }
            setSaving(true);
            try {
              await onSave(opening);
              setEditing(false);
            } catch {
              setError(true);
            } finally {
              setSaving(false);
            }
          }}
        >
          <p className="card-subtitle">
            Enter what you have now. This adjusts opening balances without adding income.
          </p>
          <div className="account-grid">
            {accounts.map((key) => (
              <label key={key} className="field">
                <span className="field-label">{key === 'Cash' ? 'Cash in hand' : 'UPI account'}</span>
                <input
                  className="input"
                  type="number"
                  name={key}
                  step="0.01"
                  inputMode="decimal"
                  required
                  defaultValue={values[key]}
                />
              </label>
            ))}
          </div>
          {error && <p role="alert">Could not save balances. Please try again.</p>}
          <button className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save balances'}
          </button>
        </form>
      ) : (
        <div className="account-grid">
          {accounts.map((key) => (
            <div key={key} className="account-value">
              {key === 'Cash' ? <Banknote /> : <Landmark />}
              <div>
                <span>{key === 'Cash' ? 'Cash in hand' : 'UPI account'}</span>
                <strong>{formatCurrency(values[key], settings.currency)}</strong>
              </div>
            </div>
          ))}
        </div>
      )}
      {values.other !== 0 && (
        <div className="account-line loan-line">
          <span>Other methods · net</span>
          <b>{formatCurrency(values.other, settings.currency)}</b>
        </div>
      )}
      {values.loans.map(([name, value]) => (
        <div key={name} className="account-line loan-line">
          <span>
            {name} · {value > 0 ? 'Owes you' : 'Extra received'}
          </span>
          <b>{formatCurrency(Math.abs(value) / 100, settings.currency)}</b>
        </div>
      ))}
    </section>
  );
}
