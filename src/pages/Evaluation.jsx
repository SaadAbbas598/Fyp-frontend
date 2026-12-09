import { useState } from 'react';
import { api } from '../services/api';
import { useAsync } from '../utils/useAsync';
import { CATEGORIES, LANGUAGES, LANGUAGE_ORDER } from '../config';
import { pct } from '../utils/text';
import { Alert, PageHeader, RiskBadge, Spinner, StatTile } from '../components/common';
import { ConfusionMatrix, HBarChart } from '../components/charts';

const METRICS = [
  { key: 'accuracy', label: 'Accuracy' },
  { key: 'precision', label: 'Precision (macro)' },
  { key: 'recall', label: 'Recall (macro)' },
  { key: 'f1', label: 'F1-score (macro)' },
  { key: 'roc_auc', label: 'ROC-AUC' },
  { key: 'high_risk_recall', label: 'High-risk recall' },
  { key: 'high_risk_fnr', label: 'High-risk false negative rate', lowerIsBetter: true },
];
const FAMILY_ORDER = ['Traditional ML', 'Deep Learning', 'Transformer'];

/** FR-4 / FR-6.3 / UC-06: model comparison, confusion matrix and high-risk error analysis. */
export default function Evaluation() {
  const { data, error, loading, reload } = useAsync(() => api.evaluation());
  const [metric, setMetric] = useState('f1');
  const [selectedId, setSelectedId] = useState(null);

  if (loading) return <div className="page"><Spinner label="Loading evaluation results…" /></div>;
  if (error)
    return (
      <div className="page">
        <PageHeader title="Model Evaluation" />
        <Alert title="Evaluation results are unavailable" onRetry={reload}>{error.message}</Alert>
      </div>
    );
  if (!data?.models?.length)
    return (
      <div className="page">
        <PageHeader title="Model Evaluation" />
        <Alert type="info" title="No evaluation results yet">Results appear here after models have been trained and evaluated.</Alert>
      </div>
    );

  const models = [...data.models].sort((a, b) => FAMILY_ORDER.indexOf(a.family) - FAMILY_ORDER.indexOf(b.family));
  const sel = models.find((m) => m.id === (selectedId || data.selected_model)) || models[0];
  const m = METRICS.find((x) => x.key === metric);
  const best = (key, lower) => {
    const vals = models.map((x) => x[key]);
    return lower ? Math.min(...vals) : Math.max(...vals);
  };

  return (
    <div className="page">
      <PageHeader
        title="Model Evaluation"
        subtitle="Comparison of traditional ML, deep learning and transformer models on the held-out test set."
      />
      {data.placeholder && (
        <Alert type="info" title="Placeholder values">
          These numbers are sample data to build the screens. Replace them with the measured results from your training
          pipeline before any report or demonstration.
        </Alert>
      )}

      <div className="stat-grid">
        <StatTile label="Deployed model" textValue value={models.find((x) => x.id === data.selected_model)?.name || '—'} />
        <StatTile label="Test samples" value={data.dataset.split.test.toLocaleString()} hint={`Train ${data.dataset.split.train.toLocaleString()} · Validation ${data.dataset.split.validation.toLocaleString()}`} />
        <StatTile label="Models compared" value={models.length} />
        <StatTile label="Languages" textValue value={LANGUAGE_ORDER.map((l) => LANGUAGES[l].label).join(', ')} />
      </div>

      <section className="card">
        <h3>Model comparison</h3>
        <p className="muted small">
          Accuracy alone is not enough: for this system the <strong>high-risk recall</strong> and{' '}
          <strong>false negative rate</strong> matter most, because a missed high-risk case is the costliest error.
          Best value per column is highlighted. Select a row to inspect it.
        </p>
        <p className="scroll-hint small muted" aria-hidden="true">Swipe the table sideways to see all metrics →</p>
        <div className="table-wrap">
          <table className="table table--clickable table--sticky-first">
            <thead>
              <tr>
                <th>Model</th><th>Family</th>
                {METRICS.map((x) => <th key={x.key} className="num">{x.label}</th>)}
              </tr>
            </thead>
            <tbody>
              {models.map((row) => (
                <tr key={row.id} onClick={() => setSelectedId(row.id)} className={row.id === sel.id ? 'row--selected' : ''} aria-selected={row.id === sel.id}>
                  <td><strong>{row.name}</strong>{row.id === data.selected_model && <span className="pill">deployed</span>}</td>
                  <td className="muted">{row.family}</td>
                  {METRICS.map((x) => (
                    <td key={x.key} className={`num${row[x.key] === best(x.key, x.lowerIsBetter) ? ' best' : ''}`}>
                      {x.key === 'roc_auc' ? row[x.key].toFixed(2) : pct(row[x.key])}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="card">
        <div className="section-head">
          <h3>{m.label} by model</h3>
          <label className="field field--inline">
            <span>Metric</span>
            <select value={metric} onChange={(e) => setMetric(e.target.value)}>
              {METRICS.map((x) => <option key={x.key} value={x.key}>{x.label}</option>)}
            </select>
          </label>
        </div>
        {m.lowerIsBetter && <p className="muted small">Lower is better.</p>}
        <HBarChart
          ariaLabel={`${m.label} by model`}
          max={metric === 'high_risk_fnr' ? undefined : 1}
          format={(v) => (metric === 'roc_auc' ? v.toFixed(2) : pct(v))}
          items={models.map((row) => ({ key: row.id, label: row.name, value: row[metric], color: '#257de0', sub: row.family }))}
        />
      </section>

      <div className="grid-2">
        <section className="card">
          <div className="section-head">
            <h3>Confusion matrix — {sel.name}</h3>
            <select className="select-auto" aria-label="Model" value={sel.id} onChange={(e) => setSelectedId(e.target.value)}>
              {models.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}
            </select>
          </div>
          <ConfusionMatrix matrix={sel.confusion_matrix} />
        </section>

        <section className="card">
          <h3>Per-category results — {sel.name}</h3>
          <div className="table-wrap">
            <table className="table table--stack">
              <thead><tr><th>Category</th><th className="num">Precision</th><th className="num">Recall</th><th className="num">F1</th><th className="num">Support</th></tr></thead>
              <tbody>
                {sel.per_class.map((c) => (
                  <tr key={c.category}>
                    <td data-label="Category" className="cell-title"><RiskBadge category={c.category} size="sm" short /></td>
                    <td data-label="Precision" className="num">{pct(c.precision)}</td>
                    <td data-label="Recall" className="num">{pct(c.recall)}</td>
                    <td data-label="F1" className="num">{pct(c.f1)}</td>
                    <td data-label="Support" className="num">{c.support}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="fn-callout">
            <span aria-hidden="true">▲</span>
            <div>
              <strong>High-risk error analysis:</strong> {pct(sel.high_risk_recall)} of {CATEGORIES.high_risk_si.label.toLowerCase()} samples were
              detected; {pct(sel.high_risk_fnr)} were missed (predicted as a lower category).
            </div>
          </div>

          <h4>F1-score by language</h4>
          <HBarChart
            ariaLabel="F1-score by language"
            max={1}
            format={(v) => pct(v)}
            items={LANGUAGE_ORDER.map((l) => ({ key: l, label: LANGUAGES[l].label, value: sel.per_language_f1[l], color: LANGUAGES[l].color }))}
          />
          <p className="muted small">Performance can differ across languages and spelling styles (especially Roman Urdu).</p>
        </section>
      </div>
    </div>
  );
}
