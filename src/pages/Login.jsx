import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { homeFor } from '../components/Layout';
import { Alert } from '../components/common';
import { ROLES, USE_MOCK } from '../config';
import { DEMO_ACCOUNTS } from '../services/mock';

export default function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [form, setForm] = useState({ username: '', password: '' });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to={homeFor(user.role)} replace />;

  const submit = async (e) => {
    e.preventDefault();
    if (!form.username.trim() || !form.password) return setError('Please enter your username and password.');
    setBusy(true);
    setError('');
    try {
      const u = await login(form.username, form.password);
      const from = location.state?.from?.pathname;
      navigate(from && from !== '/' ? from : homeFor(u.role), { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="login">
      <div className="login__intro">
        <span className="brand__mark brand__mark--lg" aria-hidden="true">♥</span>
        <h1>AI-Based Multilingual Emotional Distress Detection &amp; Safety Support System</h1>
        <p>
          Analyzes text in <strong>English</strong>, <strong>Urdu</strong> and <strong>Roman Urdu</strong> to help
          authorized reviewers identify possible emotional distress and suicidal ideation early — with explanations and
          human oversight.
        </p>
        <ul className="login__points">
          <li>Four-level risk classification with model confidence</li>
          <li>SHAP / LIME explanations of each prediction</li>
          <li>High-risk results routed to an authorized human reviewer</li>
        </ul>
        <p className="small login__note">An assistive early-identification tool — not a clinical diagnosis.</p>
      </div>

      <form className="card login__form" onSubmit={submit} noValidate>
        <h2>Sign in</h2>
        {error && <Alert>{error}</Alert>}
        <label className="field">
          <span>Username</span>
          <input
            autoComplete="username"
            value={form.username}
            onChange={(e) => setForm({ ...form, username: e.target.value })}
            autoFocus
          />
        </label>
        <label className="field">
          <span>Password</span>
          <input
            type="password"
            autoComplete="current-password"
            value={form.password}
            onChange={(e) => setForm({ ...form, password: e.target.value })}
          />
        </label>
        <button className="btn btn--primary btn--block" disabled={busy}>
          {busy ? 'Signing in…' : 'Sign in'}
        </button>

        {USE_MOCK && (
          <div className="demo-accounts">
            <div className="eyebrow">Demo accounts (mock mode)</div>
            {DEMO_ACCOUNTS.map((a) => (
              <button
                type="button"
                key={a.username}
                className="demo-account"
                onClick={() => setForm({ username: a.username, password: a.password })}
              >
                <strong>{ROLES[a.role]}</strong>
                <span className="muted small">{a.username} / {a.password}</span>
              </button>
            ))}
          </div>
        )}
      </form>
    </div>
  );
}
