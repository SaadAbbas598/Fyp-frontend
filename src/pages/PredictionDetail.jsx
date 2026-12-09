import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../services/api';
import { useAsync } from '../utils/useAsync';
import { REVIEW_DECISIONS } from '../config';
import { formatDateTime } from '../utils/text';
import { Alert, PageHeader, Spinner, StatusTag } from '../components/common';
import { ExplanationView, ResultCard } from '../components/ResultView';

export default function PredictionDetail() {
  const { id } = useParams();
  const { data, error, loading, reload } = useAsync(() => api.getPrediction(id), [id]);
  const [record, setRecord] = useState(null);
  const rec = record?.id === id ? record : data;

  const [form, setForm] = useState({ decision: '', notes: '' });
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState(null);

  const save = async (e) => {
    e.preventDefault();
    if (!form.decision) return setMsg({ type: 'error', text: 'Please choose a review decision.' });
    setSaving(true);
    setMsg(null);
    try {
      const updated = await api.submitReview(id, form);
      setRecord(updated);
      setForm({ decision: '', notes: '' });
      setMsg({ type: 'success', text: 'Review recorded.' });
    } catch (err) {
      // FR-8.4: never show a failed save as completed.
      setMsg({ type: 'error', text: `The review was NOT saved: ${err.message}` });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="page">
      <PageHeader
        title={`Prediction ${id}`}
        subtitle={rec ? `Analyzed ${formatDateTime(rec.created_at)}` : undefined}
        actions={<Link to="/review" className="btn btn--ghost btn--sm">← Review queue</Link>}
      />
      {loading && <Spinner />}
      {error && <Alert title="This record could not be loaded" onRetry={error.status === 404 ? undefined : reload}>{error.message}</Alert>}
      {rec && !loading && (
        <div className="detail-grid">
          <div className="detail-main">
            <section className="card">
              <h3>Submitted text</h3>
              {rec.text_retained ? (
                <blockquote className={`submitted-text${rec.language === 'ur' ? ' urdu' : ''}`} dir="auto">{rec.text}</blockquote>
              ) : (
                <p className="muted">
                  The submitter did not allow the text to be stored, so only the prediction is available. Follow the
                  organisation's procedure if contact is needed.
                </p>
              )}
            </section>
            <section className="card">
              <h3>Explanation</h3>
              <ExplanationView explanation={rec.explanation} language={rec.language} />
            </section>
          </div>

          <div className="detail-side">
            <ResultCard result={rec} />
            <section className="card">
              <div className="section-head">
                <h3>Human review</h3>
                <StatusTag status={rec.review_status} />
              </div>
              {rec.reviews?.length ? (
                <ul className="review-list">
                  {rec.reviews.map((r, i) => (
                    <li key={i}>
                      <strong>{REVIEW_DECISIONS[r.decision] || r.decision}</strong>
                      {r.notes && <p>{r.notes}</p>}
                      <span className="muted small">{r.reviewer} · {formatDateTime(r.created_at)}</span>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="muted">No review has been recorded yet.</p>
              )}

              <form onSubmit={save} className="review-form">
                <h4>Record a review</h4>
                {msg && <Alert type={msg.type}>{msg.text}</Alert>}
                <fieldset className="radio-group">
                  <legend className="sr-only">Decision</legend>
                  {Object.entries(REVIEW_DECISIONS).map(([k, v]) => (
                    <label key={k} className="radio">
                      <input type="radio" name="decision" value={k} checked={form.decision === k} onChange={() => setForm({ ...form, decision: k })} />
                      <span>{v}</span>
                    </label>
                  ))}
                </fieldset>
                <label className="field">
                  <span>Notes (optional)</span>
                  <textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Avoid adding unnecessary personal information." />
                </label>
                <button className="btn btn--primary" disabled={saving}>{saving ? 'Saving…' : 'Save review'}</button>
              </form>
            </section>
          </div>
        </div>
      )}
    </div>
  );
}
