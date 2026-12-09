// Central configuration. Category keys must match the labels returned by the Django API.

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api';
export const USE_MOCK = import.meta.env.VITE_USE_MOCK !== 'false';
export const AUTH_SCHEME = import.meta.env.VITE_AUTH_SCHEME || 'Bearer';

export const MAX_TEXT_LENGTH = 5000;
export const MIN_TEXT_LENGTH = 3;

// FR-3.3: the four planned classification categories, ordered by severity.
// Colours are the reserved status palette; they are always shown with an icon + label.
export const CATEGORIES = {
  non_risk: {
    key: 'non_risk',
    label: 'Non-risk / Normal',
    short: 'Non-risk',
    level: 0,
    color: '#0aac23',
    tint: '#e7f7ea',
    icon: '✓',
    description: 'No language associated with emotional distress or suicidal ideation was identified.',
  },
  low_distress: {
    key: 'low_distress',
    label: 'Low Emotional Distress',
    short: 'Low distress',
    level: 1,
    color: '#fbb315',
    tint: '#fef5dc',
    icon: '!',
    description: 'The text contains some language associated with sadness, stress or emotional strain.',
  },
  moderate_si: {
    key: 'moderate_si',
    label: 'Moderate Suicidal Ideation',
    short: 'Moderate SI',
    level: 2,
    color: '#f18a59',
    tint: '#fdeee6',
    icon: '!!',
    description: 'The text contains language associated with hopelessness or passive thoughts of not wanting to continue.',
  },
  high_risk_si: {
    key: 'high_risk_si',
    label: 'High-risk Suicidal Ideation',
    short: 'High-risk SI',
    level: 3,
    color: '#dc3c3d',
    tint: '#fbe7e7',
    icon: '▲',
    description: 'The text contains language strongly associated with suicidal intent. It is flagged for authorized human review.',
  },
};
export const CATEGORY_ORDER = ['non_risk', 'low_distress', 'moderate_si', 'high_risk_si'];
export const HIGH_RISK_CATEGORY = 'high_risk_si';

// FR-1.2: supported languages. Colours are categorical slots 1-3 (CVD-safe for all pairs).
export const LANGUAGES = {
  en: { key: 'en', label: 'English', color: '#257de0' },
  ur: { key: 'ur', label: 'Urdu', color: '#f47230' },
  roman_ur: { key: 'roman_ur', label: 'Roman Urdu', color: '#00b894' },
};
export const LANGUAGE_ORDER = ['en', 'ur', 'roman_ur'];

export const ROLES = {
  admin: 'Administrator',
  reviewer: 'Authorized Reviewer',
  researcher: 'Researcher / Model Evaluator',
  submitter: 'Text Submitter',
};

export const EXPLAIN_METHODS = [
  { key: 'shap', label: 'SHAP' },
  { key: 'lime', label: 'LIME' },
  { key: 'none', label: 'No explanation' },
];

export const REVIEW_DECISIONS = {
  escalate: 'Concern confirmed – escalate for follow-up',
  follow_up: 'Needs further follow-up',
  no_concern: 'False positive – no concern found',
  inconclusive: 'Inconclusive',
};

export const REVIEW_STATUS = {
  pending: 'Pending review',
  reviewed: 'Reviewed',
  not_required: 'Not flagged',
};

// Support resources shown with moderate / high-risk results.
// IMPORTANT: verify every number with the supervisor before deployment; services change.
export const SUPPORT_RESOURCES = [
  { name: 'Emergency (Rescue)', detail: '1122', note: 'If someone is in immediate danger' },
  { name: 'Umang Mental Health Helpline', detail: '0311-7786264', note: 'Free, confidential emotional support' },
  { name: 'Rozan Counseling Helpline', detail: '0304-111-1741', note: 'Psychosocial support' },
];

export const TOKEN_KEY = 'edd_token';
