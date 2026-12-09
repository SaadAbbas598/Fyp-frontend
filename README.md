# Frontend: AI-Based Multilingual Emotional Distress Detection and Safety Support System

The React (Vite) frontend for the FYP described in the SRS (UET Lahore, BSCS-B 2023, Group 10).
It runs on its own with a **mock API**, and connects to the Django backend by changing one setting.

## Run

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
```

Settings go in `.env` (copy `.env.example`):

| Variable | Default | Meaning |
|---|---|---|
| `VITE_USE_MOCK` | `true` | Uses the built-in mock API. Set it to `false` to call Django. |
| `VITE_API_BASE_URL` | `http://localhost:8000/api` | Base URL of the Django REST API |
| `VITE_AUTH_SCHEME` | `Bearer` | Authorization header prefix: `Bearer` for JWT, `Token` for DRF TokenAuthentication |

### Demo accounts (mock mode)

| Role | Username / password |
|---|---|
| Administrator | `admin` / `admin123` |
| Authorized Reviewer | `reviewer` / `reviewer123` |
| Researcher / Model Evaluator | `researcher` / `research123` |
| Text Submitter | `user` / `user123` |

Mock data is kept in the browser's localStorage. To reset it, clear the site data.
Text that contains `#simulate-error` makes the mock model fail, so you can test FR-3.5 error handling.

> **The mock "classifier" is a keyword heuristic used only to test the UI.** It is not a trained model.
> The evaluation numbers in mock mode are **placeholders** and the screen labels them as placeholders.
> Replace them with your measured results.

## Screens and the SRS requirements they cover

| Screen | Roles | Requirements |
|---|---|---|
| Sign in | all | FR-8.3, NFR-2.2 |
| Analyze Text | all | FR-1, FR-3.4–3.5, FR-5, FR-6.1, FR-6.4, NFR-1.2, NFR-4.3, UC-01/04/05 |
| Dashboard | reviewer, researcher, admin | FR-6.2, UC-06 |
| Review Queue | reviewer, admin | FR-7.1–7.2, UC-07 |
| Prediction detail + review form | reviewer, admin | FR-7.2–7.3, FR-8.4, UC-05/07 |
| Prediction History | reviewer, admin | FR-8.2 |
| Model Evaluation | researcher, reviewer, admin | FR-4.3–4.5, FR-6.3, NFR-7, AC-05, AC-11, AC-12 |
| User Management | admin | FR-8.3 |
| Help & Limitations | all | §2.7, §2.8, FR-7.4, AC-15 |

Moderate and high-risk results show a support panel with helpline numbers. These are set in
`SUPPORT_RESOURCES` in `src/config.js`. **Check every number with your supervisor before deployment.**

## Project structure

```
src/
  config.js              categories, languages, roles, support resources, env settings
  services/api.js        real Django client; switches to mock when VITE_USE_MOCK=true
  services/mock.js       mock API: demo classifier, local store, placeholder evaluation
  context/AuthContext    login/logout, role checks
  components/            Layout + route guard, result/explanation views, charts, common UI
  pages/                 one file per screen
  utils/                 validation, language detection, formatting, useAsync hook
```

## API contract for the Django backend

All endpoints are under `VITE_API_BASE_URL` and use JSON.
Authenticated requests send `Authorization: <scheme> <token>`.
Errors should return a non-2xx status with `{ "detail": "Readable message" }`. The UI shows `detail` to the user.

Category keys: `non_risk`, `low_distress`, `moderate_si`, `high_risk_si`.
Language keys: `en`, `ur`, `roman_ur`.

| Method & path | Body / query | Response |
|---|---|---|
| `POST /auth/login/` | `{username, password}` | `{token, user: {id, username, name, role, active}}`, where role is one of `admin`, `reviewer`, `researcher`, `submitter` |
| `GET /auth/me/` | — | user object |
| `GET /models/` | — | `{default, models: [{id, name, family, explainers}]}` |
| `POST /analyze/` | `{text, language: "auto"\|lang, explain: "shap"\|"lime"\|"none", store_text: bool, model?}` | Prediction (below) |
| `GET /predictions/` | `?category=&language=&status=&flagged=true` | `{count, results: [Prediction]}` |
| `GET /predictions/:id/` | — | Prediction |
| `POST /predictions/:id/review/` | `{decision, notes}`, where decision is one of `escalate`, `follow_up`, `no_concern`, `inconclusive` | updated Prediction |
| `GET /dashboard/summary/` | — | `{total, flagged, pending_review, reviewed, by_category, by_language, daily: [{date, count}], recent: [...]}` |
| `GET /evaluation/` | — | `{dataset, selected_model, models: [{id, name, family, accuracy, precision, recall, f1, roc_auc, high_risk_recall, high_risk_fnr, per_class: [...], per_language_f1, confusion_matrix: 4×4}]}` |
| `GET /users/` · `POST /users/` · `PATCH /users/:id/` | `{username, name, role, password}` / `{role?, active?}` | user(s) (admin only) |

**Prediction object**

```json
{
  "id": "P-1042",
  "created_at": "2026-12-09T10:15:00Z",
  "language": "roman_ur",
  "model": "xlm-r",
  "category": "moderate_si",
  "confidence": 0.71,
  "probabilities": { "non_risk": 0.05, "low_distress": 0.17, "moderate_si": 0.71, "high_risk_si": 0.07 },
  "explanation": {
    "method": "shap",
    "tokens": [{ "text": "Ab", "weight": 0.02 }, { "text": " ", "weight": null }, { "text": "naumeed", "weight": 0.91 }],
    "top_features": [{ "feature": "naumeed", "weight": 0.91 }]
  },
  "text": "… or null when store_text was false …",
  "text_retained": true,
  "flagged": false,
  "review_status": "not_required",
  "reviews": [{ "reviewer": "reviewer", "decision": "follow_up", "notes": "", "created_at": "…" }]
}
```

How the fields work:

- **Explanation tokens.** `tokens` must rebuild the original text when joined in order. Whitespace tokens carry `weight: null`. Weights are normalised to the range −1…1: a positive weight pushes the prediction toward higher risk.
- **Flagging.** `flagged` must be `true` when `category == "high_risk_si"`. `review_status` is `pending`, `reviewed` or `not_required`.
- **Confusion matrix.** In `confusion_matrix`, rows are the true class and columns are the predicted class, both in the category order listed above.
- **CORS.** Allow `http://localhost:5173` in Django during development, for example with `django-cors-headers`.
