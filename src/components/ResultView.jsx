import { CATEGORIES, CATEGORY_ORDER, HIGH_RISK_CATEGORY, LANGUAGES, SUPPORT_RESOURCES } from '../config';
import { formatDateTime, pct } from '../utils/text';
import { Disclaimer, LanguageTag, RiskBadge } from './common';
import { HBarChart } from './charts';

// Diverging scale: red pushes toward a higher-risk prediction, blue toward a lower one, gray ≈ neutral.
function tokenStyle(w) {
  if (!w) return undefined;
  const a = Math.min(1, Math.abs(w));
  const rgb = w > 0 ? '220, 60, 61' : '37, 125, 224';
  return { background: `rgba(${rgb}, ${0.12 + a * 0.5})`, boxShadow: `inset 0 -2px 0 rgba(${rgb}, ${0.4 + a * 0.6})` };
}

/** FR-5.3 / UC-05: SHAP or LIME word-level explanation. */
export function ExplanationView({ explanation, language }) {
  if (!explanation)
    return <p className="muted">An explanation is not available for this prediction (not requested, not supported by the selected model, or the text was not retained).</p>;
  const method = explanation.method?.toUpperCase();
  const top = explanation.top_features || [];
  const isUrdu = language === 'ur';
  return (
    <div className="explanation">
      <p className="muted small">
        {method} estimates how much each word pushed the model's prediction. It describes the model's behaviour, not
        the writer's state of mind.
      </p>
      <div className={`token-text${isUrdu ? ' urdu' : ''}`} dir="auto" lang={isUrdu ? 'ur' : undefined}>
        {explanation.tokens.map((t, i) =>
          t.weight === null ? (
            <span key={i}>{t.text}</span>
          ) : (
            <span
              key={i}
              className={t.weight ? 'token token--weighted' : 'token'}
              style={tokenStyle(t.weight)}
              title={t.weight ? `Contribution: ${t.weight > 0 ? '+' : ''}${t.weight.toFixed(2)}` : undefined}
            >
              {t.text}
            </span>
          ),
        )}
      </div>
      <div className="legend-row small" aria-hidden="true">
        <span><span className="swatch" style={{ background: 'rgba(220,60,61,.55)' }} /> Toward higher risk</span>
        <span><span className="swatch" style={{ background: 'rgba(37,125,224,.55)' }} /> Toward lower risk</span>
        <span><span className="swatch" style={{ background: '#efefef' }} /> Little or no effect</span>
      </div>
      {top.length > 0 && (
        <>
          <h4>Most influential words</h4>
          <HBarChart
            ariaLabel="Most influential words"
            max={1}
            format={(v) => v.toFixed(2)}
            items={top.map((f, i) => ({
              key: `${f.feature}-${i}`,
              label: (
                <span dir="auto" className={isUrdu ? 'urdu' : undefined}>
                  {f.feature} {f.weight > 0 ? '(↑ risk)' : '(↓ risk)'}
                </span>
              ),
              value: Math.abs(f.weight),
              color: f.weight > 0 ? '#dc3c3d' : '#257de0',
            }))}
          />
        </>
      )}
    </div>
  );
}

/** Supportive message + resources, shown with moderate and high-risk results. */
export function SupportPanel({ category }) {
  const high = category === HIGH_RISK_CATEGORY;
  return (
    <section className={`support-panel${high ? ' support-panel--high' : ''}`} aria-labelledby="support-title">
      <h3 id="support-title">{high ? 'Support is available right now' : 'You don’t have to handle this alone'}</h3>
      <p>
        If this text reflects how you or someone you know is feeling, please reach out to someone you trust or to one of
        the services below. {high && 'If there is immediate danger, contact emergency services now.'}
      </p>
      <ul className="support-list">
        {SUPPORT_RESOURCES.map((r) => (
          <li key={r.name}>
            <strong>{r.name}</strong>
            <a href={`tel:${r.detail.replace(/[^0-9+]/g, '')}`} className="support-number">{r.detail}</a>
            <span className="muted small">{r.note}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

/** FR-5.1 / FR-5.2 / UC-04: the prediction, its probabilities and the required notice. */
export function ResultCard({ result, showMeta = true }) {
  const cat = CATEGORIES[result.category];
  const langLabel = LANGUAGES[result.language]?.label;
  return (
    <div className="card result-card" style={{ '--risk': cat.color, '--risk-tint': cat.tint }}>
      <div className="result-card__head">
        <div>
          <div className="eyebrow">Predicted category</div>
          <RiskBadge category={result.category} size="lg" />
        </div>
        <div className="result-card__conf">
          <div className="eyebrow">Model confidence</div>
          <div className="big-number">{pct(result.confidence, 0)}</div>
        </div>
      </div>
      <p className="result-card__desc">{cat.description}</p>

      {result.flagged && (
        <div className="flag-note" role="status">
          <span aria-hidden="true">⚑</span> This result has been flagged for review by an authorized human reviewer.
        </div>
      )}

      <h4>Probability by category</h4>
      <HBarChart
        ariaLabel="Probability by category"
        max={1}
        format={(v) => pct(v)}
        items={CATEGORY_ORDER.map((k) => ({
          key: k,
          label: CATEGORIES[k].label,
          icon: CATEGORIES[k].icon,
          value: result.probabilities?.[k] ?? 0,
          color: CATEGORIES[k].color,
        }))}
      />

      {showMeta && (
        <dl className="meta-grid">
          <div><dt>Language</dt><dd>{langLabel ? <LanguageTag language={result.language} /> : '—'}</dd></div>
          <div><dt>Model</dt><dd>{result.model?.toUpperCase() || '—'}</dd></div>
          <div><dt>Reference</dt><dd>{result.id}</dd></div>
          <div><dt>Analyzed</dt><dd>{formatDateTime(result.created_at)}</dd></div>
        </dl>
      )}
      <Disclaimer />
    </div>
  );
}
