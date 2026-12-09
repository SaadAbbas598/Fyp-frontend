import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../services/api';
import { useAsync } from '../utils/useAsync';
import { CATEGORIES, CATEGORY_ORDER, LANGUAGES, REVIEW_STATUS } from '../config';
import { formatDateTime, pct, truncate } from '../utils/text';
import { Alert, EmptyState, LanguageTag, PageHeader, RiskBadge, Spinner, StatusTag } from '../components/common';

/** Shared table used by Prediction History and the Review Queue. */
export function PredictionTable({ rows }) {
  const navigate = useNavigate();
  if (!rows.length) return <EmptyState title="No records match these filters" />;
  return (
    <div className="table-wrap">
      <table className="table table--clickable table--stack">
        <thead>
          <tr>
            <th>Reference</th><th>Time</th><th>Category</th><th className="num">Confidence</th>
            <th>Language</th><th>Text</th><th>Review</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.id} onClick={() => navigate(`/predictions/${r.id}`)}>
              <td data-label="Reference" className="cell-title"><Link to={`/predictions/${r.id}`} onClick={(e) => e.stopPropagation()}>{r.id}</Link></td>
              <td data-label="Time" className="nowrap">{formatDateTime(r.created_at)}</td>
              <td data-label="Category"><RiskBadge category={r.category} size="sm" short /></td>
              <td data-label="Confidence" className="num">{pct(r.confidence, 0)}</td>
              <td data-label="Language"><LanguageTag language={r.language} /></td>
              <td data-label="Text" className="text-cell" dir="auto">
                {r.text_retained ? truncate(r.text, 70) : <span className="muted">Not retained</span>}
              </td>
              <td data-label="Review"><StatusTag status={r.review_status} /></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function Predictions() {
  const [filters, setFilters] = useState({ category: '', language: '', status: '' });
  const { data, error, loading, reload } = useAsync(() => api.listPredictions(filters), [JSON.stringify(filters)]);
  const set = (k) => (e) => setFilters({ ...filters, [k]: e.target.value });

  return (
    <div className="page">
      <PageHeader title="Prediction History" subtitle="All stored predictions. Text appears only where the submitter allowed it to be stored." />
      <div className="card">
        <div className="filters">
          <label className="field field--inline">
            <span>Category</span>
            <select value={filters.category} onChange={set('category')}>
              <option value="">All</option>
              {CATEGORY_ORDER.map((c) => <option key={c} value={c}>{CATEGORIES[c].label}</option>)}
            </select>
          </label>
          <label className="field field--inline">
            <span>Language</span>
            <select value={filters.language} onChange={set('language')}>
              <option value="">All</option>
              {Object.values(LANGUAGES).map((l) => <option key={l.key} value={l.key}>{l.label}</option>)}
            </select>
          </label>
          <label className="field field--inline">
            <span>Review status</span>
            <select value={filters.status} onChange={set('status')}>
              <option value="">All</option>
              {Object.entries(REVIEW_STATUS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
            </select>
          </label>
          {data && <span className="muted small filters__count">{data.count} records</span>}
        </div>
        {loading && <Spinner />}
        {error && <Alert title="Records could not be loaded" onRetry={reload}>{error.message}</Alert>}
        {data && !loading && <PredictionTable rows={data.results} />}
      </div>
    </div>
  );
}
