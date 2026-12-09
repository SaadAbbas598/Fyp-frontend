import { useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { CATEGORIES, EXPLAIN_METHODS, LANGUAGES, MAX_TEXT_LENGTH } from '../config';
import { detectLanguage, validateText } from '../utils/text';
import { Alert, Disclaimer, PageHeader, Spinner } from '../components/common';
import { ExplanationView, ResultCard, SupportPanel } from '../components/ResultView';

const SAMPLES = [
  { lang: 'en', label: 'English sample', text: 'I have been feeling really stressed and lonely since my exams started.' },
  { lang: 'roman_ur', label: 'Roman Urdu sample', text: 'Aaj ka din bohat acha tha, dost ke sath bohat maza aya.' },
  { lang: 'ur', label: 'Urdu sample', text: 'میں آج کل بہت پریشان اور اداس رہتا ہوں۔' },
];

export default function Analyze() {
  const { hasRole } = useAuth();
  const canChooseModel = hasRole('researcher', 'admin');

  const [text, setText] = useState('');
  const [language, setLanguage] = useState('auto');
  const [explain, setExplain] = useState('shap');
  const [model, setModel] = useState('');
  const [models, setModels] = useState([]);
  const [storeText, setStoreText] = useState(false);
  const [touched, setTouched] = useState(false);

  const [status, setStatus] = useState('idle'); // idle | loading | done | error
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const resultRef = useRef(null);

  useEffect(() => {
    if (!canChooseModel) return;
    api.listModels().then((r) => {
      setModels(r.models);
      setModel(r.default);
    }).catch(() => {});
  }, [canChooseModel]);

  const detected = useMemo(() => detectLanguage(text), [text]);
  const validation = validateText(text);
  const effectiveLang = language === 'auto' ? detected : language;
  const isUrdu = effectiveLang === 'ur';

  const submit = async (e) => {
    e?.preventDefault();
    setTouched(true);
    if (validation) return;
    setStatus('loading');
    setError('');
    setResult(null);
    try {
      const r = await api.analyze({
        text: text.trim(),
        language,
        explain,
        store_text: storeText,
        ...(canChooseModel && model ? { model } : {}),
      });
      if (!r || !CATEGORIES[r.category]) throw new Error('The model returned an invalid result. No prediction is shown.');
      setResult(r);
      setStatus('done');
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 50);
    } catch (err) {
      setError(err.message || 'The analysis could not be completed.');
      setStatus('error');
    }
  };

  const reset = () => {
    setText('');
    setResult(null);
    setStatus('idle');
    setTouched(false);
    setError('');
  };

  const showSupport = result && CATEGORIES[result.category].level >= 2;

  return (
    <div className="page">
      <PageHeader
        title="Analyze Text"
        subtitle="Submit text in English, Urdu or Roman Urdu to estimate emotional distress and suicidal ideation risk."
      />

      <div className="analyze-grid">
        <form className="card" onSubmit={submit} noValidate>
          <div className="instructions">
            <strong>How to use</strong>
            <ol>
              <li>Type or paste the text (a post, comment or message) into the box below.</li>
              <li>Choose the language or leave it on auto-detect. Mixed Urdu–English text is accepted.</li>
              <li>Select <em>Analyze</em>. The result shows a category, confidence and the words that influenced it.</li>
            </ol>
          </div>

          <div className="form-row">
            <label className="field">
              <span>Language</span>
              <select value={language} onChange={(e) => setLanguage(e.target.value)}>
                <option value="auto">Auto-detect{detected ? ` (${LANGUAGES[detected].label})` : ''}</option>
                {Object.values(LANGUAGES).map((l) => (
                  <option key={l.key} value={l.key}>{l.label}</option>
                ))}
              </select>
            </label>
            <label className="field">
              <span>Explanation</span>
              <select value={explain} onChange={(e) => setExplain(e.target.value)}>
                {EXPLAIN_METHODS.map((m) => (
                  <option key={m.key} value={m.key}>{m.label}</option>
                ))}
              </select>
            </label>
            {canChooseModel && (
              <label className="field">
                <span>Model</span>
                <select value={model} onChange={(e) => setModel(e.target.value)} disabled={!models.length}>
                  {models.map((m) => (
                    <option key={m.id} value={m.id}>{m.name} ({m.family})</option>
                  ))}
                </select>
              </label>
            )}
          </div>

          <label className="field">
            <span>Text to analyze</span>
            <textarea
              value={text}
              onChange={(e) => setText(e.target.value)}
              onBlur={() => setTouched(true)}
              rows={7}
              maxLength={MAX_TEXT_LENGTH}
              dir="auto"
              lang={isUrdu ? 'ur' : undefined}
              className={isUrdu ? 'urdu' : undefined}
              placeholder="Type here…  یہاں لکھیں…  Yahan likhein…"
              aria-invalid={touched && !!validation}
              aria-describedby="text-help"
            />
          </label>
          <div className="field-help" id="text-help">
            {touched && validation ? <span className="error-text">{validation}</span> : <span className="muted">Up to {MAX_TEXT_LENGTH} characters.</span>}
            <span className="muted">{text.length}/{MAX_TEXT_LENGTH}</span>
          </div>

          <div className="samples">
            <span className="muted small">Try a sample:</span>
            {SAMPLES.map((s) => (
              <button type="button" key={s.lang} className="chip" onClick={() => { setText(s.text); setLanguage('auto'); }}>
                {s.label}
              </button>
            ))}
          </div>

          <label className="checkbox">
            <input type="checkbox" checked={storeText} onChange={(e) => setStoreText(e.target.checked)} />
            <span>
              Allow this text to be stored so an authorized reviewer can read it.
              <span className="muted small block">
                If unchecked, only the prediction (category, confidence, language, time) is kept — not your text.
              </span>
            </span>
          </label>

          <div className="actions">
            <button className="btn btn--primary" disabled={status === 'loading'}>
              {status === 'loading' ? 'Analyzing…' : 'Analyze'}
            </button>
            <button type="button" className="btn btn--ghost" onClick={reset} disabled={status === 'loading'}>
              Clear
            </button>
          </div>
          <Disclaimer compact />
        </form>

        <div ref={resultRef} className="result-col" aria-live="polite">
          {status === 'idle' && (
            <div className="card placeholder-card">
              <div className="placeholder-card__icon" aria-hidden="true">✎</div>
              <strong>Your result will appear here</strong>
              <p className="muted">The prediction is an AI-generated estimate to support human review, not a diagnosis.</p>
            </div>
          )}
          {status === 'loading' && (
            <div className="card">
              <Spinner label="Preprocessing text and running the model…" />
            </div>
          )}
          {status === 'error' && (
            <Alert title="Analysis could not be completed" onRetry={submit}>
              {error}
            </Alert>
          )}
          {status === 'done' && result && (
            <>
              <Alert type="success" title="Analysis complete" />
              {showSupport && <SupportPanel category={result.category} />}
              <ResultCard result={result} />
              <div className="card">
                <h3>Why did the model predict this?</h3>
                <ExplanationView explanation={result.explanation} language={result.language} />
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
