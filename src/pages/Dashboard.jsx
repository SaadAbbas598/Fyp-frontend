import { Link } from 'react-router-dom';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useAsync } from '../utils/useAsync';
import { CATEGORIES, CATEGORY_ORDER, LANGUAGES, LANGUAGE_ORDER } from '../config';
import { formatDateTime, pct } from '../utils/text';
import { Alert, EmptyState, LanguageTag, PageHeader, RiskBadge, Spinner, StatTile, StatusTag } from '../components/common';
import { ColumnChart, HBarChart } from '../components/charts';

export default function Dashboard() {
  const { hasRole } = useAuth();
  const { data, error, loading, reload } = useAsync(() => api.dashboardSummary());
  const canReview = hasRole('reviewer', 'admin');

  return (
    <div className="page">
      <PageHeader
        title="Dashboard"
        subtitle="Overview of analyzed text, risk categories and items awaiting human review."
        actions={<button className="btn btn--ghost btn--sm" onClick={reload}>Refresh</button>}
      />
      {loading && <Spinner label="Loading dashboard…" />}
      {error && <Alert title="Dashboard data could not be loaded" onRetry={reload}>{error.message}</Alert>}
      {data && !loading && (
        <>
          <div className="stat-grid">
            <StatTile label="Total analyses" value={data.total} />
            <StatTile label="Flagged high-risk" value={data.flagged} icon="▲" hint={data.total ? `${pct(data.flagged / data.total)} of all analyses` : undefined} />
            <StatTile label="Pending review" value={data.pending_review} icon="⚑" hint={canReview && data.pending_review ? <Link to="/review">Open review queue →</Link> : 'No action needed'} />
            <StatTile label="Reviewed" value={data.reviewed} icon="✓" />
          </div>

          {data.total === 0 ? (
            <div className="card"><EmptyState title="No analyses yet">Submitted text will be summarised here.</EmptyState></div>
          ) : (
            <>
              <div className="grid-2">
                <section className="card">
                  <h3>Predictions by risk category</h3>
                  <HBarChart
                    ariaLabel="Predictions by risk category"
                    items={CATEGORY_ORDER.map((k) => ({
                      key: k,
                      label: CATEGORIES[k].label,
                      icon: CATEGORIES[k].icon,
                      value: data.by_category[k] || 0,
                      color: CATEGORIES[k].color,
                      sub: pct((data.by_category[k] || 0) / data.total),
                    }))}
                  />
                </section>
                <section className="card">
                  <h3>Submissions by language</h3>
                  <HBarChart
                    ariaLabel="Submissions by language"
                    items={LANGUAGE_ORDER.map((k) => ({
                      key: k,
                      label: LANGUAGES[k].label,
                      value: data.by_language[k] || 0,
                      color: LANGUAGES[k].color,
                      sub: pct((data.by_language[k] || 0) / data.total),
                    }))}
                  />
                </section>
              </div>

              <section className="card">
                <h3>Submissions over the last 14 days</h3>
                <ColumnChart
                  ariaLabel="Submissions per day, last 14 days"
                  data={data.daily.map((d) => ({
                    key: d.date,
                    value: d.count,
                    label: new Date(d.date).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' }),
                    short: new Date(d.date).toLocaleDateString(undefined, { day: 'numeric', month: 'short' }),
                  }))}
                />
              </section>

              <section className="card">
                <div className="section-head">
                  <h3>Recent analyses</h3>
                  {canReview && <Link to="/predictions">View all →</Link>}
                </div>
                <div className="table-wrap">
                  <table className="table table--stack">
                    <thead>
                      <tr><th>Reference</th><th>Time</th><th>Category</th><th>Language</th><th className="num">Confidence</th><th>Review</th></tr>
                    </thead>
                    <tbody>
                      {data.recent.map((r) => (
                        <tr key={r.id}>
                          <td data-label="Reference" className="cell-title">{canReview ? <Link to={`/predictions/${r.id}`}>{r.id}</Link> : r.id}</td>
                          <td data-label="Time" className="nowrap">{formatDateTime(r.created_at)}</td>
                          <td data-label="Category"><RiskBadge category={r.category} size="sm" short /></td>
                          <td data-label="Language"><LanguageTag language={r.language} /></td>
                          <td data-label="Confidence" className="num">{pct(r.confidence, 0)}</td>
                          <td data-label="Review"><StatusTag status={r.review_status} /></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </>
      )}
    </div>
  );
}
