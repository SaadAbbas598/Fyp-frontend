import { CATEGORIES, CATEGORY_ORDER } from '../config';
import { Disclaimer, PageHeader, RiskBadge } from '../components/common';
import { SupportPanel } from '../components/ResultView';

/** SRS §2.7 user documentation and §2.8 limitations. */
export default function Help() {
  return (
    <div className="page page--narrow">
      <PageHeader title="Help & Limitations" subtitle="How to use the system and how to interpret its results responsibly." />

      <section className="card prose">
        <h3>Submitting text</h3>
        <ol>
          <li>Open <strong>Analyze Text</strong> and type or paste the text.</li>
          <li>Choose English, Urdu or Roman Urdu, or leave <em>Auto-detect</em> on. Mixed Urdu–English text is accepted.</li>
          <li>Choose an explanation method (SHAP or LIME) and select <strong>Analyze</strong>.</li>
          <li>Decide whether the text may be stored for an authorized reviewer. If not, only the prediction is kept.</li>
        </ol>
      </section>

      <section className="card prose">
        <h3>Understanding the categories</h3>
        <ul className="category-list">
          {CATEGORY_ORDER.map((k) => (
            <li key={k}>
              <RiskBadge category={k} />
              <p>{CATEGORIES[k].description}</p>
            </li>
          ))}
        </ul>
        <p>
          <strong>Confidence</strong> is the model's own probability for the predicted category. A high confidence does
          not mean the prediction is correct.
        </p>
      </section>

      <section className="card prose">
        <h3>Reading the explanation</h3>
        <p>
          SHAP and LIME highlight words that pushed the prediction <span className="hl hl--up">toward higher risk</span>{' '}
          or <span className="hl hl--down">toward lower risk</span>. They explain the model's behaviour, which may
          reflect patterns in its training data rather than the writer's meaning.
        </p>
      </section>

      <section className="card prose">
        <h3>Limitations</h3>
        <ul>
          <li>The model may misread sarcasm, cultural references, spelling variations and mixed-language sentences.</li>
          <li>Accuracy can differ between English, Urdu and Roman Urdu, and between categories.</li>
          <li>A high-risk result is a signal for human review, not proof that a person is suicidal.</li>
          <li>A non-risk result is not a guarantee that no risk exists.</li>
          <li>Only text is analysed — no voice, video or facial expression analysis.</li>
        </ul>
        <Disclaimer />
      </section>

      <section className="card prose">
        <h3>Privacy</h3>
        <p>
          Submitted text is stored only when the submitter allows it. Stored records are visible only to authorized
          reviewers and administrators. Avoid including names, phone numbers or other identifying details in text.
        </p>
      </section>

      <SupportPanel category="moderate_si" />
    </div>
  );
}
