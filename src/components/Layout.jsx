import { useEffect, useState } from 'react';
import { NavLink, Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { ROLES, USE_MOCK } from '../config';
import { ErrorBoundary } from './common';

export const NAV = [
  { to: '/analyze', label: 'Analyze Text', icon: '✎', roles: ['submitter', 'reviewer', 'researcher', 'admin'] },
  { to: '/dashboard', label: 'Dashboard', icon: '▦', roles: ['reviewer', 'researcher', 'admin'] },
  { to: '/review', label: 'Review Queue', icon: '⚑', roles: ['reviewer', 'admin'] },
  { to: '/predictions', label: 'Prediction History', icon: '☰', roles: ['reviewer', 'admin'] },
  { to: '/evaluation', label: 'Model Evaluation', icon: '◔', roles: ['researcher', 'reviewer', 'admin'] },
  { to: '/admin/users', label: 'User Management', icon: '⚙', roles: ['admin'] },
  { to: '/help', label: 'Help & Limitations', icon: '?', roles: ['submitter', 'reviewer', 'researcher', 'admin'] },
];

export const homeFor = (role) => (role === 'submitter' ? '/analyze' : '/dashboard');

export function Layout() {
  const { user, logout } = useAuth();
  const [open, setOpen] = useState(false);
  const location = useLocation();

  // Close the mobile drawer on navigation and on Escape; lock page scroll while it is open.
  useEffect(() => setOpen(false), [location.pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.classList.add('no-scroll');
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.classList.remove('no-scroll');
    };
  }, [open]);

  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;

  const items = NAV.filter((n) => n.roles.includes(user.role));
  return (
    <div className="shell">
      <a href="#main-content" className="skip-link">Skip to content</a>
      <aside className={`sidebar${open ? ' sidebar--open' : ''}`}>
        <div className="brand">
          <span className="brand__mark" aria-hidden="true">♥</span>
          <div className="brand__text">
            <div className="brand__name">Distress Detection</div>
            <div className="brand__sub">&amp; Safety Support</div>
          </div>
          <button
            className="menu-btn"
            aria-label={open ? 'Close navigation' : 'Open navigation'}
            aria-expanded={open}
            aria-controls="main-nav"
            onClick={() => setOpen((o) => !o)}
          >
            <span aria-hidden="true">{open ? '✕' : '☰'}</span>
          </button>
        </div>
        <div className="sidebar__panel" id="main-nav">
          <nav aria-label="Main">
            {items.map((n) => (
              <NavLink key={n.to} to={n.to} className="nav-link" title={n.label}>
                <span className="nav-link__icon" aria-hidden="true">{n.icon}</span>
                <span className="nav-link__label">{n.label}</span>
              </NavLink>
            ))}
          </nav>
          <div className="sidebar__user">
            <div className="avatar" aria-hidden="true" title={`${user.name} — ${ROLES[user.role]}`}>{user.name?.[0] || '?'}</div>
            <div className="sidebar__user-info">
              <div className="sidebar__user-name">{user.name}</div>
              <div className="sidebar__user-role">{ROLES[user.role]}</div>
            </div>
            <button className="btn btn--ghost btn--sm signout" onClick={logout} title="Sign out">
              <span className="signout__icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="M16 17l5-5-5-5" /><path d="M21 12H9" /></svg>
              </span>
              <span className="signout__label">Sign out</span>
            </button>
          </div>
        </div>
      </aside>
      {open && <div className="nav-overlay" onClick={() => setOpen(false)} aria-hidden="true" />}
      <main className="main" id="main-content" tabIndex={-1}>
        {USE_MOCK && (
          <div className="demo-banner" role="note">
            <strong>Demo mode:</strong> using the built-in mock API with a keyword heuristic, not a trained model. Data is
            stored only in this browser.
          </div>
        )}
        <ErrorBoundary key={location.pathname}>
          <Outlet />
        </ErrorBoundary>
        <footer className="footer">
          AI-Based Multilingual Emotional Distress Detection and Safety Support System · UET Lahore FYP · Assistive tool —
          not a substitute for professional care.
        </footer>
      </main>
    </div>
  );
}

/** FR-8.3: restricts a route to the listed roles. */
export function RequireRole({ roles, children }) {
  const { user } = useAuth();
  if (!roles.includes(user?.role))
    return (
      <div className="page">
        <div className="card empty-state">
          <strong>Access restricted</strong>
          <p className="muted">Your role ({ROLES[user?.role]}) does not have permission to view this page.</p>
        </div>
      </div>
    );
  return children;
}
