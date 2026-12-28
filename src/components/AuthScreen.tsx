import { useState, type FormEvent } from 'react';
import { AlertCircle, ArrowRight, Eye, EyeOff, Lock, Mail, User, Wallet } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { useToast } from '../contexts/ToastContext';

type AuthMode = 'signin' | 'signup' | 'reset';

export function AuthScreen() {
  const { signIn, signUp, signInWithGoogle, resetPassword } = useAuth();
  const { showToast } = useToast();

  const [mode, setMode] = useState<AuthMode>('signin');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [resetSent, setResetSent] = useState(false);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setResetSent(false);
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      if (mode === 'signin') {
        await signIn(email, password);
        showToast('Signed in successfully');
      } else if (mode === 'signup') {
        await signUp(name, email, password);
        showToast('Account created. Welcome to Expense Tracker!');
      } else {
        await resetPassword(email);
        setResetSent(true);
        showToast('Password reset link sent to your email', 'info');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogle = async () => {
    setError('');
    setSubmitting(true);
    try {
      await signInWithGoogle();
      showToast('Signed in with Google');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google sign-in failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="auth-page">
      <aside className="auth-aside">
        <div className="brand-mark">
          <div className="brand-logo">
            <Wallet size={22} />
          </div>
          Expense Tracker
        </div>
        <h1>
          Your money,
          <br />
          <em>in focus.</em>
        </h1>
        <div className="glass-balance" aria-hidden="true">
          <span>Total balance</span>
          <strong>₹1,24,850</strong>
          <svg viewBox="0 0 300 80" fill="none">
            <defs>
              <linearGradient id="mist" x2="0" y2="1">
                <stop stopColor="#a0ffe7" stopOpacity=".45" />
                <stop offset="1" stopColor="#a0ffe7" stopOpacity="0" />
              </linearGradient>
            </defs>
            <path
              d="M0 65 Q14 64 27 52 T55 50 T84 43 T111 38 T145 30 T180 29 T214 25 T246 20 T285 9 L285 80 H0Z"
              fill="url(#mist)"
            />
            <path
              d="M0 65 Q14 64 27 52 T55 50 T84 43 T111 38 T145 30 T180 29 T214 25 T246 20 T285 9"
              stroke="#a0ffe7"
              strokeWidth="3"
              strokeLinecap="round"
            />
            <circle cx="285" cy="9" r="9" fill="#a0ffe7" opacity=".3" />
            <circle cx="285" cy="9" r="4" fill="#a0ffe7" />
          </svg>
        </div>
      </aside>
      <main className="auth-main">
        <div className="auth-card">
          <div className="auth-header">
            <h2>
              {mode === 'signin' && 'Welcome back'}
              {mode === 'signup' && 'Create your account'}
              {mode === 'reset' && 'Reset your password'}
            </h2>
            <p>
              {mode === 'signin' && 'Sign in to your Expense Tracker account.'}
              {mode === 'signup' && 'Set up your personal account.'}
              {mode === 'reset' && 'Enter your email and we will send a recovery link.'}
            </p>
          </div>

          {error && (
            <div className="form-error" role="alert">
              <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 1 }} />
              <span>{error}</span>
            </div>
          )}

          {resetSent && (
            <div
              className="badge badge-income"
              style={{ width: '100%', padding: '10px 12px', borderRadius: 8, whiteSpace: 'normal' }}
            >
              Recovery instructions have been sent to {email}. Check your inbox.
            </div>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {mode === 'signup' && (
              <label className="field">
                <span className="field-label">Full name</span>
                <div className="input-with-icon">
                  <span className="input-icon-left">
                    <User size={16} />
                  </span>
                  <input
                    id="auth-name"
                    type="text"
                    className="input"
                    placeholder="Your full name"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    autoComplete="name"
                  />
                </div>
              </label>
            )}

            <label className="field">
              <span className="field-label">Email address</span>
              <div className="input-with-icon">
                <span className="input-icon-left">
                  <Mail size={16} />
                </span>
                <input
                  id="auth-email"
                  type="email"
                  className="input"
                  placeholder="you@example.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                  autoComplete="email"
                />
              </div>
            </label>

            {mode !== 'reset' && (
              <label className="field">
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <span className="field-label">Password</span>
                  {mode === 'signin' && (
                    <button
                      type="button"
                      className="auth-link"
                      style={{ fontSize: 12 }}
                      onClick={() => switchMode('reset')}
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="input-with-icon">
                  <span className="input-icon-left">
                    <Lock size={16} />
                  </span>
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    className="input"
                    style={{ paddingRight: 40 }}
                    placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    minLength={6}
                    autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
                  />
                  <button
                    type="button"
                    className="btn-icon input-icon-right"
                    style={{ width: 30, height: 30 }}
                    onClick={() => setShowPassword((v) => !v)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
                  </button>
                </div>
              </label>
            )}

            <button
              id="auth-submit-btn"
              type="submit"
              className="btn btn-primary btn-lg w-full"
              disabled={submitting}
              style={{ marginTop: 4 }}
            >
              {submitting
                ? 'Please wait...'
                : mode === 'signin'
                  ? 'Sign in'
                  : mode === 'signup'
                    ? 'Create account'
                    : 'Send reset link'}
              {!submitting && <ArrowRight size={16} />}
            </button>
          </form>

          {mode !== 'reset' && (
            <>
              <div className="auth-divider">or</div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <button
                  id="auth-google-btn"
                  type="button"
                  className="btn btn-secondary w-full"
                  onClick={handleGoogle}
                  disabled={submitting}
                >
                  <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.11-6.72-4.96H1.29v3.14C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.24c-.24-.72-.38-1.49-.38-2.24s.14-1.52.38-2.24V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.99-3.14z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.99 3.14c.95-2.85 3.6-4.96 6.72-4.96z"
                    />
                  </svg>
                  Continue with Google
                </button>
              </div>
            </>
          )}

          <div className="auth-footer">
            {mode === 'signin' && (
              <>
                New to Expense Tracker?{' '}
                <button type="button" className="auth-link" onClick={() => switchMode('signup')}>
                  Create an account
                </button>
              </>
            )}
            {mode === 'signup' && (
              <>
                Already have an account?{' '}
                <button type="button" className="auth-link" onClick={() => switchMode('signin')}>
                  Sign in
                </button>
              </>
            )}
            {mode === 'reset' && (
              <>
                Remembered your password?{' '}
                <button type="button" className="auth-link" onClick={() => switchMode('signin')}>
                  Back to sign in
                </button>
              </>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
