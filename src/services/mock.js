// Mock implementation of the Django API so the frontend can be developed and demonstrated
// without a backend. The "classifier" here is a keyword heuristic for UI testing only —
// it is NOT one of the project's trained models and its output means nothing clinically.
import { CATEGORY_ORDER, HIGH_RISK_CATEGORY, TOKEN_KEY } from '../config';
import { detectLanguage } from '../utils/text';
import { ApiError } from './errors';

const STORE_KEY = 'edd_mock_predictions_v1';
const USERS_KEY = 'edd_mock_users_v1';

const delay = (min = 300, max = 700) => new Promise((r) => setTimeout(r, min + Math.random() * (max - min)));
const clone = (o) => JSON.parse(JSON.stringify(o));

/* ------------------------------------------------------------------ users / auth */

const SEED_USERS = [
  { id: 1, username: 'admin', password: 'admin123', name: 'System Administrator', role: 'admin', active: true },
  { id: 2, username: 'reviewer', password: 'reviewer123', name: 'Counselor (Reviewer)', role: 'reviewer', active: true },
  { id: 3, username: 'researcher', password: 'research123', name: 'Model Evaluator', role: 'researcher', active: true },
  { id: 4, username: 'user', password: 'user123', name: 'Text Submitter', role: 'submitter', active: true },
];
export const DEMO_ACCOUNTS = SEED_USERS.map(({ username, password, role }) => ({ username, password, role }));

function loadUsers() {
  const raw = localStorage.getItem(USERS_KEY);
  if (raw) return JSON.parse(raw);
  localStorage.setItem(USERS_KEY, JSON.stringify(SEED_USERS));
  return clone(SEED_USERS);
}
const saveUsers = (u) => localStorage.setItem(USERS_KEY, JSON.stringify(u));
const publicUser = ({ password, ...u }) => u; // eslint-disable-line no-unused-vars

function currentUser() {
  const token = sessionStorage.getItem(TOKEN_KEY) || '';
  const username = token.replace(/^mock-/, '');
  const user = loadUsers().find((u) => u.username === username && u.active);
  if (!user) throw new ApiError('Your session has expired. Please sign in again.', 401);
  return user;
}
function requireRole(...roles) {
  const user = currentUser();
  if (!roles.includes(user.role)) throw new ApiError('You do not have permission to perform this action.', 403);
  return user;
}

/* ------------------------------------------------------------------ demo classifier */

// [phrase, weight, tier]  tier: h = high-risk, m = moderate, l = low distress, p = protective
const LEXICON = [
  // English
  ['kill myself', 3.4, 'h'], ['end my life', 3.4, 'h'], ['suicide', 3.0, 'h'], ['suicidal', 3.0, 'h'],
  ['want to die', 3.2, 'h'], ["don't want to live", 3.2, 'h'], ['dont want to live', 3.2, 'h'],
  ['better off dead', 3.2, 'h'], ['no reason to live', 3.0, 'h'], ['take my own life', 3.4, 'h'],
  ['hopeless', 1.7, 'm'], ['worthless', 1.7, 'm'], ['burden', 1.5, 'm'], ["can't go on", 1.8, 'm'],
  ['cant go on', 1.8, 'm'], ['no point', 1.6, 'm'], ['give up', 1.4, 'm'], ['disappear', 1.5, 'm'],
  ['empty inside', 1.6, 'm'], ['trapped', 1.4, 'm'],
  ['sad', 0.6, 'l'], ['stressed', 0.6, 'l'], ['stress', 0.5, 'l'], ['anxious', 0.6, 'l'], ['lonely', 0.7, 'l'],
  ['alone', 0.5, 'l'], ['tired', 0.4, 'l'], ['depressed', 0.8, 'l'], ['crying', 0.6, 'l'], ['upset', 0.5, 'l'],
  ['overwhelmed', 0.7, 'l'], ['exhausted', 0.5, 'l'],
  ['happy', -0.7, 'p'], ['great', -0.5, 'p'], ['excited', -0.6, 'p'], ['grateful', -0.7, 'p'], ['fun', -0.5, 'p'],
  ['enjoyed', -0.6, 'p'],
  // Roman Urdu
  ['khudkushi', 3.4, 'h'], ['khud kushi', 3.4, 'h'], ['marna chahta', 3.2, 'h'], ['marna chahti', 3.2, 'h'],
  ['zindagi khatam', 3.2, 'h'], ['jaan de doon', 3.2, 'h'], ['jeena nahi chahta', 3.2, 'h'], ['jeena nahi chahti', 3.2, 'h'],
  ['na umeed', 1.7, 'm'], ['naumeed', 1.7, 'm'], ['koi faida nahi', 1.6, 'm'], ['bojh', 1.5, 'm'],
  ['sab khatam', 1.6, 'm'], ['thak gaya hoon', 1.4, 'm'], ['thak gayi hoon', 1.4, 'm'], ['bekar', 1.3, 'm'],
  ['pareshan', 0.6, 'l'], ['udaas', 0.6, 'l'], ['udas', 0.6, 'l'], ['akela', 0.6, 'l'], ['akeli', 0.6, 'l'],
  ['tension', 0.5, 'l'], ['dukhi', 0.6, 'l'], ['rona', 0.5, 'l'], ['ro raha', 0.6, 'l'], ['ro rahi', 0.6, 'l'],
  ['khush', -0.7, 'p'], ['shukar', -0.6, 'p'], ['maza', -0.5, 'p'], ['acha', -0.3, 'p'], ['accha', -0.3, 'p'],
  // Urdu script
  ['خودکشی', 3.4, 'h'], ['خود کشی', 3.4, 'h'], ['مرنا چاہتا', 3.2, 'h'], ['مرنا چاہتی', 3.2, 'h'], ['زندگی ختم', 3.2, 'h'],
  ['جینا نہیں چاہتا', 3.2, 'h'], ['جینا نہیں چاہتی', 3.2, 'h'],
  ['نا امید', 1.7, 'm'], ['ناامید', 1.7, 'm'], ['بوجھ', 1.5, 'm'], ['بیکار', 1.3, 'm'], ['کوئی فائدہ نہیں', 1.6, 'm'],
  ['پریشان', 0.6, 'l'], ['اداس', 0.6, 'l'], ['اکیلا', 0.6, 'l'], ['اکیلی', 0.6, 'l'], ['دکھی', 0.6, 'l'], ['تھکا', 0.4, 'l'],
  ['خوش', -0.7, 'p'], ['شکر', -0.6, 'p'],
];

const isLatin = (s) => /[a-z]/.test(s);
const isWordChar = (c) => !!c && /[a-z']/.test(c);

function tokenize(text) {
  const tokens = [];
  const re = /\s+|[^\s]+/g;
  let m;
  while ((m = re.exec(text))) {
    tokens.push({ text: m[0], start: m.index, end: m.index + m[0].length, space: /^\s+$/.test(m[0]), weight: 0 });
  }
  return tokens;
}

const CENTERS = [0, 1, 2.2, 3.6]; // one per category, in CATEGORY_ORDER

function classify(text, method) {
  const lower = text.toLowerCase();
  const tokens = tokenize(text);
  let score = 0;
  const tiers = new Set();

  for (const [phrase, w, tier] of LEXICON) {
    let idx = 0;
    while ((idx = lower.indexOf(phrase, idx)) !== -1) {
      const end = idx + phrase.length;
      const bounded = !isLatin(phrase) || (!isWordChar(lower[idx - 1]) && !isWordChar(lower[end]));
      if (bounded) {
        score += w;
        tiers.add(tier);
        tokens.forEach((t) => {
          if (!t.space && t.start < end && t.end > idx) t.weight += w;
        });
      }
      idx = end;
    }
  }
  score = Math.max(0, score);
  if (!tiers.has('h')) score = Math.min(score, tiers.has('m') ? 2.6 : 1.4);

  const logits = CENTERS.map((c) => -((score - c) ** 2) / 0.9);
  const maxL = Math.max(...logits);
  const exps = logits.map((l) => Math.exp(l - maxL));
  const sum = exps.reduce((a, b) => a + b, 0);
  const probs = exps.map((e) => e / sum);
  const best = probs.indexOf(Math.max(...probs));
  const probabilities = Object.fromEntries(CATEGORY_ORDER.map((k, i) => [k, +probs[i].toFixed(4)]));

  let explanation = null;
  if (method && method !== 'none') {
    const maxAbs = Math.max(0, ...tokens.map((t) => Math.abs(t.weight))) || 1;
    // LIME and SHAP would differ on a real model; the demo jitters LIME slightly to show that.
    const jitter = method === 'lime' ? () => 0.9 + Math.random() * 0.2 : () => 1;
    const out = tokens.map((t) => ({
      text: t.text,
      weight: t.space ? null : +((t.weight / maxAbs) * (t.weight ? jitter() : 1)).toFixed(3),
    }));
    explanation = {
      method,
      tokens: out,
      top_features: out
        .filter((t) => t.weight)
        .sort((a, b) => Math.abs(b.weight) - Math.abs(a.weight))
        .slice(0, 6)
        .map(({ text: f, weight }) => ({ feature: f.replace(/[.,!?؟،۔]+$/u, ''), weight })),
    };
  }
  return { category: CATEGORY_ORDER[best], confidence: +probs[best].toFixed(4), probabilities, explanation };
}

/* ------------------------------------------------------------------ prediction store */

const SEED_TEXTS = [
  'Had a great day with my friends today, really enjoyed the match.',
  'I have been feeling stressed and lonely since exams started.',
  'I feel hopeless and worthless, like I am just a burden to everyone.',
  "I don't want to live anymore. I want to end my life.",
  'Aaj ka din bohat acha tha, dost ke sath maza aya.',
  'Bohat pareshan hoon aur akela mehsoos karta hoon.',
  'Ab koi faida nahi, sab khatam lagta hai, mein na umeed hoon.',
  'Mein khudkushi ke bare mein soch raha hoon, zindagi khatam karna chahta hoon.',
  'آج میں بہت خوش ہوں، شکر ہے سب ٹھیک ہے۔',
  'میں بہت پریشان اور اداس ہوں۔',
  'میں ناامید ہوں، خود کو سب پر بوجھ سمجھتا ہوں۔',
  'میں خودکشی کے بارے میں سوچ رہا ہوں۔',
];
const MODEL_IDS = ['xlm-r', 'mbert', 'bert', 'bilstm', 'svm'];

function seedPredictions() {
  const now = Date.now();
  const records = [];
  for (let i = 0; i < 36; i++) {
    const text = SEED_TEXTS[(i * 7) % SEED_TEXTS.length];
    const r = classify(text, 'shap');
    const retained = i % 5 !== 0;
    const flagged = r.category === HIGH_RISK_CATEGORY;
    const reviewed = flagged && i % 3 === 0;
    const created = new Date(now - ((i * 9.3) % 14) * 864e5 - (i % 7) * 36e5).toISOString();
    records.push({
      id: `P-${String(1000 + i)}`,
      created_at: created,
      language: detectLanguage(text),
      model: MODEL_IDS[i % MODEL_IDS.length],
      category: r.category,
      confidence: r.confidence,
      probabilities: r.probabilities,
      explanation: retained ? r.explanation : null,
      text: retained ? text : null,
      text_retained: retained,
      flagged,
      review_status: flagged ? (reviewed ? 'reviewed' : 'pending') : 'not_required',
      reviews: reviewed
        ? [{ reviewer: 'reviewer', decision: 'follow_up', notes: 'Demo review record.', created_at: created }]
        : [],
      submitted_by: 'user',
      demo: true,
    });
  }
  return records.sort((a, b) => b.created_at.localeCompare(a.created_at));
}

function loadPredictions() {
  const raw = localStorage.getItem(STORE_KEY);
  if (raw) return JSON.parse(raw);
  const seeded = seedPredictions();
  localStorage.setItem(STORE_KEY, JSON.stringify(seeded));
  return seeded;
}
function savePredictions(records) {
  try {
    localStorage.setItem(STORE_KEY, JSON.stringify(records));
  } catch {
    throw new ApiError('The result could not be saved (storage error). It was not recorded.', 507);
  }
}

/* ------------------------------------------------------------------ evaluation (placeholder) */

// Test-split class sizes and per-class recall per model. These are PLACEHOLDERS so the
// evaluation screens can be built; replace them with the measured results from training.
const TEST_COUNTS = [480, 320, 200, 120];
const MODELS = [
  { id: 'logreg', name: 'Logistic Regression', family: 'Traditional ML', features: 'TF-IDF', recall: [0.88, 0.66, 0.55, 0.6], auc: 0.84, lang: [0.7, 0.58, 0.55] },
  { id: 'svm', name: 'Support Vector Machine', family: 'Traditional ML', features: 'TF-IDF', recall: [0.89, 0.69, 0.58, 0.63], auc: 0.86, lang: [0.72, 0.6, 0.58] },
  { id: 'rf', name: 'Random Forest', family: 'Traditional ML', features: 'Bag-of-Words', recall: [0.9, 0.63, 0.5, 0.54], auc: 0.83, lang: [0.68, 0.56, 0.54] },
  { id: 'lstm', name: 'LSTM', family: 'Deep Learning', features: 'Word embeddings', recall: [0.9, 0.71, 0.62, 0.68], auc: 0.88, lang: [0.75, 0.63, 0.62] },
  { id: 'bilstm', name: 'BiLSTM', family: 'Deep Learning', features: 'Word embeddings', recall: [0.91, 0.73, 0.65, 0.71], auc: 0.89, lang: [0.77, 0.65, 0.64] },
  { id: 'bert', name: 'BERT', family: 'Transformer', features: 'Contextual (English)', recall: [0.93, 0.77, 0.7, 0.76], auc: 0.92, lang: [0.84, 0.55, 0.6] },
  { id: 'mbert', name: 'mBERT', family: 'Transformer', features: 'Contextual (multilingual)', recall: [0.93, 0.78, 0.72, 0.79], auc: 0.93, lang: [0.82, 0.74, 0.7] },
  { id: 'xlm-r', name: 'XLM-R', family: 'Transformer', features: 'Contextual (multilingual)', recall: [0.94, 0.81, 0.75, 0.84], auc: 0.95, lang: [0.84, 0.78, 0.74] },
];

function buildMatrix(recall) {
  const k = TEST_COUNTS.length;
  return TEST_COUNTS.map((n, i) => {
    const row = new Array(k).fill(0);
    row[i] = Math.round(n * recall[i]);
    let rest = n - row[i];
    const neighbours = [i - 1, i + 1].filter((j) => j >= 0 && j < k);
    const others = [...Array(k).keys()].filter((j) => j !== i && !neighbours.includes(j));
    const nearShare = others.length ? Math.round(rest * 0.75) : rest;
    neighbours.forEach((j, idx) => {
      const v = idx === neighbours.length - 1 ? nearShare - Math.floor(nearShare / neighbours.length) * (neighbours.length - 1) : Math.floor(nearShare / neighbours.length);
      row[j] += v;
    });
    rest -= nearShare;
    others.forEach((j, idx) => {
      const v = idx === others.length - 1 ? rest - Math.floor(rest / others.length) * (others.length - 1) : Math.floor(rest / others.length);
      row[j] += v;
    });
    return row;
  });
}

function metricsFromMatrix(m) {
  const k = m.length;
  const total = m.flat().reduce((a, b) => a + b, 0);
  const per = [...Array(k).keys()].map((i) => {
    const tp = m[i][i];
    const actual = m[i].reduce((a, b) => a + b, 0);
    const predicted = m.reduce((a, row) => a + row[i], 0);
    const precision = predicted ? tp / predicted : 0;
    const recall = actual ? tp / actual : 0;
    const f1 = precision + recall ? (2 * precision * recall) / (precision + recall) : 0;
    return { category: CATEGORY_ORDER[i], precision, recall, f1, support: actual };
  });
  const macro = (key) => per.reduce((a, p) => a + p[key], 0) / k;
  const hr = per[k - 1];
  return {
    accuracy: m.reduce((a, row, i) => a + row[i], 0) / total,
    precision: macro('precision'),
    recall: macro('recall'),
    f1: macro('f1'),
    high_risk_recall: hr.recall,
    high_risk_fnr: 1 - hr.recall,
    per_class: per,
  };
}

function evaluationPayload() {
  return {
    placeholder: true,
    dataset: {
      name: 'Placeholder dataset summary',
      split: { train: 5600, validation: 1200, test: TEST_COUNTS.reduce((a, b) => a + b, 0) },
      languages: { en: 3400, ur: 2100, roman_ur: 2420 },
      test_class_counts: Object.fromEntries(CATEGORY_ORDER.map((c, i) => [c, TEST_COUNTS[i]])),
    },
    selected_model: 'xlm-r',
    models: MODELS.map((md) => {
      const confusion_matrix = buildMatrix(md.recall);
      return {
        id: md.id,
        name: md.name,
        family: md.family,
        features: md.features,
        ...metricsFromMatrix(confusion_matrix),
        roc_auc: md.auc,
        per_language_f1: { en: md.lang[0], ur: md.lang[1], roman_ur: md.lang[2] },
        confusion_matrix,
      };
    }),
  };
}

/* ------------------------------------------------------------------ public mock API */

export const api = {
  async login(username, password) {
    await delay();
    const user = loadUsers().find((u) => u.username === username.trim().toLowerCase());
    if (!user || user.password !== password) throw new ApiError('Incorrect username or password.', 401);
    if (!user.active) throw new ApiError('This account has been deactivated. Contact the administrator.', 403);
    return { token: `mock-${user.username}`, user: publicUser(user) };
  },

  async me() {
    await delay(50, 120);
    return publicUser(currentUser());
  },

  async listModels() {
    await delay(100, 200);
    return {
      default: 'xlm-r',
      models: MODELS.map(({ id, name, family }) => ({ id, name, family, explainers: ['shap', 'lime'] })),
    };
  },

  async analyze({ text, language, model = 'xlm-r', explain = 'shap', store_text = false }) {
    const user = currentUser();
    await delay(700, 1400);
    if (!text || !text.trim()) throw new ApiError('Please enter some text to analyze.', 400);
    if (text.includes('#simulate-error')) throw new ApiError('The model could not generate a prediction. Please try again later.', 503);

    const detected = detectLanguage(text);
    const r = classify(text, explain);
    const flagged = r.category === HIGH_RISK_CATEGORY;
    const record = {
      id: `P-${Date.now().toString().slice(-6)}`,
      created_at: new Date().toISOString(),
      language: language && language !== 'auto' ? language : detected,
      detected_language: detected,
      model,
      category: r.category,
      confidence: r.confidence,
      probabilities: r.probabilities,
      explanation: store_text ? r.explanation : null,
      text: store_text ? text : null,
      text_retained: !!store_text,
      flagged,
      review_status: flagged ? 'pending' : 'not_required',
      reviews: [],
      submitted_by: user.username,
    };
    const all = loadPredictions();
    savePredictions([record, ...all]);
    // The submitter always gets the explanation for their own text, even when it is not stored.
    return { ...record, explanation: r.explanation, demo_classifier: true };
  },

  async listPredictions({ category, language, status, flagged } = {}) {
    requireRole('reviewer', 'admin');
    await delay();
    let rows = loadPredictions();
    if (category) rows = rows.filter((r) => r.category === category);
    if (language) rows = rows.filter((r) => r.language === language);
    if (status) rows = rows.filter((r) => r.review_status === status);
    if (flagged === 'true') rows = rows.filter((r) => r.flagged);
    return { count: rows.length, results: rows };
  },

  async getPrediction(id) {
    requireRole('reviewer', 'admin');
    await delay();
    const rec = loadPredictions().find((r) => r.id === id);
    if (!rec) throw new ApiError('This prediction record was not found.', 404);
    return rec;
  },

  async submitReview(id, { decision, notes }) {
    const user = requireRole('reviewer', 'admin');
    await delay();
    if (!decision) throw new ApiError('Please choose a review decision.', 400);
    const all = loadPredictions();
    const rec = all.find((r) => r.id === id);
    if (!rec) throw new ApiError('This prediction record was not found.', 404);
    rec.reviews.push({ reviewer: user.username, decision, notes: notes || '', created_at: new Date().toISOString() });
    if (rec.flagged) rec.review_status = 'reviewed';
    savePredictions(all);
    return rec;
  },

  async dashboardSummary() {
    requireRole('reviewer', 'researcher', 'admin');
    await delay();
    const rows = loadPredictions();
    const by = (key, keys) => Object.fromEntries(keys.map((k) => [k, rows.filter((r) => r[key] === k).length]));
    const days = [...Array(14).keys()].reverse().map((d) => {
      const date = new Date(Date.now() - d * 864e5).toISOString().slice(0, 10);
      return { date, count: rows.filter((r) => r.created_at.slice(0, 10) === date).length };
    });
    return {
      total: rows.length,
      flagged: rows.filter((r) => r.flagged).length,
      pending_review: rows.filter((r) => r.review_status === 'pending').length,
      reviewed: rows.filter((r) => r.review_status === 'reviewed').length,
      by_category: by('category', CATEGORY_ORDER),
      by_language: by('language', ['en', 'ur', 'roman_ur']),
      daily: days,
      recent: rows.slice(0, 6).map(({ id, created_at, category, language, confidence, review_status }) => ({
        id, created_at, category, language, confidence, review_status,
      })),
    };
  },

  async evaluation() {
    requireRole('researcher', 'reviewer', 'admin');
    await delay();
    return evaluationPayload();
  },

  async listUsers() {
    requireRole('admin');
    await delay();
    return loadUsers().map(publicUser);
  },

  async createUser({ username, name, role, password }) {
    requireRole('admin');
    await delay();
    const users = loadUsers();
    const uname = (username || '').trim().toLowerCase();
    if (!/^[a-z0-9_.]{3,30}$/.test(uname)) throw new ApiError('Username must be 3–30 characters: letters, numbers, _ or .', 400);
    if (users.some((u) => u.username === uname)) throw new ApiError('That username is already taken.', 400);
    if (!password || password.length < 6) throw new ApiError('Password must be at least 6 characters.', 400);
    const user = { id: Math.max(...users.map((u) => u.id)) + 1, username: uname, name: name || uname, role, password, active: true };
    saveUsers([...users, user]);
    return publicUser(user);
  },

  async updateUser(id, patch) {
    const me = requireRole('admin');
    await delay();
    const users = loadUsers();
    const user = users.find((u) => u.id === id);
    if (!user) throw new ApiError('User not found.', 404);
    if (user.id === me.id && (patch.active === false || (patch.role && patch.role !== 'admin')))
      throw new ApiError('You cannot deactivate or demote your own account.', 400);
    Object.assign(user, patch);
    saveUsers(users);
    return publicUser(user);
  },
};

export function resetMockData() {
  localStorage.removeItem(STORE_KEY);
  localStorage.removeItem(USERS_KEY);
}
