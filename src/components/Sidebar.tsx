import {
  ArrowLeftRight,
  BarChart3,
  LayoutDashboard,
  LogOut,
  PiggyBank,
  Settings,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import type { AppView } from '../types';
import { getInitials } from '../utils/format';

interface Props {
  activeView: AppView;
  mobileOpen: boolean;
  onSelect: (view: AppView) => void;
  onCloseMobile: () => void;
}

const NAV_ITEMS: { id: AppView; label: string; icon: typeof LayoutDashboard }[] = [
  { id: 'dashboard', label: 'Overview', icon: LayoutDashboard },
  { id: 'transactions', label: 'Transactions', icon: ArrowLeftRight },
  { id: 'budgets', label: 'Budgets', icon: PiggyBank },
  { id: 'analytics', label: 'Analytics', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function Sidebar({ activeView, mobileOpen, onSelect, onCloseMobile }: Props) {
  const { user, isDemoMode, logOut } = useAuth();

  return (
    <>
      <div
        className={`sidebar-backdrop ${mobileOpen ? 'open' : ''}`}
        onClick={onCloseMobile}
        aria-hidden="true"
      />
      <aside className={`sidebar ${mobileOpen ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-brand">
          <div className="brand-mark">
            <div className="brand-logo">
              <Wallet size={17} strokeWidth={2.3} />
            </div>
            <span>Ledgerly</span>
          </div>
          <button
            type="button"
            className="btn-icon mobile-menu-btn"
            onClick={onCloseMobile}
            aria-label="Close navigation"
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                id={`nav-${item.id}`}
                type="button"
                className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                onClick={() => {
                  onSelect(item.id);
                  onCloseMobile();
                }}
              >
                <Icon size={18} strokeWidth={activeView === item.id ? 2.2 : 1.9} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="sidebar-footer">
          <div className="sync-pill" title={isDemoMode ? 'Stored locally in browser' : 'Synced with Cloud Firestore'}>
            <span className={`sync-dot ${isDemoMode ? 'demo' : 'live'}`} />
            <span>{isDemoMode ? 'Local Demo Mode' : 'Firestore Synced'}</span>
          </div>

          {user && (
            <div className="user-mini">
              <div className="avatar">{getInitials(user.displayName)}</div>
              <div className="user-mini-info">
                <div className="user-mini-name">{user.displayName}</div>
                <div className="user-mini-email">{user.email}</div>
              </div>
              <button
                id="sidebar-logout-btn"
                type="button"
                className="btn-icon"
                onClick={logOut}
                title="Sign out"
                aria-label="Sign out"
              >
                <LogOut size={16} />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
