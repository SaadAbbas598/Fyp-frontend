import { Component } from 'react';
import { CATEGORIES, LANGUAGES, REVIEW_STATUS } from '../config';

/** Risk category badge — colour is always paired with an icon and a text label. */
export function RiskBadge({ category, size = 'md', short = false }) {
  const c = CATEGORIES[category];
  if (!c) return <span className="badge">Unknown</span>;
  return (
    <span className={`risk-badge risk-badge--${size}`} style={{ '--risk': c.color, '--risk-tint': c.tint }}>
      <span className="risk-badge__icon" aria-hidden="true">{c.icon}</span>
      {short ? c.short : c.label}
    </span>
  );
}

export function LanguageTag({ language }) {
  const l = LANGUAGES[language];
  return (
    <span className="lang-tag">
      <span className="dot" style={{ background: l?.color || '#999' }} aria-hidden="true" />
      {l?.label || 'Unknown'}
    </span>
  );
}

export function StatusTag({ status }) {
  return <span className={`status-tag status-tag--${status}`}>{REVIEW_STATUS[status] || status}</span>;
}

/** FR-5.4 / FR-7.4 / AC-15: AI output is never a clinical diagnosis. */
export function Disclaimer({ compact = false }) {
  if (compact)
    return (
      <p className="disclaimer disclaimer--compact">
        AI-generated estimate — not a clinical diagnosis. Results require careful human interpretation.
      </p>
    );
  return (
    <div className="disclaimer" role="note">
      <strong>This is an AI-generated estimate, not a clinical diagnosis.</strong> The model can be wrong: a
      high-risk result is a signal for human review, not proof that a person is at risk, and a non-risk result is not a
      guarantee that no risk exists. This tool does not replace qualified mental health professionals or emergency
      services.
    </div>
  );
}

export function Alert({ type = 'error', title, children, onRetry }) {
  return (
    <div className={`alert alert--${type}`} role={type === 'error' ? 'alert' : 'status'}>
      <span className="alert__icon" aria-hidden="true">{type === 'error' ? '✕' : type === 'success' ? '✓' : 'i'}</span>
      <div className="alert__body">
        {title && <strong>{title}</strong>}
        {children && <div>{children}</div>}
      </div>
      {onRetry && (
        <button className="btn btn--ghost btn--sm" onClick={onRetry}>
          Try again
        </button>
      )}
    </div>
  );
}

export function Spinner({ label = 'Loading…' }) {
  return (
    <div className="spinner-wrap" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }) {
  return (
    <header className="page-header">
      <div>
        <h1>{title}</h1>
        {subtitle && <p className="muted">{subtitle}</p>}
      </div>
      {actions && <div className="page-header__actions">{actions}</div>}
    </header>
  );
}

export function StatTile({ label, value, hint, icon, textValue = false }) {
  return (
    <div className="card stat-tile">
      <div className="stat-tile__label">
        {icon && <span aria-hidden="true">{icon} </span>}
        {label}
      </div>
      <div className={`stat-tile__value${textValue ? ' stat-tile__value--text' : ''}`}>{value}</div>
      {hint && <div className="stat-tile__hint">{hint}</div>}
    </div>
  );
}

export function EmptyState({ title, children }) {
  return (
    <div className="empty-state">
      <strong>{title}</strong>
      {children && <p className="muted">{children}</p>}
    </div>
  );
}

/** NFR-3.1: a rendering error shows a message instead of a blank screen. */
export class ErrorBoundary extends Component {
  state = { error: null };
  static getDerivedStateFromError(error) {
    return { error };
  }
  render() {
    if (this.state.error)
      return (
        <div className="page">
          <Alert title="Something went wrong while displaying this page.">
            Please reload the page. If the problem continues, contact the administrator.
          </Alert>
        </div>
      );
    return this.props.children;
  }
}
