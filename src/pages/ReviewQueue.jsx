import { useState } from 'react';
import { api } from '../services/api';
import { useAsync } from '../utils/useAsync';
import { Alert, PageHeader, Spinner } from '../components/common';
import { PredictionTable } from './Predictions';

/** FR-7.1 / FR-7.2 / UC-07: high-risk predictions flagged for an authorized reviewer. */
export default function ReviewQueue() {
  const [tab, setTab] = useState('pending');
  const { data, error, loading, reload } = useAsync(
    () => api.listPredictions({ flagged: 'true', status: tab === 'all' ? '' : tab }),
    [tab],
  );

  return (
    <div className="page">
      <PageHeader
        title="Review Queue"
        subtitle="Predictions in the high-risk category, flagged for examination by an authorized reviewer."
        actions={<button className="btn btn--ghost btn--sm" onClick={reload}>Refresh</button>}
      />
      <Alert type="info" title="Reviewer guidance">
        A flag means the model's output matched the high-risk category — it is not a confirmed assessment. Examine the
        text and the explanation, apply professional judgment, and record your decision. Follow your organisation's
        safeguarding procedure for any confirmed concern.
      </Alert>
      <div className="card">
        <div className="tabs" role="tablist">
          {[['pending', 'Pending'], ['reviewed', 'Reviewed'], ['all', 'All flagged']].map(([k, label]) => (
            <button key={k} role="tab" aria-selected={tab === k} className={`tab${tab === k ? ' tab--active' : ''}`} onClick={() => setTab(k)}>
              {label}
              {k === tab && data ? ` (${data.count})` : ''}
            </button>
          ))}
        </div>
        {loading && <Spinner />}
        {error && <Alert title="The review queue could not be loaded" onRetry={reload}>{error.message}</Alert>}
        {data && !loading && <PredictionTable rows={data.results} />}
      </div>
    </div>
  );
}
